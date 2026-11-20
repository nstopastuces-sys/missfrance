import assert from "node:assert/strict";
import { test } from "node:test";
import { rankPredictions, scorePrediction } from "../lib/scoring.ts";

const official = ["a", "b", "c", "d", "e"];

test("un Top 5 exact rapporte 33 points", () => {
  assert.deepEqual(scorePrediction(official, official), { matches: 5, winner: true, runnersUp: 4, points: 33 });
});

test("les cinq finalistes dans le désordre donnent les points de présence", () => {
  assert.equal(scorePrediction(["b", "c", "d", "e", "a"], official).points, 15);
});

test("les bonus de gagnante et de dauphine s’ajoutent aux points de présence", () => {
  assert.equal(scorePrediction(["a", "b", "x", "y", "z"], official).points, 18);
  assert.equal(scorePrediction(["x", "y", "c", "z", "a"], official).points, 8);
});

test("les points provisoires ignorent l’ordre et les doublons", () => {
  assert.deepEqual(scorePrediction(["a", "a", "c", "y", "z"], official, true),
    { matches: 2, winner: false, runnersUp: 0, points: 6 });
});

test("les ex æquo partagent le rang et les titres associés", () => {
  const ranking = rankPredictions([
    { id: "1", picks: official }, { id: "2", picks: official },
    { id: "3", picks: ["x", "y", "z", "w", "v"] }, { id: "4", picks: ["v", "w", "x", "y", "z"] },
  ], official);
  assert.deepEqual(ranking.map(({ rank }) => rank), [1, 1, 3, 3]);
  assert.ok(ranking.slice(0, 2).every(({ titles }) => titles.includes("Madame Irma du soir")));
  assert.ok(ranking.slice(2).every(({ titles }) => titles.includes("La couronne en carton")));
});

test("un classement entièrement ex æquo ne décerne pas la couronne en carton", () => {
  const ranking = rankPredictions([{ id: "1", picks: official }, { id: "2", picks: official }], official);
  assert.ok(ranking.every(({ titles }) => !titles.includes("La couronne en carton")));
});
