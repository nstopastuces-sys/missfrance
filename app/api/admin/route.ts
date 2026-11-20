import { type NextRequest } from "next/server";
import { z } from "zod";
import { administer, type Game } from "@/lib/game";
import { avatars } from "@/lib/roster";
import { httpError, reply } from "@/lib/http";
import { checkAdminCode, gameOrigin, guardAdminLogin, requireAdmin, sameOrigin, setSession } from "@/lib/session";
import { isDemo } from "@/lib/settings";
import { readGame, updateGame } from "@/lib/store";

const round = z.uuid();
const id = z.uuid();
const text = z.string().trim().min(1).max(90);
const name = z.string().trim().min(1).max(32);
const avatar = z.enum(avatars);
const picks = z.array(z.string().max(80)).length(5);
const input = z.discriminatedUnion("type", [
  z.object({ type: z.literal("login"), code: z.string().min(1).max(250) }),
  z.object({ type: z.literal("logout") }),
  z.object({ type: z.literal("addPlayer"), round, id, name, avatar }),
  z.object({ type: z.literal("editPlayer"), round, id, name, avatar }),
  z.object({ type: z.literal("deletePlayer"), round, id }),
  z.object({ type: z.literal("editCandidate"), round, id: z.string().max(80), name: text, region: text }),
  z.object({ type: z.literal("phase"), round, phase: z.enum(["open", "locked"]) }),
  z.object({ type: z.literal("finalists"), round, picks }),
  z.object({ type: z.literal("prepareResult"), round, picks }),
  z.object({ type: z.literal("reveal"), round }),
  z.object({ type: z.literal("reset"), round }),
]);

function snapshot(game: Game, request: NextRequest) {
  return reply({ ...game, joinUrl: gameOrigin(request), demo: isDemo() });
}

export async function GET(request: NextRequest) {
  try {
    requireAdmin(request);
    return snapshot(await readGame(), request);
  } catch (error) {
    return httpError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    sameOrigin(request);
    const action = input.parse(await request.json());
    if (action.type === "login") {
      const attempt = guardAdminLogin(request);
      try {
        checkAdminCode(action.code);
      } catch (error) {
        attempt.fail();
        throw error;
      }
      attempt.clear();
      const response = snapshot(await readGame(), request);
      setSession(response, request, "admin", "yes");
      return response;
    }
    if (action.type === "logout") {
      const response = reply({ ok: true });
      setSession(response, request, "admin");
      return response;
    }
    requireAdmin(request);
    const { round: expected, ...command } = action;
    const game = await updateGame((state) => {
      administer(state, expected, command);
      return state;
    });
    return snapshot(game, request);
  } catch (error) {
    return httpError(error);
  }
}
