import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clampCoord, clonePresetVectors, computeToyAttention, TOY_ATTN_PRESETS } from "../../src/engines/attention/toy-self-attention.ts";

function assertClose(actual: number, expected: number, tol = 1e-6, label = ""): void {
  assert.ok(Math.abs(actual - expected) <= tol, `${label} expected ${expected} ± ${tol}, got ${actual}`);
}

describe("Toy 2D Self-Attention transparent matrix engine", () => {
  it("computes exact scaled dot products, exponentials, Softmax weights, and A·V outputs", () => {
    const vecs = clonePresetVectors("concrete");
    const res = computeToyAttention(vecs, false);
    assert.equal(res.X.length, 5);

    // Hand check cell (0, 1): basınç [0.3, 0.4] · beton [1.2, 0.2] = 0.36 + 0.08 = 0.44
    assertClose(res.dots[0][1], 0.44, 1e-12, "dot(0,1)");
    assertClose(res.scores[0][1], 0.44 / Math.SQRT2, 1e-12, "score(0,1)");
    assertClose(res.exps[0][1], Math.exp(0.44 / Math.SQRT2), 1e-12, "exp(0,1)");

    // Every Softmax row sums to 1
    for (let i = 0; i < 5; i++) {
      const rowWeightSum = res.weights[i].reduce((a, b) => a + b, 0);
      assertClose(rowWeightSum, 1, 1e-12, `rowSum[${i}]`);
    }

    // Verify Y[0] = Σ A[0,j] * X[j]
    let y0 = 0;
    let y1 = 0;
    for (let j = 0; j < 5; j++) {
      y0 += res.weights[0][j] * vecs[j][0];
      y1 += res.weights[0][j] * vecs[j][1];
    }
    assertClose(res.outputs[0][0], y0, 1e-12, "Y[0][0]");
    assertClose(res.outputs[0][1], y1, 1e-12, "Y[0][1]");
  });

  it("moves identical starting 'basınç' [0.3, 0.4] in opposite directions across Concrete vs Hydraulics", () => {
    const conc = computeToyAttention(clonePresetVectors("concrete"), false);
    const hydr = computeToyAttention(clonePresetVectors("hydraulics"), false);
    // Exact same static input vector for word 0
    assert.deepEqual(conc.X[0], [0.3, 0.4]);
    assert.deepEqual(hydr.X[0], [0.3, 0.4]);
    // Concrete pulls basınç right (+x), Hydraulics pulls basınç up-left (-x, +y)
    assert.ok(conc.outputs[0][0] > 0.6, `concrete x1=${conc.outputs[0][0]}`);
    assert.ok(hydr.outputs[0][0] < 0, `hydraulics x1=${hydr.outputs[0][0]}`);
    assert.ok(hydr.outputs[0][1] > 0.65, `hydraulics x2=${hydr.outputs[0][1]}`);
  });

  it("enforces causal mask (−∞ → exp 0 → weight 0), freezes word 0, and keeps word 4 identical", () => {
    for (const preset of TOY_ATTN_PRESETS) {
      const vecs = clonePresetVectors(preset.id);
      const unmasked = computeToyAttention(vecs, false);
      const causal = computeToyAttention(vecs, true);

      for (let i = 0; i < 5; i++) {
        let sum = 0;
        for (let j = 0; j < 5; j++) {
          if (j > i) {
            assert.equal(causal.masked[i][j], true);
            assert.equal(causal.scores[i][j], -Infinity);
            assert.equal(causal.exps[i][j], 0);
            assert.equal(causal.weights[i][j], 0);
          } else {
            assert.equal(causal.masked[i][j], false);
            assertClose(causal.scores[i][j], unmasked.scores[i][j], 1e-12);
          }
          sum += causal.weights[i][j];
        }
        assertClose(sum, 1, 1e-12, `${preset.id} causal rowSum[${i}]`);
      }

      // Position 0 gets 100% weight on itself and does not move
      assertClose(causal.weights[0][0], 1, 1e-12);
      assertClose(causal.outputs[0][0], causal.X[0][0], 1e-12);
      assertClose(causal.outputs[0][1], causal.X[0][1], 1e-12);
      assertClose(causal.shifts[0], 0, 1e-12);

      // Position 4 sees all 5 words, so its causal output matches unmasked identically
      assertClose(causal.outputs[4][0], unmasked.outputs[4][0], 1e-12);
      assertClose(causal.outputs[4][1], unmasked.outputs[4][1], 1e-12);
    }
  });

  it("clamps coordinates safely into [-3, 3] to keep exact exp(s) finite", () => {
    assert.equal(clampCoord(99), 3);
    assert.equal(clampCoord(-99), -3);
    assert.equal(clampCoord(Number.NaN), 0);
    const res = computeToyAttention(
      [
        [3, 3],
        [3, 3],
      ],
      false,
    );
    assert.ok(Number.isFinite(res.exps[0][0]));
    assertClose(res.weights[0][0], 0.5, 1e-12);
  });
});
