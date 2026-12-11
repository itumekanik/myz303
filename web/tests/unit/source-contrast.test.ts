import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { finish } from "../../src/engines/run.ts";
import { gptOf, type TransformerFile } from "../../src/engines/transformer/data.ts";
import type { EvidenceFirstFile } from "../../src/engines/transformer/evidence-first.ts";
import { POINTER_REPLY_TOKENS, type PointerFile } from "../../src/engines/transformer/evidence-pointer.ts";
import {
  checkContrast,
  contrastDraft,
  contrastSource,
  replaySourceContrast,
  SOURCE_CONTRASTS,
} from "../../src/engines/transformer/source-contrast.ts";

function exported<T>(name: string): T {
  const script = readFileSync(new URL(`../../public/data/${name}.js`, import.meta.url), "utf8");
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(script, { window });
  return window.__AI_DATA__![name] as T;
}

it("changes one word in both languages and keeps the source ID, amount and fixed draft", () => {
  assert.deepEqual(
    SOURCE_CONTRASTS.map(({ id }) => id),
    ["badges", "width", "approved"],
  );
  const badges = SOURCE_CONTRASTS[0];
  assert.equal(contrastDraft(badges), "Yanıt: 9. Dayanak: P1.1.");
  assert.deepEqual(contrastSource(badges, 0), { id: "P1.1", passageId: "P1", position: 1, text: "Arşivde 9 rozet kaldı." });
  assert.deepEqual(contrastSource(badges, 1), { id: "P1.1", passageId: "P1", position: 1, text: "Arşivde 9 klasör kaldı." });

  for (const contrast of SOURCE_CONTRASTS) {
    assert.notEqual(contrast.variants[0].supported, contrast.variants[1].supported, contrast.id);
    for (const lang of ["tr", "en"] as const) {
      const words = contrast.variants.map(({ word }) => word[lang]);
      assert.notEqual(words[0], words[1], contrast.id);
      for (const word of words) assert.match(word, /^\p{L}+$/u, contrast.id);
    }
    for (const side of [0, 1] as const) {
      const source = contrastSource(contrast, side);
      const check = checkContrast(contrast, side);
      assert.equal(check.verdict, "pass", `${contrast.id} ${side}`);
      assert.equal(check.answerAmount, contrast.answer);
      assert.deepEqual(check.sourceAmounts, [contrast.answer]);
      assert.deepEqual(check.sentence, source);
    }
  }
});

it("reuses the original unsupported badge source and draft from the lesson archive", () => {
  const archive = exported<EvidenceFirstFile>("transformer-evidence-first");
  const example = archive.assessment.cases.find(({ id }) => id === "missing-badges");
  assert.ok(example);
  const badges = SOURCE_CONTRASTS[0];
  const source = contrastSource(badges, 1);
  assert.equal(example.question, badges.question.tr);
  assert.equal(example.decision.selectedId, source.id);
  assert.equal(example.passages.find(({ id }) => id === source.passageId)?.sentences[source.position - 1], source.text);
  assert.equal(example.outputs.selected.text, contrastDraft(badges));
  assert.equal(example.outputs.selected.unsupported, true);
});

it("runs the packaged pointer GPT on both prompts at the same token budget", async () => {
  const { gpt } = exported<TransformerFile>("transformer-models");
  const { weights } = exported<PointerFile>("transformer-citations");
  const model = await gptOf({ ...gpt, weights });

  for (const contrast of SOURCE_CONTRASTS) {
    for (const side of [0, 1] as const) {
      const source = contrastSource(contrast, side);
      const run = finish(replaySourceContrast(model, contrast, side));
      assert.ok(run, `${contrast.id} ${side}`);
      assert.equal(run.prompt.text, `Soru: ${source.id}: ${source.text} ${contrast.question.tr}\nCevap:\n`);
      assert.equal(run.text, contrastDraft(contrast));
      assert.equal(run.reply.stopped, true);
      assert.ok(run.reply.ids.length <= POINTER_REPLY_TOKENS);
      assert.deepEqual(run.check, checkContrast(contrast, side));

      const tooSmall = { ...model, w: { ...model.w, cfg: { ...model.w.cfg, context: run.prompt.ids.length + POINTER_REPLY_TOKENS } } };
      assert.equal(finish(replaySourceContrast(tooSmall, contrast, side)), null);
    }
  }
});
