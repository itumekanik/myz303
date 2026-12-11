import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { finish } from "../../src/engines/run.ts";
import { MAX_REPLY_TOKENS, promptWithRoles, replySteps, type ChatFile } from "../../src/engines/transformer/chat.ts";
import { gptOf, type TransformerFile } from "../../src/engines/transformer/data.ts";

function exportOf<T>(name: string): T {
  const script = readFileSync(new URL(`../../public/data/${name}.js`, import.meta.url), "utf8");
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(script, { window });
  return structuredClone(window.__AI_DATA__![name]) as T;
}

it("replays the trained chat export through the browser's tokenizer and inference engine", async () => {
  const main = exportOf<TransformerFile>("transformer-models");
  const fixture = exportOf<ChatFile>("transformer-chat");
  const [base, chat] = await Promise.all([gptOf(main.gpt), gptOf({ ...main.gpt, weights: fixture.weights })]);
  assert.equal(fixture.answer_limit, MAX_REPLY_TOKENS);
  assert.equal(fixture.end_token, 0);
  assert.notDeepEqual(fixture.weights, main.gpt.weights);
  for (const split of ["train", "paraphrase", "test"] as const) {
    const ex = fixture.examples.find((example) => example.split === split);
    assert.ok(ex, split);
    const prompt = promptWithRoles(base.tok, ex.question);
    assert.deepEqual([0, ...prompt.ids], ex.prompt_ids, ex.id);
    assert.deepEqual(finish(replySteps(base.w, prompt)), { ids: ex.base_ids, stopped: ex.base_stopped }, ex.id);
    assert.deepEqual(finish(replySteps(chat.w, prompt)), { ids: ex.chat_ids, stopped: ex.chat_stopped }, ex.id);
  }
  const prompt = promptWithRoles(base.tok, " GPT\r\n nedir? ");
  assert.equal(prompt.text, "Soru: GPT nedir?\nCevap:\n");
  assert.throws(() => finish(replySteps(chat.w, prompt, chat.w.cfg.context)), /context window/);
  assert.equal(fixture.evaluation.base.targets, fixture.evaluation.chat.targets);
  assert.equal(fixture.paraphrases.base.targets, fixture.paraphrases.chat.targets);
});
