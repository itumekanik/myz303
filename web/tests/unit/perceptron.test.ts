import assert from "node:assert/strict";
import { test } from "node:test";
import { gateRuleStep, gateScore, stepFn, zOf } from "../../src/chapters/perceptron/model.ts";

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

test("XOR gate lesson updates on the sixth example when the score is exactly zero", () => {
  const model = { w: [-0.4, 0.4], b: 0.1 };
  for (const [a, b] of [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
    [0, 0],
  ] as const) {
    gateRuleStep(model, [a, b], a ^ b, 0.25);
  }
  const step = gateRuleStep(model, [0, 1], 1, 0.25);
  assert.equal(step.z, 0);
  assert.equal(step.yHat, 0);
  assert.equal(step.e, 1);
  assert.equal(step.before.b, -0.15);
  assert.equal(step.after.b, 0.1);
  assert.equal(gateScore(model.w, model.b, [0, 1]), 0.5);
});
