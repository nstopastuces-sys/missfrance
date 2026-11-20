export function scorePrediction(picks: readonly string[], official: readonly string[], provisional = false) {
  const finalists = new Set(official);
  const matches = [...new Set(picks)].filter((pick) => finalists.has(pick)).length;
  const winner = !provisional && Boolean(official[0]) && picks[0] === official[0];
  const runnersUp = provisional ? 0 : official.slice(1).filter((pick, index) => picks[index + 1] === pick).length;
  return { matches, winner, runnersUp, points: matches * 3 + Number(winner) * 10 + runnersUp * 2 };
}

export type Ranked = ReturnType<typeof scorePrediction> & { id: string; rank: number; titles: string[] };

export function rankPredictions(
  entries: readonly { id: string; picks: readonly string[] }[],
  official: readonly string[],
  provisional = false,
): Ranked[] {
  const ordered = entries
    .map(({ id, picks }) => ({ id, ...scorePrediction(picks, official, provisional) }))
    .sort((a, b) => b.points - a.points);
  let rank = 1;
  return ordered.map((entry, index) => {
    if (index > 0 && entry.points !== ordered[index - 1].points) rank = index + 1;
    const titles: string[] = [];
    if (!provisional) {
      if (rank === 1) titles.push("Madame Irma du soir");
      if (rank !== 1 && entry.points === ordered.at(-1)?.points) titles.push("La couronne en carton");
      if (entry.winner) titles.push("Le flair légendaire");
      titles.push("Le jury du canapé");
    }
    return { ...entry, rank, titles };
  });
}
