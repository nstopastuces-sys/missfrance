import assert from "node:assert/strict";
import { test } from "node:test";
import { administer, initialGame, publicGame, savePrediction } from "../lib/game.ts";

test("le jeu masque les autres pronostics puis révèle chaque étape", () => {
  const game = initialGame(true);
  const [player] = game.players;
  const picks = game.predictions[0].picks;
  const { round } = game;
  assert.equal(game.candidates.length, 31);
  assert.equal(publicGame(game, player.id).predictions.length, 0);
  assert.deepEqual(publicGame(game, player.id).ownPrediction?.picks, picks);
  administer(game, round, { type: "phase", phase: "locked" });
  assert.equal(publicGame(game, null).predictions.length, 2);
  assert.throws(() => savePrediction(game, player.id, round, null, picks), /clôturés/);
  administer(game, round, { type: "finalists", picks: [...picks].reverse() });
  assert.equal(publicGame(game, null).ranking[0].points, 15);
  administer(game, round, { type: "prepareResult", picks });
  assert.notDeepEqual(publicGame(game, null).official, picks);
  administer(game, round, { type: "reveal" });
  assert.equal(publicGame(game, null).ranking[0].points, 33);
  administer(game, round, { type: "reset" });
  assert.equal(game.phase, "open");
  assert.equal(game.players.length, 4);
  assert.equal(game.predictions.length, 0);
  assert.throws(() => savePrediction(game, player.id, round, null, picks), /réinitialisée/);
});

test("une sauvegarde identique est idempotente et une révision obsolète est rejetée", () => {
  const game = initialGame(true);
  const previous = game.predictions[0];
  assert.equal(savePrediction(game, previous.playerId, game.round, null, previous.picks), previous);
  const changed = [...previous.picks].reverse();
  assert.throws(() => savePrediction(game, previous.playerId, game.round, null, changed), /autre appareil/);
  const saved = savePrediction(game, previous.playerId, game.round, previous.revision, changed);
  assert.notEqual(saved.revision, previous.revision);
  assert.equal(game.predictions.length, 2);
  assert.throws(() => savePrediction(game, previous.playerId, game.round, saved.revision, ["alsace"]), /cinq candidates/);
});
