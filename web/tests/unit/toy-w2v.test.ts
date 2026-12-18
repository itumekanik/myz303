import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildToyExamples,
  cbowExampleFor,
  cosine2D,
  skipGramTargetsOf,
  TOY_MAX_STEPS,
  TOY_SENTENCES,
  TOY_VOCAB,
  ToyWord2Vec,
} from "../../src/engines/text/toy-w2v.ts";

function assertClose(actual: number, expected: number, tol = 1e-6, label = ""): void {
  assert.ok(Math.abs(actual - expected) <= tol, `${label} expected ${expected} ± ${tol}, got ${actual}`);
}

describe("ToyWord2Vec 2D intuition engine", () => {
  it("keeps Turkish and English vocab/sentences isomorphic with 8 words and 4 sentences", () => {
    assert.equal(TOY_VOCAB.length, 8);
    assert.equal(TOY_SENTENCES.length, 4);
    for (const s of TOY_SENTENCES) {
      assert.deepEqual([...s.trOrder].sort(), [...s.enOrder].sort());
    }
    assert.equal(buildToyExamples("skipgram").length, 24);
    assert.equal(buildToyExamples("cbow").length, 12);
    // kolon (0) and kiriş (1) never appear in the same sentence, yet have identical contexts {2, 3}
    assert.deepEqual(skipGramTargetsOf(0), [2, 3]);
    assert.deepEqual(skipGramTargetsOf(1), [2, 3]);
    // kanal (4) and boru (5) never appear in the same sentence, yet have identical contexts {6, 7}
    assert.deepEqual(skipGramTargetsOf(4), [6, 7]);
    assert.deepEqual(skipGramTargetsOf(5), [6, 7]);
    assert.deepEqual(cbowExampleFor(2).inputs, [0, 3]);
  });

  it("matches exact row lookup in Skip-gram and exact mean in CBOW", () => {
    const sg = new ToyWord2Vec("skipgram");
    for (let i = 0; i < TOY_VOCAB.length; i++) {
      const fwd = sg.forward([i]);
      assertClose(fwd.hidden[0], sg.E[i][0], 1e-12, `sg h0[${i}]`);
      assertClose(fwd.hidden[1], sg.E[i][1], 1e-12, `sg h1[${i}]`);
      const pSum = fwd.probs.reduce((a, b) => a + b, 0);
      assertClose(pSum, 1, 1e-12, `sg probs sum[${i}]`);
    }

    const cbow = new ToyWord2Vec("cbow");
    const fwd = cbow.forward([0, 3]);
    assertClose(fwd.hidden[0], (cbow.E[0][0] + cbow.E[3][0]) / 2, 1e-12, "cbow h0");
    assertClose(fwd.hidden[1], (cbow.E[0][1] + cbow.E[3][1]) / 2, 1e-12, "cbow h1");
  });

  it("matches analytical gradients against central finite differences for both Skip-gram and CBOW", () => {
    const eps = 1e-6;
    for (const mode of ["skipgram", "cbow"] as const) {
      const m = new ToyWord2Vec(mode);
      const { gE, gU } = m.evaluate();
      for (let i = 0; i < TOY_VOCAB.length; i++) {
        for (let d = 0; d < 2; d++) {
          const origE = m.E[i][d];
          m.E[i][d] = origE + eps;
          const plusE = m.evaluate().loss;
          m.E[i][d] = origE - eps;
          const minusE = m.evaluate().loss;
          m.E[i][d] = origE;
          assertClose(gE[i][d], (plusE - minusE) / (2 * eps), 1e-6, `${mode} gE[${i}][${d}]`);

          const origU = m.U[i][d];
          m.U[i][d] = origU + eps;
          const plusU = m.evaluate().loss;
          m.U[i][d] = origU - eps;
          const minusU = m.evaluate().loss;
          m.U[i][d] = origU;
          assertClose(gU[i][d], (plusU - minusU) / (2 * eps), 1e-6, `${mode} gU[${i}][${d}]`);
        }
      }
    }
  });

  it("pulls same-context words together and separates structural vs hydraulic domains in both modes", () => {
    for (const mode of ["skipgram", "cbow"] as const) {
      const m = new ToyWord2Vec(mode);
      const init = m.metrics();
      assert.equal(init.step, 0);
      assert.ok(init.cosStruct < 0, `${mode} init cosStruct=${init.cosStruct}`);
      assert.ok(init.cosHydro < -0.8, `${mode} init cosHydro=${init.cosHydro}`);
      assert.ok(init.cosCross > 0.8, `${mode} init cosCross=${init.cosCross}`);

      const final = m.step(TOY_MAX_STEPS);
      assert.equal(final.step, TOY_MAX_STEPS);
      assert.ok(final.loss < init.loss - 0.7, `${mode} loss drop ${init.loss} -> ${final.loss}`);
      assert.ok(final.cosStruct > 0.99, `${mode} final cosStruct=${final.cosStruct}`);
      assert.ok(final.cosHydro > 0.99, `${mode} final cosHydro=${final.cosHydro}`);
      assert.ok(final.cosCross < -0.9, `${mode} final cosCross=${final.cosCross}`);
      assert.equal(m.trails[0].length, TOY_MAX_STEPS + 1);

      // Stepping beyond TOY_MAX_STEPS stays capped, and reset restores exact initial state
      m.step(20);
      assert.equal(m.stepCount, TOY_MAX_STEPS);
      m.reset();
      assert.equal(m.stepCount, 0);
      assertClose(m.loss, init.loss, 1e-12, `${mode} reset loss`);
      assertClose(cosine2D(m.E[0], m.E[1]), init.cosStruct, 1e-12, `${mode} reset cosStruct`);
    }
  });
});
