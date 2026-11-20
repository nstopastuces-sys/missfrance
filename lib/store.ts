import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { GameError, initialGame, type Game } from "./game";
import { readRedis, writeRedis, type VersionedGame } from "./redis";
import { gameDirectory, isDemo, supabaseConfig, usesLocalDisk, usesRedis } from "./settings";

const database = {
  defaultState: () => ({ version: 0, state: initialGame(isDemo()) }),
  row: 1,
  table: "game_state",
};
const withDemoLock = globalThis as typeof globalThis & { demoWriteQueue?: Promise<unknown> };

export function supabase() {
  const { url, key } = supabaseConfig();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, options) => fetch(input, { ...options, cache: "no-store", signal: AbortSignal.timeout(6500) }) },
  });
}

function dataError(error: unknown): never {
  console.error("Lecture ou écriture du jeu impossible", error);
  throw new GameError("Le jeu est momentanément indisponible. Réessaie dans un instant.", 503);
}

async function loadDemo(): Promise<VersionedGame | null> {
  try {
    return JSON.parse(await readFile(join(gameDirectory(), "game.json"), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    return dataError(error);
  }
}

async function writeDemo(record: VersionedGame) {
  const directory = gameDirectory();
  await mkdir(directory, { recursive: true });
  const temporary = join(directory, randomUUID() + ".tmp");
  await writeFile(temporary, JSON.stringify(record), "utf8");
  await rename(temporary, join(directory, "game.json"));
}

function demoTransaction<T>(task: () => Promise<T>): Promise<T> {
  const next = (withDemoLock.demoWriteQueue ?? Promise.resolve()).then(task);
  withDemoLock.demoWriteQueue = next.catch(() => {});
  return next;
}

async function loadShared(client: ReturnType<typeof supabase>): Promise<VersionedGame> {
  const table = client.from(database.table);
  const read = () => table.select("version,state").eq("id", database.row).maybeSingle<VersionedGame>();
  const first = await read();
  if (first.error) dataError(first.error);
  if (first.data) return first.data;
  const { error } = await table.upsert({ id: database.row, version: 0, state: initialGame() }, { onConflict: "id", ignoreDuplicates: true });
  if (error) dataError(error);
  const second = await read();
  if (second.error || !second.data) dataError(second.error);
  return second.data;
}

function sharedStore() {
  if (usesRedis()) return { read: readRedis, write: writeRedis };
  const client = supabase();
  return {
    read: () => loadShared(client),
    async write(version: number, state: Game) {
      const { data, error } = await client.from(database.table)
        .update({ version: version + 1, state })
        .eq("id", database.row).eq("version", version).select("id").maybeSingle();
      if (error) dataError(error);
      return Boolean(data);
    },
  };
}

export async function readGame() {
  if (!usesLocalDisk()) return (await sharedStore().read()).state;
  const existing = await loadDemo();
  if (existing) return existing.state;
  return demoTransaction(async () => {
    const concurrent = await loadDemo();
    if (concurrent) return concurrent.state;
    const record = database.defaultState();
    await writeDemo(record);
    return record.state;
  });
}

export async function updateGame<T>(mutate: (state: Game) => T): Promise<T> {
  if (usesLocalDisk()) {
    return demoTransaction(async () => {
      const { version, state } = await loadDemo() ?? database.defaultState();
      const result = mutate(state);
      await writeDemo({ version: version + 1, state });
      return result;
    });
  }

  const store = sharedStore();
  // Replaying a command against a fresh version keeps closing and saving votes atomic.
  for (let attempt = 0; attempt < 18; attempt += 1) {
    const { version, state } = await store.read();
    const result = mutate(state);
    if (await store.write(version, state)) return result;
    await delay(15 + Math.random() * Math.min(200, 30 + attempt * 15));
  }
  throw new GameError("Le jury est très actif. Réessaie dans un instant.", 409);
}
