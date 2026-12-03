import type { Candidate, Game, Phase } from "./game.ts";
import { rankPredictions } from "./scoring.ts";

export const phaseLabels: Record<Phase, string> = {
  open: "Pronostics ouverts",
  locked: "Pronostics verrouillés",
  finalists: "Finalistes annoncées",
  final: "Résultat final",
};

export function candidatePortraits({ portrait, extraPortraits = [] }: Candidate) {
  return portrait ? [portrait, ...extraPortraits] : extraPortraits;
}

export function publicGame(game: Game, playerId: string | null) {
  const official = game.phase === "final" ? game.result : game.finalists;
  const currentPlayer = game.players.find((player) => player.id === playerId) ?? null;
  return {
    round: game.round,
    phase: game.phase,
    candidates: game.candidates,
    players: game.players,
    completed: game.predictions.length,
    currentPlayer,
    ownPrediction: game.predictions.find((entry) => entry.playerId === currentPlayer?.id) ?? null,
    predictions: game.phase === "open" ? [] : game.predictions.map(({ playerId: id, picks }) => ({ playerId: id, picks })),
    official,
    ranking: official.length === 5
      ? rankPredictions(game.predictions.map(({ playerId: id, picks }) => ({ id, picks })), official, game.phase === "finalists")
      : [],
  };
}

export type PublicGame = ReturnType<typeof publicGame> & { joinUrl: string };

export function favoriteCandidates(predictions: PublicGame["predictions"], candidates: Candidate[], winnerOnly = false) {
  const counts = new Map<string, number>();
  for (const { picks } of predictions) {
    for (const id of winnerOnly ? picks.slice(0, 1) : picks) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return candidates.map((candidate) => ({ candidate, count: counts.get(candidate.id) ?? 0 }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.candidate.region.localeCompare(b.candidate.region, "fr"));
}
