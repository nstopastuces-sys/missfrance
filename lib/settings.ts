import { GameError } from "./game";

export function isDemo() {
  return process.env.VERCEL !== "1" && (process.env.GAME_MODE === "demo"
    || (!process.env.GAME_MODE && process.env.NODE_ENV === "development" && !process.env.SUPABASE_URL));
}

export function usesLocalDisk() {
  return isDemo() || (process.env.VERCEL !== "1" && process.env.GAME_MODE === "local");
}

export function usesRedis() {
  return process.env.GAME_MODE === "upstash";
}

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new GameError("Le jeu partagé attend sa configuration Supabase.", 503);
  return { url, key };
}

export function sessionConfig() {
  const demo = isDemo();
  const code = process.env.ADMIN_CODE || (demo ? "demo-canape" : "");
  const secret = process.env.SESSION_SECRET || (demo ? "demo-confined-to-local-development" : "");
  if (!demo && (code.length < 12 || secret.length < 32)) {
    throw new GameError("L’administration attend sa configuration serveur.", 503);
  }
  return { code, secret };
}

export function gameDirectory() {
  return process.env.GAME_DATA_DIR || (isDemo() ? ".data/demo" : ".data/soiree");
}
