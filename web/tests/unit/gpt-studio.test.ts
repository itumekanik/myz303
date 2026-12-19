import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildGptPractice } from "../../src/chapters/gpt/questions.ts";
import { GptStudio, gptFormulaParams } from "../../src/chapters/gpt/studio-engine.ts";
import { matches } from "../../src/shared/practice.ts";

describe("chapter 9: dedicated GPT live studio engine", () => {
  it("matches exact Pre-LN tied parameter count formula", () => {
    const st = new GptStudio({ preset: "civil", lang: "tr", layers: 2, heads: 2, dim: 16, ffn: 32, norm: "pre", seed: 7 });
    const expected = gptFormulaParams(2, 16, st.vocab.length, st.cfg.context, 32);
    assert.equal(st.totalParams, expected);
  });

  it("trains next-token prediction live in Float64, reducing loss and raising accuracy", () => {
    const st = new GptStudio({ preset: "civil", lang: "tr", layers: 2, heads: 2, norm: "pre", seed: 7 });
    const initial = st.snapshot(0);
    assert.ok(initial.trainLoss > 2.5, `expected high initial loss, got ${initial.trainLoss}`);
    let cur = initial;
    for (let i = 0; i < 60; i++) cur = st.stepOnce();
    assert.ok(cur.trainLoss < 0.4, `expected low loss after 60 steps, got ${cur.trainLoss}`);
    assert.ok(cur.accuracy > 0.85, `expected >85% accuracy after 60 steps, got ${cur.accuracy}`);
    assert.ok(cur.perplexity < initial.perplexity);

    // Whole-network telemetry reports finite positive norms and weight updates across every block
    for (const m of cur.modules) {
      assert.ok(Number.isFinite(m.weightNorm) && m.weightNorm > 0, m.id);
      assert.ok(Number.isFinite(m.gradNorm) && m.gradNorm >= 0, m.id);
      assert.ok(Number.isFinite(m.actNorm) && m.actNorm >= 0, m.id);
      assert.ok(m.sample.values.length === m.sample.rows * m.sample.cols, m.id);
    }

    // Causal attention matrices strictly zero out all future positions (c > r)
    for (const att of cur.attentions) {
      for (let r = 0; r < att.size; r++) {
        let rowSum = 0;
        for (let c = 0; c < att.size; c++) {
          const w = att.weights[r * att.size + c];
          if (c > r) assert.equal(w, 0, `future leak at L${att.layer} H${att.head} (${r},${c})`);
          rowSum += w;
        }
        assert.ok(Math.abs(rowSum - 1) < 1e-6, `attention row does not sum to 1: ${rowSum}`);
      }
    }

    // Autoregressive generation completes learned civil engineering phrases and stops at [SON]
    const gen = st.generate("donatı", 7, 0);
    assert.ok(gen.tokens.includes("çekme"), `unexpected generation: ${gen.tokens.join(" ")}`);
    assert.ok(gen.tokens.includes("[SON]"), `did not stop at [SON]: ${gen.tokens.join(" ")}`);
  });

  it("supports Post-LN, English corpus, and user-provided custom sentences", () => {
    const post = new GptStudio({ preset: "civil", lang: "en", layers: 2, heads: 2, norm: "post", seed: 3 });
    const l0 = post.snapshot(0).trainLoss;
    let lEnd = l0;
    for (let i = 0; i < 40; i++) lEnd = post.stepOnce().trainLoss;
    assert.ok(lEnd < l0 * 0.4, `Post-LN should learn on mini corpus: ${l0} -> ${lEnd}`);

    const custom = new GptStudio({
      preset: "custom",
      lang: "tr",
      customText: "köprü geniş açıklık geçer\nkemer basınç yükü taşır",
      layers: 1,
      heads: 1,
      seed: 1,
    });
    const c0 = custom.snapshot(0).trainLoss;
    for (let i = 0; i < 30; i++) custom.stepOnce();
    assert.ok(custom.snapshot(0).trainLoss < c0 * 0.5);
  });

  it("runs all chapter 9 practice experiments and matches stated answers", async () => {
    const sections = buildGptPractice();
    assert.ok(sections.length >= 4);
    for (const sec of sections) {
      for (const q of sec.questions) {
        if (q.kind === "number" && q.compute) {
          assert.ok(matches(q.compute(), q.answer, q.tolerance), `${q.id}: computed ${q.compute()}, stated ${q.answer}`);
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
