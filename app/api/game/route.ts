import { type NextRequest } from "next/server";
import { z } from "zod";
import { GameError, publicGame, savePrediction } from "@/lib/game";
import { httpError, reply } from "@/lib/http";
import { gameOrigin, getSession, requirePlayer, sameOrigin, setSession } from "@/lib/session";
import { readGame, updateGame } from "@/lib/store";

const input = z.discriminatedUnion("type", [
  z.object({ type: z.literal("join"), playerId: z.uuid() }),
  z.object({ type: z.literal("leave") }),
  z.object({ type: z.literal("save"), round: z.uuid(), revision: z.uuid().nullable(), picks: z.array(z.string().max(80)).length(5) }),
]);

export async function GET(request: NextRequest) {
  try {
    const player = request.nextUrl.searchParams.has("screen") ? null : getSession(request, "player");
    return reply({ ...publicGame(await readGame(), player), joinUrl: gameOrigin(request) });
  } catch (error) {
    return httpError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    sameOrigin(request);
    const action = input.parse(await request.json());
    const joinUrl = gameOrigin(request);
    if (action.type === "leave") {
      const response = reply({ ...publicGame(await readGame(), null), joinUrl });
      setSession(response, request, "player");
      return response;
    }
    if (action.type === "join") {
      const game = await readGame();
      if (!game.players.some(({ id }) => id === action.playerId)) throw new GameError("Ce participant n’existe plus.", 404);
      const response = reply({ ...publicGame(game, action.playerId), joinUrl });
      setSession(response, request, "player", action.playerId);
      return response;
    }
    const playerId = requirePlayer(request);
    const game = await updateGame((state) => {
      savePrediction(state, playerId, action.round, action.revision, action.picks);
      return publicGame(state, playerId);
    });
    return reply({ ...game, joinUrl });
  } catch (error) {
    return httpError(error);
  }
}
