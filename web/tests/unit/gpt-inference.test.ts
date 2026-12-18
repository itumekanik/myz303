import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cosineVec,
  getInferenceModel,
  INFERENCE_WINDOW_SIZE,
  sampleCandidateToken,
  scoreAndFilterLogits,
  tokenEmbeddingOf,
  traceInferenceStep,
} from "../../src/chapters/gpt/inference-engine.ts";

describe("chapter 9: GPT inference & 2D embedding-space engine", () => {
  it("steers the last token vector across layers toward the predicted next token in 2D PCA space", () => {
    for (const lang of ["tr", "en"] as const) {
      const model = getInferenceModel(lang);
      const starter = model.starters[0];
      const sid = model.studio.idOf.get(starter)!;
      const tr = traceInferenceStep(model, [0, sid], { temperature: 0.8, topK: 6, topP: 0.95 });

      assert.equal(tr.stages.length, 6);
      assert.equal(tr.droppedCount, 0);
      assert.equal(tr.tokenEmbeddings.length, 2);
      assert.equal(tr.tokenEmbeddings[1].embed.length, 16);
      assert.equal(tr.stages[5].vec.length, 16);
      // Cosine computed directly on the exposed 16D stage vector & target embedding matches cosToTop1
      const tgtEmb = tokenEmbeddingOf(model, tr.top1Id);
      assert.ok(Math.abs(cosineVec(tr.stages[5].vec, tgtEmb) - tr.stages[5].cosToTop1) < 1e-12);
      // Detailed per-layer Float64 math telemetry is populated for both blocks
      assert.equal(tr.details.attnBlocks.length, 2);
      assert.equal(tr.details.attnBlocks[0].heads.length, 2);
      assert.equal(tr.details.ffnBlocks.length, 2);
      assert.equal(tr.details.ffnBlocks[0].topNeurons.length, 6);
      assert.ok(tr.details.softmaxRows.length >= 6);
      // Final LN vector points strongly toward the top-1 predicted next token in 16D cosine
      const firstStage = tr.stages[0];
      const finalStage = tr.stages[5];
      assert.ok(finalStage.cosToTop1 > 0.8, `${lang} final cosToTop1=${finalStage.cosToTop1}`);
      assert.ok(finalStage.cosToTop1 > firstStage.cosToTop1, `${lang} cosine should rise from E+P to Final LN`);
      // And moves closer in 2D PCA space too
      const tgt = model.space.points[tr.top1Id];
      const distStart = Math.hypot(firstStage.x - tgt.x, firstStage.y - tgt.y);
      const distEnd = Math.hypot(finalStage.x - tgt.x, finalStage.y - tgt.y);
      assert.ok(distEnd < distStart, `${lang} 2D distance should shrink: ${distStart} -> ${distEnd}`);
    }
  });

  it("scales logits by temperature, applies Top-k/Top-p filtering, and monotonically raises entropy", () => {
    const logits = [5.0, 3.5, 2.8, 1.5, 0.2, -1.0];
    const vocab = ["a", "b", "c", "d", "e", "f"];

    const greedy = scoreAndFilterLogits(logits, vocab, { temperature: 0, topK: 0, topP: 1 });
    assert.equal(greedy.top1Id, 0);
    assert.equal(greedy.probById[0], 1);
    assert.equal(greedy.entropyBits, 0);

    const lowT = scoreAndFilterLogits(logits, vocab, { temperature: 0.5, topK: 0, topP: 1 });
    const midT = scoreAndFilterLogits(logits, vocab, { temperature: 1.0, topK: 0, topP: 1 });
    const highT = scoreAndFilterLogits(logits, vocab, { temperature: 2.2, topK: 0, topP: 1 });
    assert.ok(lowT.entropyBits < midT.entropyBits && midT.entropyBits < highT.entropyBits);

    // Top-k = 2 keeps strictly 2 surviving tokens summing to 1
    const top2 = scoreAndFilterLogits(logits, vocab, { temperature: 1.5, topK: 2, topP: 1 });
    const kept = top2.candidates.filter((c) => c.kept);
    assert.equal(kept.length, 2);
    const sum = kept.reduce((a, c) => a + c.prob, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12);
    assert.ok(sampleCandidateToken(top2.candidates, 3).kept);
  });

  it("slides the context window cleanly when sequence exceeds INFERENCE_WINDOW_SIZE", () => {
    const model = getInferenceModel("tr");
    const longIds = [0, 2, 3, 4, 5, 6, 7, 8, 9];
    const tr = traceInferenceStep(model, longIds, { temperature: 1.0, topK: 0, topP: 1 });
    assert.equal(tr.windowSize, INFERENCE_WINDOW_SIZE);
    assert.equal(tr.activeIds.length, INFERENCE_WINDOW_SIZE);
    assert.equal(tr.droppedCount, longIds.length - INFERENCE_WINDOW_SIZE);
    assert.deepEqual(tr.activeIds, longIds.slice(-INFERENCE_WINDOW_SIZE));
  });
});
