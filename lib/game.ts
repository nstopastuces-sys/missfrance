import { randomUUID } from "node:crypto";
import { roster, searchKey } from "./roster.ts";
import { rankPredictions } from "./scoring.ts";

export const phases = ["open", "locked", "finalists", "final"] as const;
export type Phase = (typeof phases)[number];
export type Candidate = { id: string; region: string; name: string; portrait: string | null };
export type Player = { id: string; name: string; avatar: string };
export type Prediction = { playerId: string; picks: string[]; revision: string; savedAt: string };
export type Game = {
  round: string;
  phase: Phase;
  candidates: Candidate[];
  players: Player[];
  predictions: Prediction[];
  finalists: string[];
  pendingResult: string[];
  result: string[];
};
export type AdminAction =
  | { type: "addPlayer"; name: string; avatar: string; id: string }
  | { type: "editPlayer"; name: string; avatar: string; id: string }
  | { type: "deletePlayer"; id: string }
  | { type: "editCandidate"; id: string; name: string; region: string }
  | { type: "phase"; phase: "open" | "locked" }
  | { type: "finalists" | "prepareResult"; picks: string[] }
  | { type: "reveal" | "reset" };

export class GameError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function initialGame(demo = false): Game {
  const players: Player[] = demo ? [
    { id: "c1000000-0000-4000-8000-000000000001", name: "Capitaine Popcorn", avatar: "🍿" },
    { id: "c1000000-0000-4000-8000-000000000002", name: "Luna Paillettes", avatar: "🦄" },
    { id: "c1000000-0000-4000-8000-000000000003", name: "Mamie Irma", avatar: "🔮" },
    { id: "c1000000-0000-4000-8000-000000000004", name: "Le Renard du salon", avatar: "🦊" },
  ] : [];
  const predictions = players.slice(0, 2).map((player, index) => ({
    playerId: player.id,
    picks: (index === 0
      ? ["alsace", "tahiti", "bretagne", "provence", "aquitaine"]
      : ["tahiti", "alsace", "corse", "guadeloupe", "bretagne"]),
    revision: randomUUID(),
    savedAt: new Date().toISOString(),
  }));
  return {
    round: randomUUID(), phase: "open", players, predictions,
    candidates: roster.map(([id, region, name]) => ({ id, region, name, portrait: null })),
    finalists: [], pendingResult: [], result: [],
  };
}

const samePicks = (a: string[], b: string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

export function validateFive(game: Game, picks: string[]) {
  if (picks.length !== 5 || new Set(picks).size !== 5 || picks.some((id) => !game.candidates.some((candidate) => candidate.id === id))) {
    throw new GameError("Choisis cinq candidates différentes.");
  }
}

export function savePrediction(game: Game, playerId: string, round: string, revision: string | null, picks: string[]) {
  if (game.round !== round) throw new GameError("La partie a été réinitialisée. Recharge ton pronostic.", 409);
  if (game.phase !== "open") throw new GameError("Les pronostics sont clôturés.", 409);
  if (!game.players.some((player) => player.id === playerId)) throw new GameError("Ce participant n’existe plus.", 404);
  validateFive(game, picks);
  const index = game.predictions.findIndex((entry) => entry.playerId === playerId);
  const previous = game.predictions[index];
  if (previous && samePicks(previous.picks, picks)) return previous;
  if ((previous?.revision ?? null) !== revision) {
    throw new GameError("Ce pronostic a changé sur un autre appareil. Charge la version enregistrée avant de réessayer.", 409);
  }
  const prediction = { playerId, picks, revision: randomUUID(), savedAt: new Date().toISOString() };
  if (index < 0) game.predictions.push(prediction);
  else game.predictions[index] = prediction;
  return prediction;
}

export function administer(game: Game, round: string, action: AdminAction) {
  if (game.round !== round) throw new GameError("La partie a changé. Actualise avant de continuer.", 409);
  switch (action.type) {
    case "addPlayer":
    case "editPlayer": {
      const current = game.players.find((player) => player.id === action.id);
      if (action.type === "editPlayer" && !current) throw new GameError("Participant introuvable.", 404);
      if (game.players.some((player) => player.id !== action.id && searchKey(player.name) === searchKey(action.name))) {
        throw new GameError("Ce pseudo est déjà utilisé.", 409);
      }
      if (current) Object.assign(current, { name: action.name, avatar: action.avatar });
      else game.players.push({ id: action.id, name: action.name, avatar: action.avatar });
      break;
    }
    case "deletePlayer":
      game.players = game.players.filter((player) => player.id !== action.id);
      game.predictions = game.predictions.filter((entry) => entry.playerId !== action.id);
      break;
    case "editCandidate": {
      const candidate = game.candidates.find((entry) => entry.id === action.id);
      if (!candidate) throw new GameError("Candidate introuvable.", 404);
      Object.assign(candidate, { name: action.name, region: action.region });
      break;
    }
    case "phase":
      if (game.phase !== "open" && game.phase !== "locked") {
        throw new GameError("Les finalistes sont déjà annoncées. Réinitialise la partie pour rouvrir les pronostics.", 409);
      }
      game.phase = action.phase;
      break;
    case "finalists":
      if (game.phase !== "locked" && game.phase !== "finalists") throw new GameError("Ferme d’abord les pronostics.", 409);
      validateFive(game, action.picks);
      game.finalists = action.picks;
      game.pendingResult = [];
      game.phase = "finalists";
      break;
    case "prepareResult":
      if (game.phase !== "finalists") throw new GameError("Annonce d’abord les cinq finalistes.", 409);
      validateFive(game, action.picks);
      if (action.picks.some((id) => !game.finalists.includes(id))) {
        throw new GameError("Le classement doit contenir les cinq finalistes annoncées.");
      }
      game.pendingResult = action.picks;
      break;
    case "reveal":
      if (game.phase === "final") break;
      if (game.phase !== "finalists" || game.pendingResult.length !== 5) {
        throw new GameError("Enregistre le résultat officiel avant de le révéler.", 409);
      }
      game.result = game.pendingResult;
      game.pendingResult = [];
      game.phase = "final";
      break;
    case "reset":
      Object.assign(game, { round: randomUUID(), phase: "open", predictions: [], finalists: [], pendingResult: [], result: [] });
      break;
  }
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
export type AdminGame = Game & { joinUrl: string; demo: boolean };
