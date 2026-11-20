import { GameError, initialGame, type Game } from "./game";

const stateKey = "grand-jury:game:v1";
const replace = [
  "local current = redis.call('GET', KEYS[1])",
  "if not current or cjson.decode(current).version ~= tonumber(ARGV[1]) then return 0 end",
  "redis.call('SET', KEYS[1], ARGV[2])",
  "return 1",
].join("\n");

export type VersionedGame = { version: number; state: Game };
export const portraitKey = (key: string) => "grand-jury:portrait:" + key;

export async function redisCommand<T>(...command: (string | number)[]): Promise<T> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new GameError("Le jeu partagé attend sa configuration Upstash.", 503);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
    });
    const payload = await response.json();
    if (!response.ok || !Object.hasOwn(payload, "result")) throw new Error("Upstash HTTP " + response.status);
    return payload.result as T;
  } catch {
    throw new GameError("Le stockage du jeu est momentanément indisponible. Réessaie.", 503);
  }
}

export async function readRedis(): Promise<VersionedGame> {
  const current = await redisCommand<string | null>("GET", stateKey);
  if (current !== null) return JSON.parse(current);
  const initial = { version: 0, state: initialGame() };
  const inserted = await redisCommand<string | null>("SET", stateKey, JSON.stringify(initial), "NX");
  if (inserted === "OK") return initial;
  const concurrent = await redisCommand<string | null>("GET", stateKey);
  if (concurrent === null) throw new GameError("Les données du jeu sont momentanément indisponibles.", 503);
  return JSON.parse(concurrent);
}

export async function writeRedis(version: number, state: Game) {
  return await redisCommand<number>("EVAL", replace, 1, stateKey, version, JSON.stringify({ version: version + 1, state })) === 1;
}
