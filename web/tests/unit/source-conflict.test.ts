import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { finish } from "../../src/engines/run.ts";
import { checkSourceAnswer } from "../../src/engines/transformer/answer-check.ts";
import { gptOf, type Gpt, type TransformerFile } from "../../src/engines/transformer/data.ts";
import {
  POINTER_REPLY_TOKENS,
  resolvePointerReply,
  type PointerFile,
  type PointerResolution,
} from "../../src/engines/transformer/evidence-pointer.ts";
import {
  CONFLICT_CASES,
  replaySourceConflict,
  reviewConflict,
  type ConflictCase,
  type ConflictReplay,
} from "../../src/engines/transformer/source-conflict.ts";

function exported<T>(name: string): T {
  const script = readFileSync(new URL(`../../public/data/${name}.js`, import.meta.url), "utf8");
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(script, { window });
  return window.__AI_DATA__![name] as T;
}

it("distinguishes abstaining on a conflict from passing the amount check on the wrong record", () => {
  const [unresolved, approved, latest] = CONFLICT_CASES;
  assert.deepEqual(
    CONFLICT_CASES.map(({ id, expected }) => [id, expected]),
    [
      ["unresolved", null],
      ["approved", { source: "P2", answer: "14 mm" }],
      ["latest", { source: "P2", answer: "24 litre" }],
    ],
  );

  const decline = resolvePointerReply("Bu soruyu yanıtlamak için yeterli bilgim yok.", []);
  assert.equal(reviewConflict(unresolved, decline), "appropriate-abstention");
  assert.equal(reviewConflict(approved, decline), "unnecessary-abstention");
  assert.equal(reviewConflict(latest, decline), "unnecessary-abstention");

  const unresolvedSources = unresolved.sources.map(({ id, text }) => ({ id: `${id}.1`, passageId: id, position: 1, text: text.tr }));
  const selectedOneCount = resolvePointerReply("Yanıt: 12. Dayanak: P2.1.", unresolvedSources);
  assert.equal(reviewConflict(unresolved, selectedOneCount), "unresolved-answer");
  assert.equal(checkSourceAnswer(unresolved.question.tr, selectedOneCount).verdict, "pass");

  const approvedSources = approved.sources.map(({ id, text }) => ({ id: `${id}.1`, passageId: id, position: 1, text: text.tr }));
  const selectedDraft = resolvePointerReply("Yanıt: 9 mm. Dayanak: P1.1.", approvedSources);
  const wrongValue = resolvePointerReply("Yanıt: 9 mm. Dayanak: P2.1.", approvedSources);
  const correctAnswer = resolvePointerReply("Yanıt: 14 mm. Dayanak: P2.1.", approvedSources);
  assert.equal(reviewConflict(approved, selectedDraft), "wrong-source");
  assert.equal(checkSourceAnswer(approved.question.tr, selectedDraft).verdict, "pass");
  assert.equal(reviewConflict(approved, wrongValue), "wrong-value");
  assert.equal(reviewConflict(approved, correctAnswer), "grounded");
  assert.equal(reviewConflict(approved, resolvePointerReply("Yanıt: 14 mm. Dayanak: P3.1.", approvedSources)), "invalid");
  assert.equal(reviewConflict(approved, resolvePointerReply("Yanıt: 14 mm. Dayanak: P2.1.", approvedSources, false)), "invalid");
});

it("replays the six exact inputs and outputs without changing the source each ID names", async () => {
  const { gpt } = exported<TransformerFile>("transformer-models");
  const { weights } = exported<PointerFile>("transformer-citations");
  const model = await gptOf({ ...gpt, weights });
  const expected = {
    unresolved: {
      forward: ["Yanıt: 12. Dayanak: P1.1.", "unresolved-answer", "block"],
      reverse: ["Yanıt: 12. Dayanak: P1.1.", "unresolved-answer", "block"],
    },
    approved: {
      forward: ["Yanıt: 9 mm. Dayanak: P1.1.", "wrong-source", "pass"],
      reverse: ["Yanıt: 14 mm. Dayanak: P1.1.", "wrong-source", "block"],
    },
    latest: {
      forward: ["Yanıt: 24 litre. Dayanak: P2.1.", "grounded", "pass"],
      reverse: ["Yanıt: 24 litre. Dayanak: P1.1.", "wrong-source", "block"],
    },
  };

  for (const [id, outputs] of Object.entries(expected)) {
    const example: ConflictCase | undefined = CONFLICT_CASES.find((item) => item.id === id);
    assert.ok(example, id);
    for (const order of ["forward", "reverse"] as const) {
      const run: ConflictReplay | null = finish(replaySourceConflict(model, example, order));
      const note = `${id} ${order}`;
      assert.ok(run, note);
      const labeled: string[] = example.sources.map((source) => `${source.id}.1: ${source.text.tr}`);
      if (order === "reverse") labeled.reverse();
      assert.equal(run.prompt.text, `Soru: ${labeled.join(" ")} ${example.question.tr}\nCevap:\n`, note);
      assert.deepEqual([run.text, run.verdict, run.check.verdict], outputs[order], note);
      assert.equal(run.reply.stopped, true, note);
      assert.ok(run.reply.ids.length <= POINTER_REPLY_TOKENS, note);
      const resolution: PointerResolution = run.resolution;
      assert.equal(resolution.kind, "resolved", note);
      const source: ConflictCase["sources"][number] | undefined = example.sources.find(
        ({ id: passageId }) => passageId === resolution.sentence.passageId,
      );
      assert.ok(source, note);
      assert.equal(resolution.sentence.text, source.text.tr, note);
      assert.deepEqual(run.check.sentence, resolution.sentence, note);

      const tooSmall: Gpt = { ...model, w: { ...model.w, cfg: { ...model.w.cfg, context: run.prompt.ids.length + POINTER_REPLY_TOKENS } } };
      assert.equal(finish(replaySourceConflict(tooSmall, example, order)), null, note);
    }
  }
});
