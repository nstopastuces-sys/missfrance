import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { GameError } from "./game";

export function reply<T>(payload: T) {
  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
}

export function httpError(error: unknown) {
  if (error instanceof GameError) {
    return NextResponse.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
  }
  if (error instanceof ZodError || error instanceof SyntaxError) {
    return httpError(new GameError("Les informations envoyées sont invalides."));
  }
  console.error("Requête du jeu interrompue", error);
  return httpError(new GameError("Impossible de continuer pour le moment. Réessaie.", 500));
}
