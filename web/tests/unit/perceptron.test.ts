import assert from "node:assert/strict";
import { test } from "node:test";
import { gateScore, stepFn, zOf } from "../../src/chapters/perceptron/model.ts";

test("AND sliders sum in ticks at z=0, without changing the learning threshold", () => {
  const predict = (b: number) =>
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ].map((x) => stepFn(gateScore([0.1, 0.2], b, x)));
  assert.deepEqual(predict(-0.3), [0, 0, 0, 0]);
  assert.deepEqual(predict(-0.25), [0, 0, 0, 1]);
  assert.equal(gateScore([0.1, 0.2], -0.3, [1, 1]), 0);
  assert.equal(gateScore([0.05, 0.1], -0.15, [1, 1]), 0);
  assert.equal(stepFn(zOf([1e-20, 0], 0, [1, 1])), 1);
  assert.equal(stepFn(gateScore([1e-20, 0], 0, [1, 1])), 1);
});
