import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { GameError } from "./game";
import { sessionConfig } from "./settings";

const ttl = 12 * 60 * 60;
const cookieNames = { admin: "canape-admin", player: "canape-player" };
type Kind = keyof typeof cookieNames;

function signature(kind: Kind, data: string) {
  const { code, secret } = sessionConfig();
  return createHmac("sha256", secret).update(JSON.stringify([kind, data, kind === "admin" ? code : null])).digest("base64url");
}

function equal(a: string, b: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function checkAdminCode(code: string) {
  if (!equal(code, sessionConfig().code)) throw new GameError("Code administrateur incorrect.", 401);
}

export function getSession(request: NextRequest, kind: Kind): string | null {
  const raw = request.cookies.get(cookieNames[kind])?.value;
  if (!raw || raw.length > 500) return null;
  const [data, proof] = raw.split(".");
  if (!proof || !equal(proof, signature(kind, data))) return null;
  try {
    const { value, expires } = JSON.parse(Buffer.from(data, "base64url").toString()) as { value: string; expires: number };
    return typeof value === "string" && expires > Date.now() ? value : null;
  } catch {
    return null;
  }
}

export function requireAdmin(request: NextRequest) {
  if (getSession(request, "admin") !== "yes") throw new GameError("Connecte-toi pour accéder à l’administration.", 401);
}

export function requirePlayer(request: NextRequest) {
  const player = getSession(request, "player");
  if (!player) throw new GameError("Choisis ton pseudo pour jouer.", 401);
  return player;
}

export function setSession(response: NextResponse, request: NextRequest, kind: Kind, value?: string) {
  const duration = kind === "admin" ? ttl : ttl * 60;
  const data = value ? Buffer.from(JSON.stringify({ value, expires: Date.now() + duration * 1000 })).toString("base64url") : "";
  response.cookies.set(cookieNames[kind], data ? data + "." + signature(kind, data) : "", {
    maxAge: value ? duration : 0,
    httpOnly: true,
    sameSite: "strict",
    secure: gameOrigin(request).startsWith("https:"),
    path: "/",
  });
}

export function gameOrigin(request: NextRequest) {
  if (process.env.APP_URL) return new URL(process.env.APP_URL).origin;
  const host = request.headers.get("host") || request.nextUrl.host;
  const protocol = process.env.VERCEL === "1" ? "https:" : request.nextUrl.protocol;
  return new URL(protocol + "//" + host).origin;
}

export function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || (origin !== gameOrigin(request) && origin !== request.nextUrl.origin)) {
    throw new GameError("Cette action doit partir de la page du jeu.", 403);
  }
}

const attempts = new Map<string, { count: number; until: number }>();

export function guardAdminLogin(request: NextRequest) {
  const now = Date.now();
  const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") ?? "unknown" : "local";
  for (const [key, record] of attempts) {
    if (record.until <= now) attempts.delete(key);
  }
  const current = attempts.get(ip);
  if (current && current.count >= 10) throw new GameError("Trop de tentatives. Réessaie dans quelques minutes.", 429);
  return {
    fail() {
      if (attempts.size < 2048 || current) attempts.set(ip, { count: (current?.count ?? 0) + 1, until: current?.until ?? now + 300_000 });
    },
    clear() { attempts.delete(ip); },
  };
}
