import type { NextRequest } from "next/server";
import { z } from "zod";
import { GameError, updateCandidatePortrait } from "@/lib/game";
import { httpError, reply } from "@/lib/http";
import { removePortrait, savePortrait } from "@/lib/portraits";
import { gameOrigin, requireAdmin, sameOrigin } from "@/lib/session";
import { isDemo } from "@/lib/settings";
import { updateGame } from "@/lib/store";

const fields = z.object({
  id: z.string().min(1).max(80),
  round: z.uuid(),
  add: z.literal("yes").nullable(),
  remove: z.string().min(1).max(80).nullable(),
});

export async function POST(request: NextRequest) {
  try {
    sameOrigin(request);
    requireAdmin(request);
    if (Number(request.headers.get("content-length")) > 3_200_000) throw new GameError("Le portrait doit faire moins de 3 Mio.", 413);
    const form = await request.formData();
    const { id, round, add, remove } = fields.parse({
      id: form.get("id"), round: form.get("round"), add: form.get("add"), remove: form.get("remove"),
    });
    const photo = form.get("photo");
    if (!(photo instanceof File) && !remove) throw new GameError("Sélectionne un portrait.");
    if (remove && (photo instanceof File || add)) throw new GameError("Choisis une seule action pour cette photo.");
    const key = photo instanceof File ? await savePortrait(photo) : null;
    const result = await updateGame((game) => {
      if (game.round !== round) throw new GameError("La partie a changé. Actualise avant de continuer.", 409);
      const candidate = game.candidates.find((entry) => entry.id === id);
      if (!candidate) throw new GameError("Candidate introuvable.", 404);
      const oldKey = updateCandidatePortrait(candidate, key
        ? { type: add ? "add" : "replace", key }
        : { type: "remove", key: remove === "yes" ? undefined : remove ?? undefined });
      return { game, oldKey };
    }).catch(async (error: unknown) => {
      if (error instanceof GameError && error.status < 500) await removePortrait(key);
      throw error;
    });
    await removePortrait(result.oldKey);
    return reply({ ...result.game, joinUrl: gameOrigin(request), demo: isDemo() });
  } catch (error) {
    return httpError(error);
  }
}
