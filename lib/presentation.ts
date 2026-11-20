import type { Candidate, Phase, PublicGame } from "./game.ts";

export const phaseLabels: Record<Phase, string> = {
  open: "Pronostics ouverts",
  locked: "Pronostics verrouillés",
  finalists: "Finalistes annoncées",
  final: "Résultat final",
};

export function favoriteCandidates(predictions: PublicGame["predictions"], candidates: Candidate[], winnerOnly = false) {
  const counts = new Map<string, number>();
  for (const { picks } of predictions) {
    for (const id of winnerOnly ? picks.slice(0, 1) : picks) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return candidates.map((candidate) => ({ candidate, count: counts.get(candidate.id) ?? 0 }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.candidate.region.localeCompare(b.candidate.region, "fr"));
}
