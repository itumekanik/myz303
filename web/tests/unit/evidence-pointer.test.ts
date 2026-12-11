import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { finish } from "../../src/engines/run.ts";
import { replySteps, type ChatFile } from "../../src/engines/transformer/chat.ts";
import { gptOf, type TransformerFile } from "../../src/engines/transformer/data.ts";
import {
  POINTER_REPLY_TOKENS,
  pointerPrompt,
  quotePrompt,
  resolvePointerReply,
  type EvidencePassage,
  type PointerFile,
} from "../../src/engines/transformer/evidence-pointer.ts";
import { Tokenizer } from "../../src/engines/transformer/tokens.ts";

const tok = new Tokenizer(Array.from(new Set("Soru:CevapP0123456789.\nKaç kutu vardı?Sabah bekledi.Kayıt: Sekiz kutu.")), []);
const question = "Kaç kutu vardı?";
const passages: EvidencePassage[] = [
  { id: "P4", sentences: ["Sabah bekledi.", "Kayıt:  Sekiz kutu."] },
  { id: "P2", sentences: ["Sekiz kutu."] },
  { id: "P7", sentences: ["Kutu."] },
];

it("reserves the document and reply tokens while preserving original sentence IDs", () => {
  const first = pointerPrompt(tok, question, passages.slice(0, 1), 512);
  assert.ok(first);
  const exact = 1 + first.prompt.ids.length + POINTER_REPLY_TOKENS;
  assert.equal(first.prompt.text, "Soru: P4.1: Sabah bekledi. P4.2: Kayıt: Sekiz kutu. Kaç kutu vardı?\nCevap:\n");
  assert.equal(quotePrompt(tok, question, first.included).text, "Soru: P4: Sabah bekledi. Kayıt: Sekiz kutu. Kaç kutu vardı?\nCevap:\n");
  const fitted = pointerPrompt(tok, question, passages, exact);
  assert.ok(fitted);
  assert.deepEqual(fitted.included, [passages[0]]);
  assert.deepEqual(fitted.omitted, passages.slice(1));
  assert.deepEqual(
    fitted.sentences.map(({ id, text }) => ({ id, text })),
    [
      { id: "P4.1", text: "Sabah bekledi." },
      { id: "P4.2", text: "Kayıt:  Sekiz kutu." },
    ],
  );
  const beforeFirst = pointerPrompt(tok, question, passages, exact - 1);
  assert.ok(beforeFirst);
  assert.deepEqual(beforeFirst.included, []);
  assert.deepEqual(beforeFirst.omitted, passages);
  assert.equal(beforeFirst.prompt.text, "Soru: Kaç kutu vardı?\nCevap:\n");
  assert.equal(pointerPrompt(tok, question, passages, POINTER_REPLY_TOKENS), null);
});

it("keeps source identity when two passages contain the same sentence", () => {
  const text = "Sekiz kutu.";
  const fitted = pointerPrompt(
    tok,
    question,
    [
      { id: "P4", sentences: [text] },
      { id: "P2", sentences: [text] },
    ],
    512,
  );
  assert.ok(fitted);
  const result = resolvePointerReply("Yanıt: 8. Dayanak: P2.1.", fitted.sentences);
  assert.deepEqual(result, { kind: "resolved", answer: "8.", id: "P2.1", sentence: { id: "P2.1", passageId: "P2", position: 1, text } });
  assert.equal(resolvePointerReply("Yanıt: 8. Dayanak: P2.1.", fitted.sentences.slice(0, 1)).kind, "invalid");
});

function exportOf<T>(name: string): T {
  const script = readFileSync(new URL(`../../public/data/${name}.js`, import.meta.url), "utf8");
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(script, { window });
  return structuredClone(window.__AI_DATA__![name]) as T;
}

/** Packed base entries contain only objects and ASCII strings, with Python's sorted-key serialization. */
function sortedPackedJson(value: string | object): string {
  if (typeof value === "string") return JSON.stringify(value);
  const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return "{" + entries.map(([name, packed]) => `${JSON.stringify(name)}: ${sortedPackedJson(packed)}`).join(", ") + "}";
}

it("replays the two packed checkpoints on the same frozen source passages", async () => {
  const base = exportOf<TransformerFile>("transformer-models");
  const previous = exportOf<ChatFile>("transformer-chat");
  const pointer = exportOf<PointerFile>("transformer-citations");
  assert.equal(pointer.base_sha256, createHash("sha256").update(sortedPackedJson(base.gpt.weights)).digest("hex"));
  assert.equal(pointer.answer_limit, POINTER_REPLY_TOKENS);
  assert.equal(pointer.end_token, 0);
  assert.notDeepEqual(pointer.weights, previous.weights);
  const [literalModel, pointerModel] = await Promise.all([
    gptOf({ ...base.gpt, weights: previous.weights }),
    gptOf({ ...base.gpt, weights: pointer.weights }),
  ]);
  const { cases, models } = pointer.assessment;
  const answerable = cases.filter(({ reference }) => reference !== null);
  const unanswerable = cases.filter(({ reference }) => reference === null);
  assert.ok(answerable.length && unanswerable.length);
  for (const key of ["previous", "chat"] as const) {
    assert.equal(models[key].answerable, answerable.length);
    assert.equal(models[key].unanswerable, unanswerable.length);
    assert.equal(models[key].answerCorrect, answerable.filter(({ outputs }) => outputs[key].answerCorrect).length);
    assert.equal(models[key].evidenceCorrect, answerable.filter(({ outputs }) => outputs[key].evidenceCorrect).length);
    assert.equal(models[key].fullyGrounded, answerable.filter(({ outputs }) => outputs[key].fullyGrounded).length);
    assert.equal(models[key].abstained, unanswerable.filter(({ outputs }) => outputs[key].abstained).length);
  }
  for (const item of cases) {
    const built = pointerPrompt(pointerModel.tok, item.question, item.passages, pointerModel.w.cfg.context);
    assert.ok(built, item.id);
    assert.deepEqual(built.omitted, [], item.id);
    if (item.evidenceId)
      assert.ok(
        built.sentences.some(({ id }) => id === item.evidenceId),
        item.id,
      );
    const literal = quotePrompt(literalModel.tok, item.question, built.included);
    const runs = [
      { model: literalModel, prompt: literal, output: item.outputs.previous },
      { model: pointerModel, prompt: built.prompt, output: item.outputs.chat },
    ];
    for (const { model, prompt, output } of runs) {
      const reply = finish(replySteps(model.w, prompt, POINTER_REPLY_TOKENS));
      assert.deepEqual(reply.ids, output.ids, item.id);
      assert.equal(reply.stopped, output.stopped, item.id);
      assert.equal(model.tok.decode(reply.ids).trim(), output.text.trim(), item.id);
    }
    const output = item.outputs.chat;
    const selected = resolvePointerReply(output.text, built.sentences, output.stopped);
    assert.equal(selected.kind === "resolved", output.validEvidence, item.id);
    if (selected.kind === "resolved") assert.equal(selected.id, output.evidenceId, item.id);
  }
});

it("rejects missing, malformed and duplicate passage labels before prompting", () => {
  for (const id of ["", "P04", "p4", "P4\n", "P4.2"]) {
    assert.throws(() => pointerPrompt(tok, question, [{ ...passages[0], id }], 512), /passage ID/);
  }
  assert.throws(() => pointerPrompt(tok, question, [passages[0], passages[0]], 512), /passage ID/);
  assert.throws(() => pointerPrompt(tok, question, [{ ...passages[0], sentences: [" "] }], 512), /Empty source sentence/);
});

it("resolves only one complete pointer and returns the original source text", () => {
  const fitted = pointerPrompt(tok, question, passages.slice(0, 1), 512);
  assert.ok(fitted);
  const format = "Yanıt: 8. Dayanak: P4.2.";
  assert.deepEqual(resolvePointerReply(format, fitted.sentences), {
    kind: "resolved",
    answer: "8.",
    id: "P4.2",
    sentence: { id: "P4.2", passageId: "P4", position: 2, text: "Kayıt:  Sekiz kutu." },
  });
  assert.equal(resolvePointerReply(format, fitted.sentences, false).kind, "truncated");
  assert.equal(resolvePointerReply(format, [fitted.sentences[1], fitted.sentences[1]]).kind, "invalid");
  assert.equal(resolvePointerReply(format, [{ ...fitted.sentences[1], passageId: "P2" }]).kind, "invalid");
  assert.equal(resolvePointerReply("Bu soruyu yanıtlamak için yeterli bilgim yok.", fitted.sentences).kind, "abstention");
  assert.equal(resolvePointerReply("Yanıt: 8.", fitted.sentences).kind, "missing");

  for (const text of [
    "Yanıt: 8. Dayanak: P2.1.",
    "Yanıt: 8. Dayanak: P4.2, P4.1.",
    "Yanıt: 8. Dayanak: P4.2. Başka bir kaynak.",
    "Yanıt: 8. Dayanak: P4.2. Dayanak: P4.1.",
    "Yanıt: 8 (P9.1). Dayanak: P4.2.",
    "Yanıt: 8. Dayanak: P4.02.",
    "Yanıt: 8. Dayanak: P4.2..",
    "8. Dayanak: P4.2.",
  ]) {
    const result = resolvePointerReply(text, fitted.sentences);
    assert.equal(result.kind, "invalid", text);
    assert.equal(result.sentence, null, text);
  }
});
