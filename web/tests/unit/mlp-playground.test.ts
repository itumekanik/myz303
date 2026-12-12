import assert from "node:assert/strict";
import { test } from "node:test";
import { NET } from "../../src/engines/net.js";
import {
  playgroundRadius,
  playgroundData,
  playgroundEpoch,
  playgroundFinalSet,
  playgroundModel,
} from "../../src/chapters/mlp/playground.ts";

test("prepared MLP experiments reserve validation and generate a separate final test", () => {
  for (const preset of ["xor", "circle", "moons", "spiral", "blobs", "noisy"] as const) {
    const data = playgroundData(preset, 1);
    const testSet = playgroundFinalSet(preset, 1);
    assert.equal(data.filter((point) => point.validation).length, preset === "noisy" ? 25 : 40);
    assert.equal(testSet.length, data.length);
    assert.deepEqual(playgroundData(preset, 1), data);
    const trainingOrValidationCoordinates = new Set(data.map(({ x }) => x.join(",")));
    assert.ok(testSet.every(({ x }) => !trainingOrValidationCoordinates.has(x.join(","))));
  }
});

test("an MLP epoch ignores validation labels when updating weights and uses them when measuring loss", () => {
  const data = playgroundData("circle", 1);
  const altered = data.map((point) => (point.validation ? { ...point, y: point.y === 0 ? (1 as const) : (0 as const) } : point));
  const model = playgroundModel(1, 4, "tanh", 1, false);
  const other = NET.clone(model);
  const baselineLoss = playgroundEpoch(model, data, 0.3);
  const alteredLoss = playgroundEpoch(other, altered, 0.3);
  assert.ok(baselineLoss && alteredLoss);
  assert.deepEqual(model, other);
  assert.equal(baselineLoss.train, alteredLoss.train);
  assert.notEqual(baselineLoss.val, alteredLoss.val);
  assert.equal(playgroundEpoch(model, [], 0.3), null);
  assert.equal(model.epoch, 1);
});

test("the shared MLP initialization changes only the hidden activation", () => {
  const tanh = playgroundModel(2, 4, "tanh", 1, true);
  const relu = playgroundModel(2, 4, "relu", 1, true);
  assert.deepEqual(
    relu.layers.map(({ W, b }) => ({ W, b })),
    tanh.layers.map(({ W, b }) => ({ W, b })),
  );
  assert.deepEqual(
    relu.layers.map(({ act }) => act),
    ["relu", "relu", "sigmoid"],
  );
  assert.notDeepEqual(relu.layers[0].W, playgroundModel(2, 4, "relu", 1, false).layers[0].W);
  assert.notDeepEqual(relu.layers, playgroundModel(2, 4, "relu", 2, true).layers);
});

test("every preset fits the same square for data, keyboard and hidden maps", () => {
  for (const preset of ["xor", "circle", "moons", "spiral", "blobs", "noisy", "empty"] as const) {
    for (const seed of [1, 2, 3, 4, 5, 123]) {
      const points = playgroundData(preset, seed);
      const radius = playgroundRadius(points);
      assert.ok(radius >= 1.5);
      assert.ok(points.every(({ x }) => x.every((value) => Math.abs(value) <= radius * 0.9)));
    }
  }
});

test("the large-step ReLU experiment reports the full loss of confident mistakes", () => {
  const model = playgroundModel(2, 8, "relu", 1, false);
  const loss = playgroundEpoch(model, playgroundData("blobs", 1), 3)!;
  assert.ok(Math.abs(loss.train - 1.6928844590758638) < 1e-10);
});

test("stable BCE agrees with finite differences for saturated outputs", () => {
  for (const z of [-40, 40])
    for (const y of [0, 1]) {
      const model = NET.create([1, 1], { out: "sigmoid" });
      model.layers[0]!.b[0] = z;
      const data = [{ x: [0], y }];
      const loss = NET.lossOf(model, data);
      assert.ok(loss > 0 && Number.isFinite(loss));
      assert.equal(loss, NET.bceLogit(z, y));
      assert.ok(Math.abs(loss - (z > 0 === Boolean(y) ? Math.exp(-40) : 40)) < 1e-15);
      const num = NET.numericGradient(model, data)[0]!.b[0]!;
      const analytical = NET.gradient(model, data)[0]!.b[0]!;
      assert.ok(Math.abs(analytical - num) < 1e-8);
    }
});
