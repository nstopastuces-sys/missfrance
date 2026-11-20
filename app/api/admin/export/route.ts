import type { NextRequest } from "next/server";
import { httpError } from "@/lib/http";
import { scorePrediction } from "@/lib/scoring";
import { requireAdmin } from "@/lib/session";
import { readGame } from "@/lib/store";

function csvCell(value: string | number) {
  const text = String(value);
  const neutral = typeof value === "string" && /^[\s]*[=+\-@\t\r\n]/.test(value) ? "'" + text : text;
  return '"' + neutral.replaceAll('"', '""') + '"';
}

export async function GET(request: NextRequest) {
  try {
    requireAdmin(request);
    const game = await readGame();
    const rows: (string | number)[][] = [["Pseudo", "Avatar", "Remis", "Gagnante", "1re dauphine", "2e dauphine", "3e dauphine", "4e dauphine", "Score", "Type de score"]];
    for (const player of game.players) {
      const prediction = game.predictions.find(({ playerId }) => playerId === player.id);
      const choices = Array.from({ length: 5 }, (_, index) => {
        const candidate = game.candidates.find(({ id }) => id === prediction?.picks[index]);
        return candidate ? candidate.name + " (" + candidate.region + ")" : "";
      });
      const official = game.phase === "final" ? game.result : game.phase === "finalists" ? game.finalists : [];
      const score = prediction && official.length ? scorePrediction(prediction.picks, official, game.phase === "finalists").points : "";
      rows.push([player.name, player.avatar, prediction ? "Oui" : "Non", ...choices, score,
        score === "" ? "" : game.phase === "final" ? "Définitif" : "Provisoire"]);
    }
    return new Response("\uFEFF" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="grand-jury-miss-france.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return httpError(error);
  }
}
