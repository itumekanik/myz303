import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  PoetrySession,
  decodeIds,
  encodePrompt,
  mulberry32,
  sampleNextToken,
  unpackPoetryBundle,
  type PoetryGptBundle,
} from "../../src/engines/poetry-gpt/model.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");

function readBundle(id: string): PoetryGptBundle {
  const raw = readFileSync(join(root, "public", "data", `${id}.js`), "utf8");
  const prefix = `(window.__AI_DATA__ ||= {})[${JSON.stringify(id)}] = `;
  const idx = raw.indexOf(prefix);
  assert.ok(idx >= 0, `bundle ${id} missing prefix`);
  const body = raw
    .slice(idx + prefix.length)
    .trim()
    .replace(/;$/, "");
  return JSON.parse(body) as PoetryGptBundle;
}

interface ParityCheck {
  prompt: string;
  ids: number[];
  last_logits: number[];
  top1_id: number;
  top1_char: string;
}

interface ParityFixture {
  models: Record<
    string,
    {
      parameters: number;
      config: { vocab_size: number; block_size: number; n_embd: number; n_head: number; n_layer: number };
      checks: ParityCheck[];
    }
  >;
}

const fixture = JSON.parse(readFileSync(join(root, "tests/fixtures/poetry-gpt-parity.json"), "utf8")) as ParityFixture;

describe("pre-trained Poetry GPT TypeScript engine", () => {
  for (const modelId of ["poetry-gpt-5000", "poetry-gpt-small"] as const) {
    it(`matches PyTorch logits verbatim for ${modelId}`, async () => {
      const bundle = readBundle(modelId);
      const model = await unpackPoetryBundle(bundle);
      const expected = fixture.models[modelId]!;

      assert.equal(model.parameters, expected.parameters);
      assert.deepEqual(model.config, expected.config);

      const session = new PoetrySession(model);
      for (const chk of expected.checks) {
        const { ids, skipped } = encodePrompt(model, chk.prompt);
        assert.deepEqual(skipped, []);
        assert.deepEqual(ids, chk.ids);

        const logits = session.forwardExact(ids);
        assert.equal(logits.length, chk.last_logits.length);

        let maxDiff = 0;
        let bestId = 0;
        for (let i = 0; i < logits.length; i++) {
          const diff = Math.abs(logits[i]! - chk.last_logits[i]!);
          if (diff > maxDiff) maxDiff = diff;
          if (logits[i]! > logits[bestId]!) bestId = i;
        }
        assert.ok(maxDiff < 2e-4, `${modelId} prompt=${JSON.stringify(chk.prompt)} maxDiff=${maxDiff}`);
        assert.equal(bestId, chk.top1_id);
        assert.equal(model.chars[bestId], chk.top1_char);
      }
    });
  }

  it("KV-cached appendAndForward matches forwardExact for sequences within block_size", async () => {
    const model = await unpackPoetryBundle(readBundle("poetry-gpt-small"));
    const s1 = new PoetrySession(model);
    const s2 = new PoetrySession(model);

    const { ids } = encodePrompt(model, "Güneş doğdu ufuktan\nKuşlar");
    const pre = ids.slice(0, 10);
    const rest = ids.slice(10);

    let lastLogits = s1.prefill(pre);
    for (const id of rest) lastLogits = s1.appendAndForward(id);
    const exactLogits = s2.forwardExact(ids);

    let maxDiff = 0;
    for (let i = 0; i < exactLogits.length; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(lastLogits[i]! - exactLogits[i]!));
    }
    assert.ok(maxDiff < 1e-5, `KV cache drift: ${maxDiff}`);
  });

  it("handles unknown characters, deterministic sampling, and sliding-window generation beyond block_size", async () => {
    const model = await unpackPoetryBundle(readBundle("poetry-gpt-small"));
    const enc = encodePrompt(model, "Gönül 😀");
    assert.deepEqual(enc.skipped, ["😀"]);
    assert.equal(decodeIds(model, enc.ids), "Gönül ");

    const session = new PoetrySession(model);
    let logits = session.prefill(enc.ids);
    const greedy = sampleNextToken(model, logits, { temperature: 0, topK: null, topP: null });
    const top1 = sampleNextToken(model, logits, { temperature: 1.0, topK: 1, topP: null, rand: mulberry32(1) });
    assert.equal(greedy.nextId, top1.nextId);
    assert.ok(greedy.candidates.length >= 5);

    // Generate past block_size (64) to exercise sliding-window rollover
    const run = (seed: number) => {
      session.reset();
      const rand = mulberry32(seed);
      const out = [...enc.ids];
      logits = session.prefill(out);
      for (let i = 0; i < 80; i++) {
        const step = sampleNextToken(model, logits, { temperature: 0.85, topK: 25, topP: 0.92, rand });
        out.push(step.nextId);
        logits = session.appendAndForward(step.nextId);
      }
      return decodeIds(model, out);
    };
    const poemA = run(42);
    const poemB = run(42);
    assert.equal(poemA, poemB);
    assert.equal(poemA.length, "Gönül ".length + 80);
  });
});
