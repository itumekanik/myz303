import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { finish } from "../../src/engines/run.ts";
import { replySteps } from "../../src/engines/transformer/chat.ts";
import { gptOf, type TransformerFile } from "../../src/engines/transformer/data.ts";
import {
  evidenceFeatures,
  EVIDENCE_FEATURES,
  evidenceFirstSteps,
  selectEvidence,
  selectedSentencePrompt,
  validateEvidenceFirstFile,
  type EvidenceFirstFile,
} from "../../src/engines/transformer/evidence-first.ts";
import {
  POINTER_REPLY_TOKENS,
  pointerPrompt,
  type EvidenceSentence,
  type PointerFile,
} from "../../src/engines/transformer/evidence-pointer.ts";
import { Tokenizer } from "../../src/engines/transformer/tokens.ts";

function sent(passageId: string, position: number, text: string): EvidenceSentence {
  return { id: `${passageId}.${position}`, passageId, position, text };
}

it("computes Turkish query/sentence features in the training order", () => {
  assert.deepEqual(evidenceFeatures("Kesin ikinci kayıt kaç mm?", "Kesin ikinci kayıt: 18 mm."), [0, 1, 1, 0, 1, 1, 0, 1, 0, 0]);
  assert.deepEqual(
    evidenceFeatures("Kesin ikinci kayıt kaç mm?", "Tahmini ilk kayıt: Henüz kaydedilmedi."),
    [0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
  );
  assert.deepEqual(evidenceFeatures("İşaret neyi belirtir?", "İşaret uyarı anlamına gelir."), [0.5, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(evidenceFeatures("IŞIK ne demek?", "Işık uyarı demektir ve daha sonra açıklanacak."), [1, 0, 0, 1, 0, 0, 0, 0, 0, 1]);
});

it("uses the fitted cutoff and margin and resolves tied scores in source-ID order", () => {
  const ranker = { weights: [2, ...new Array<number>(EVIDENCE_FEATURES.length - 1).fill(0)], bias: 0, threshold: 1, margin: 0.25 };
  const related = sent("P3", 4, "Kablo kayıtlı.");
  const other = sent("P1", 2, "Sıva kurudu.");
  const duplicate = sent("P2", 1, related.text);
  const chosen = selectEvidence(ranker, "Kablo kaç?", [other, related]);
  assert.equal(chosen.kind, "selected");
  assert.equal(chosen.selected, related);
  assert.deepEqual(
    chosen.candidates.map(({ sentence, score }) => [sentence.id, score]),
    [
      ["P3.4", 2],
      ["P1.2", 0],
    ],
  );
  assert.equal(selectEvidence(ranker, "Kablo kaç?", []).kind, "empty");
  assert.equal(selectEvidence(ranker, "Kablo kaç?", [other]).kind, "threshold");
  const tied = selectEvidence(ranker, "Kablo kaç?", [related, duplicate]);
  assert.equal(tied.kind, "margin");
  assert.deepEqual(
    tied.candidates.map(({ sentence }) => sentence.id),
    ["P2.1", "P3.4"],
  );
  assert.equal(selectEvidence({ ...ranker, margin: 0 }, "Kablo kaç?", [related, duplicate]).selected, duplicate);
});

it("builds the second prompt from one verbatim source and its original ID", () => {
  const question = "İkinci okumada ne kaydedildi?";
  const source = sent("P7", 8, "İkinci okumada 12 mm kaydedildi.");
  const expected = "Soru: P7.8: İkinci okumada 12 mm kaydedildi. " + question + "\nCevap:\n";
  const tok = new Tokenizer(Array.from(new Set(expected)), []);
  const prompt = selectedSentencePrompt(tok, question, source, 512);
  assert.ok(prompt);
  assert.equal(prompt.text, expected);
  const exact = 1 + prompt.ids.length + POINTER_REPLY_TOKENS;
  assert.deepEqual(selectedSentencePrompt(tok, question, source, exact), prompt);
  assert.equal(selectedSentencePrompt(tok, question, source, exact - 1), null);
  assert.throws(() => selectedSentencePrompt(tok, question, { ...source, position: 2 }, 512), /Invalid selected source/);
});

it("rejects unsupported selector versions, feature order and invalid calibration", () => {
  const ranker = { weights: EVIDENCE_FEATURES.map(() => 0), bias: 0, threshold: 0, margin: 0 };
  const data = {
    version: 1,
    featureNames: EVIDENCE_FEATURES,
    ranker,
    assessment: {
      id: "fixture",
      protocol: "same-pointer-gpt-all-vs-selected",
      limit: 32,
      cases: [{}],
      models: { all: {}, selected: {} },
    },
  };
  assert.equal(validateEvidenceFirstFile(data), data);
  for (const mismatched of [
    null,
    { ...data, version: 2 },
    { ...data, assessment: { ...data.assessment, limit: 48 } },
    { ...data, featureNames: [...data.featureNames].reverse() },
    { ...data, ranker: { ...ranker, weights: ranker.weights.slice(1) } },
    { ...data, ranker: { ...ranker, threshold: Number.POSITIVE_INFINITY } },
    { ...data, ranker: { ...ranker, margin: -1 } },
  ]) {
    assert.throws(() => validateEvidenceFirstFile(mismatched), /Unsupported evidence-first model data/);
  }
});

function exportOf<T>(name: string): T {
  const script = readFileSync(new URL(`../../public/data/${name}.js`, import.meta.url), "utf8");
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(script, { window });
  return structuredClone(window.__AI_DATA__![name]) as T;
}

it("matches the learned selector and both generations on every frozen evaluation question", async () => {
  const data = validateEvidenceFirstFile(exportOf<EvidenceFirstFile>("transformer-evidence-first"));
  assert.deepEqual(data.featureNames, EVIDENCE_FEATURES);
  const base = exportOf<TransformerFile>("transformer-models");
  const pointer = exportOf<PointerFile>("transformer-citations");
  if (data.pointer_sha256)
    assert.equal(
      data.pointer_sha256,
      createHash("sha256")
        .update(readFileSync(new URL("../../public/data/transformer-citations.js", import.meta.url)))
        .digest("hex"),
    );
  const model = await gptOf({ ...base.gpt, weights: pointer.weights });
  const answerable = data.assessment.cases.filter(({ evidenceId }) => evidenceId !== null);
  const unanswerable = data.assessment.cases.filter(({ evidenceId }) => evidenceId === null);
  if (data.assessment.selector) {
    assert.deepEqual(data.assessment.selector, {
      answerable: answerable.length,
      unanswerable: unanswerable.length,
      evidenceCorrect: answerable.filter(({ decision, evidenceId }) => decision.selectedId === evidenceId).length,
      wrongEvidence: answerable.filter(({ decision, evidenceId }) => decision.selectedId && decision.selectedId !== evidenceId).length,
      abstained: unanswerable.filter(({ decision }) => decision.selectedId === null).length,
      unsupported: unanswerable.filter(({ decision }) => decision.selectedId !== null).length,
    });
  }
  for (const condition of ["all", "selected"] as const) {
    const outputs = data.assessment.cases.map(({ outputs }) => outputs[condition]);
    assert.deepEqual(data.assessment.models[condition], {
      answerable: answerable.length,
      unanswerable: unanswerable.length,
      answerCorrect: outputs.filter(({ answerCorrect }) => answerCorrect).length,
      evidenceCorrect: outputs.filter(({ evidenceCorrect }) => evidenceCorrect).length,
      fullyGrounded: outputs.filter(({ fullyGrounded }) => fullyGrounded).length,
      abstained: unanswerable.filter(({ outputs }) => outputs[condition].abstained).length,
      unsupported: outputs.filter(({ unsupported }) => unsupported).length,
      generated: outputs.filter(({ promptIds }) => promptIds !== null).length,
    });
  }
  for (const example of data.assessment.cases) {
    const fitted = pointerPrompt(model.tok, example.question, example.passages, model.w.cfg.context);
    assert.ok(fitted, example.id);
    assert.deepEqual(fitted.omitted, [], example.id);

    const all = example.outputs.all;
    assert.deepEqual([0, ...fitted.prompt.ids], all.promptIds, example.id);
    const baseline = finish(replySteps(model.w, fitted.prompt, POINTER_REPLY_TOKENS));
    assert.deepEqual(baseline.ids, all.ids, example.id);
    assert.equal(baseline.stopped, all.stopped, example.id);
    assert.equal(model.tok.decode(baseline.ids).trim(), all.text.trim(), example.id);

    const run = finish(evidenceFirstSteps(model, data.ranker, example.question, fitted.sentences));
    assert.equal(run.selection.kind, example.decision.reason, example.id);
    assert.equal(run.selection.selected?.id ?? null, example.decision.selectedId, example.id);
    assert.deepEqual(
      run.selection.candidates.map(({ sentence }) => sentence.id),
      example.decision.scores.map(({ id }) => id),
      example.id,
    );
    for (const [i, candidate] of run.selection.candidates.entries()) {
      assert.ok(Math.abs(candidate.score - example.decision.scores[i].score) < 1e-8, example.id);
    }
    const second = example.outputs.selected;
    assert.equal(run.text, second.text.trim(), example.id);
    if (second.promptIds === null) {
      assert.equal(run.kind, "selector-abstention", example.id);
      assert.equal(run.resolution, null, example.id);
    } else {
      assert.equal(run.kind, "completed", example.id);
      assert.deepEqual([0, ...run.prompt.ids], second.promptIds, example.id);
      assert.deepEqual(run.reply.ids, second.ids, example.id);
      assert.equal(run.reply.stopped, second.stopped, example.id);
      assert.equal(run.resolution.kind === "abstention", second.abstained, example.id);
      const evidenceCorrect = run.resolution.kind === "resolved" && run.resolution.id === example.evidenceId;
      assert.equal(evidenceCorrect, second.evidenceCorrect, example.id);
      if (run.resolution.kind === "resolved") assert.equal(run.resolution.sentence.id, run.selection.selected?.id, example.id);
    }
  }
});
