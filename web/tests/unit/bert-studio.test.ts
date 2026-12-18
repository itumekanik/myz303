import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BertStudio, bertFormulaParams } from "../../src/chapters/bert/bert-engine.ts";
import { buildBertPractice } from "../../src/chapters/bert/questions.ts";

describe("chapter 10: dedicated BERT bidirectional MLM engine", () => {
  it("matches BERT Encoder parameter formula", () => {
    const N = bertFormulaParams(12, 768, 30522, 512, 3072);
    assert.ok(N > 108_000_000 && N < 112_000_000, `BERT-Base should be ~110M, got ${N}`);
  });

  it("trains bidirectional MLM in Float64, attends to right context, and separates identical-left-prefix pairs", () => {
    const st = new BertStudio({ preset: "civil", lang: "tr", layers: 2, heads: 2, maskPolicy: "80-10-10", seed: 11 });
    const initial = st.snapshot(1);
    assert.ok(initial.trainLoss > 2.5, `expected high initial MLM loss, got ${initial.trainLoss}`);

    // Full T×T bidirectional attention: every row sums to 1 AND right-context attention is strictly positive!
    for (const att of initial.attentions) {
      assert.ok(att.rightShare > 0.1, `expected bidirectional right-context attention, got ${att.rightShare}`);
      for (let r = 0; r < att.size; r++) {
        let sum = 0;
        for (let c = 0; c < att.size; c++) sum += att.weights[r * att.size + c];
        assert.ok(Math.abs(sum - 1) < 1e-6, `attention row sum ${sum}`);
      }
    }

    let cur = initial;
    for (let i = 0; i < 65; i++) cur = st.stepOnce();
    assert.ok(cur.trainLoss < 0.4, `expected low MLM loss after 65 steps, got ${cur.trainLoss}`);
    assert.ok(cur.accuracy >= 0.95, `expected >=95% MLM accuracy, got ${cur.accuracy}`);

    // Identical left prefixes ("yapı [MASK] ...") are separated cleanly by right context!
    const p0 = st.probeMask(0, 2, false);
    const p1 = st.probeMask(1, 2, false);
    assert.equal(p0.top4[0].token, "deprem");
    assert.equal(p1.top4[0].token, "yeraltı");

    // Hiding right context collapses confidence on "yapı [MASK] suyuna"
    const p1NoRight = st.probeMask(1, 2, true);
    assert.ok(
      p1NoRight.targetProb < p1.targetProb - 0.15,
      `hiding right context should hurt confidence: full=${p1.targetProb}, leftOnly=${p1NoRight.targetProb}`,
    );

    // Whole-network telemetry is finite across every module
    for (const m of cur.modules) {
      assert.ok(Number.isFinite(m.weightNorm) && m.weightNorm > 0, m.id);
      assert.ok(Number.isFinite(m.gradNorm) && m.gradNorm >= 0, m.id);
      assert.ok(m.sample.values.length === m.sample.rows * m.sample.cols, m.id);
    }
  });

  it("supports English corpus, 100% [MASK] policy, and custom sentences", () => {
    const en = new BertStudio({ preset: "civil", lang: "en", layers: 2, heads: 2, maskPolicy: "100-mask", seed: 5 });
    const l0 = en.snapshot(0).trainLoss;
    for (let i = 0; i < 50; i++) en.stepOnce();
    assert.ok(en.snapshot(0).trainLoss < l0 * 0.35);

    const custom = new BertStudio({
      preset: "custom",
      lang: "tr",
      customText: "köprü çelik halatla asılır\nköprü beton ayakla taşınır",
      layers: 1,
      heads: 1,
      seed: 2,
    });
    const c0 = custom.snapshot(0).trainLoss;
    for (let i = 0; i < 35; i++) custom.stepOnce();
    assert.ok(custom.snapshot(0).trainLoss < c0 * 0.5);
  });

  it("runs all chapter 10 practice computations and live MLM experiments accurately", () => {
    const sections = buildBertPractice();
    assert.equal(sections.length, 4);
    for (const sec of sections) {
      for (const q of sec.questions) {
        if (q.kind === "number" && q.compute) {
          assert.equal(q.compute(), q.answer, q.id);
        }
        if (q.kind === "predict") {
          const res = q.run();
          assert.equal(res.answer, q.answer, q.id);
          assert.ok(res.result.tr.length > 0 && res.result.en.length > 0, q.id);
        }
      }
    }
  });
});
