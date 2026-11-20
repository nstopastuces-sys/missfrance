import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { GameError } from "./game";
import { portraitKey, redisCommand } from "./redis";
import { gameDirectory, usesLocalDisk, usesRedis } from "./settings";
import { supabase } from "./store";

const bucket = "candidate-portraits";
const fileKey = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;
const mediaTypes = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
const maxSize = 3 * 1024 * 1024;

function contentType(key: string) {
  return mediaTypes[key.split(".")[1] as keyof typeof mediaTypes];
}

export async function savePortrait(photo: File) {
  if (photo.size === 0 || photo.size > maxSize) throw new GameError("Le portrait doit faire moins de 3 Mio.");
  const bytes = Buffer.from(await photo.arrayBuffer());
  const extension = bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? "jpg"
    : bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? "png"
    : bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" ? "webp"
    : null;
  if (!extension || photo.type !== mediaTypes[extension]) throw new GameError("Choisis un fichier JPEG, PNG ou WebP.");
  const key = randomUUID() + "." + extension;

  if (usesLocalDisk()) {
    const directory = join(gameDirectory(), "portraits");
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, key), bytes, { flag: "wx" });
  } else if (usesRedis()) {
    await redisCommand("SET", portraitKey(key), bytes.toString("base64"));
  } else {
    const { error } = await supabase().storage.from(bucket).upload(key, bytes, { contentType: contentType(key) });
    if (error) throw new GameError("Le portrait n’a pas pu être enregistré. Réessaie.", 503);
  }
  return key;
}

export async function removePortrait(key: string | null) {
  if (!key || !fileKey.test(key)) return;
  try {
    if (usesLocalDisk()) await rm(join(gameDirectory(), "portraits", key), { force: true });
    else if (usesRedis()) await redisCommand("DEL", portraitKey(key));
    else {
      const { error } = await supabase().storage.from(bucket).remove([key]);
      if (error) throw error;
    }
  } catch (error) {
    console.error("Suppression du portrait impossible", error);
  }
}

export async function readPortrait(key: string) {
  if (!fileKey.test(key)) throw new GameError("Portrait introuvable.", 404);
  let body: Blob;
  if (usesLocalDisk()) {
    try {
      body = new Blob([await readFile(join(gameDirectory(), "portraits", key))], { type: contentType(key) });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new GameError("Portrait introuvable.", 404);
      throw error;
    }
  } else if (usesRedis()) {
    const data = await redisCommand<string | null>("GET", portraitKey(key));
    if (!data) throw new GameError("Portrait introuvable.", 404);
    body = new Blob([new Uint8Array(Buffer.from(data, "base64"))], { type: contentType(key) });
  } else {
    const { data, error } = await supabase().storage.from(bucket).download(key);
    if (error || !data) throw new GameError("Portrait indisponible.", 404);
    body = data;
  }
  return new Response(body, { headers: { "Content-Type": contentType(key), "Cache-Control": "public, max-age=3600" } });
}
