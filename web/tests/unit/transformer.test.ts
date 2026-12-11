/**
 * Chapter 8's engine (engines/transformer) against Python: tests/fixtures/transformer-parity.json and
 * public/data/transformer-models.js were written by tools/export_transformer_assets.py with Transformer_Corpus.py
 * and ViT_MNIST.py. The corpus comes from chapter 6's data file, the digits from chapter 3's; every step is computed
 * again here: tokens, the shipped GPT, writing, counting models, the heads, small trainings step for step, the
 * copying toy, the ViT.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { gunzipSync } from "node:zlib";
import { firstWrittenNumber } from "../../src/chapters/transformer/facts.ts";
import { fromBase64 } from "../../src/engines/data.ts";
import { Rand } from "../../src/engines/rand.ts";
import { CopyIndex } from "../../src/engines/transformer/copies.ts";
import { corpusOf, type CorpusFile } from "../../src/engines/text/corpus.ts";
import { bitsPerChar, corpusDataSteps, splitParts, streamsWith } from "../../src/engines/transformer/corpus.ts";
import { gptOf, vitOf, type TransformerFile } from "../../src/engines/transformer/data.ts";
import {
  nextScores,
  nextScoresSteps,
  params,
  readStream,
  scoresOf,
  sequenceLoss,
  Session,
  softmaxInPlace,
  trace,
} from "../../src/engines/transformer/gpt.ts";
import { NGram } from "../../src/engines/transformer/ngram.ts";
import { copyTest, headRoles, lens, streamsOf, surprise } from "../../src/engines/transformer/read.ts";
import { byCodePoint } from "../../src/engines/text/text.ts";
import { generate, Writer } from "../../src/engines/transformer/sample.ts";
import { normalise, pretokens, Tokenizer } from "../../src/engines/transformer/tokens.ts";
import { evaluate, settingsOf, TOY, Trainer, ToyTrainer, toySequence } from "../../src/engines/transformer/train.ts";
import { clsAttention, patchesOf, positionSimilarity, swapPatches, vitForward } from "../../src/engines/transformer/vit.ts";

const web = join(dirname(fileURLToPath(import.meta.url)), "../..");

function data<T>(name: string): T {
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(readFileSync(join(web, `public/data/${name}.js`), "utf8"), { window });
  return structuredClone(window.__AI_DATA__![name]) as T;
}
const gz = (p: { gzip: string }) => new Uint8Array(gunzipSync(fromBase64(p.gzip)));
const sha = (text: string) => createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16);

const corpusFile = JSON.parse(new TextDecoder().decode(gz(data<{ json: { gzip: string } }>("text-corpus").json))) as CorpusFile;
const docs = corpusOf(corpusFile).docs;
const file = data<TransformerFile>("transformer-models");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fx = JSON.parse(readFileSync(join(web, "tests/fixtures/transformer-parity.json"), "utf8")) as any;

/** The largest difference, divided by the largest value of the reference. */
function relDiff(a: ArrayLike<number>, ref: ArrayLike<number>): number {
  assert.equal(a.length, ref.length, "lengths");
  let worst = 0;
  let scale = 1e-300;
  for (let i = 0; i < ref.length; i++) {
    worst = Math.max(worst, Math.abs(a[i] - ref[i]));
    scale = Math.max(scale, Math.abs(ref[i]));
  }
  return worst / scale;
}

const near = (a: number, b: number, tol: number, what: string) =>
  assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${what}: ${a} against ${b}`);

const finish = <T>(gen: Generator<unknown, T>): T => {
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
};

/** A digest as Python's digest(): the first 30 numbers, the sum and the sum of squares. */
function sameDigest(a: ArrayLike<number>, ref: { first: number[]; sum: number; squares: number }, tol: number, what: string) {
  assert.ok(relDiff(Array.from(a).slice(0, 30), ref.first) < tol, `${what}: first numbers`);
  let s = 0;
  let q = 0;
  for (let i = 0; i < a.length; i++) {
    s += a[i];
    q += a[i] * a[i];
  }
  near(s, ref.sum, tol, `${what}: sum`);
  near(q, ref.squares, tol, `${what}: squares`);
}

const gpt = await gptOf(file.gpt);
const EXAMPLE_LONG = docs.find((d) => d.text.length > 2000)!.text.slice(0, 1500);
const { tok, w } = gpt;
const streams = streamsWith(docs, tok);

describe("chapter 8: tokens", () => {
  it("normalises, cuts and splits typed texts as Python", () => {
    for (const t of fx.tokens.typed) {
      assert.equal(normalise(t.text), t.normal, JSON.stringify(t.text));
      assert.deepEqual(pretokens(t.normal), t.pre, JSON.stringify(t.text));
      assert.deepEqual(tok.pieces(t.text), t.pieces, JSON.stringify(t.text));
      assert.deepEqual(tok.encode(t.text), t.ids, JSON.stringify(t.text));
      assert.equal(tok.decode(t.ids), t.decoded, JSON.stringify(t.text));
    }
  });

  it("learns the same characters and 2,000 merges from the training documents", () => {
    const d = finish(corpusDataSteps(docs, 2000));
    assert.deepEqual(d.parts, fx.tokens.parts);
    assert.equal(sha(d.tok.chars.join("")), fx.tokens.chars);
    assert.deepEqual(d.tok.merges.slice(0, 30), fx.tokens.first);
    assert.equal(sha(d.tok.merges.map(([a, b, n]) => `${a} ${b} ${n}`).join("\n")), fx.tokens.merges);
    assert.equal(d.tok.vocab.length, fx.tokens.vocab);
    assert.deepEqual(d.tok.vocab, tok.vocab, "the data file's tokenizer is the learned one");
    for (const part of ["train", "valid", "test"] as const) {
      assert.equal(d[part].length, fx.tokens[part].length, part);
      assert.equal(sha(Array.from(d[part]).join(" ")), fx.tokens[part].hash, part);
      assert.equal(d.chars[part], fx.tokens.chars_count[part], part);
    }
    assert.deepEqual(splitParts(docs), fx.tokens.parts);
  });
});

describe("chapter 8: the shipped GPT", () => {
  it("computes Python's scores, streams, attention weights and logit lens", () => {
    for (const ex of fx.gpt.examples) {
      assert.deepEqual([0, ...tok.encode(ex.text)], ex.ids);
      const tr = trace(w, ex.ids);
      const d = w.cfg.dim;
      assert.ok(relDiff(scoresOf(w, tr.z, (tr.L - 1) * d), ex.last) < 1e-9, `${ex.text}: scores`);
      streamsOf(tr).forEach((x, k) => sameDigest(x, ex.stream[k], 1e-9, `${ex.text}: stream ${k}`));
      tr.blocks.forEach((b, l) => assert.ok(relDiff(b.A, ex.maps[l]) < 1e-9, `${ex.text}: block ${l}`));
      const rows = lens(w, tr);
      rows.forEach((r, i) =>
        assert.deepEqual(
          r.guesses.map((g) => tok.vocab[g.id]),
          ex.lens[i],
          `${ex.text}: lens at ${i}`,
        ),
      );
      assert.ok(relDiff(surprise(w, ex.ids), ex.surprise) < 1e-9, `${ex.text}: surprise`);
      // the logit lens at the last stage is the model's own prediction
      const last = readStream(w, tr.blocks[tr.blocks.length - 1].x2, 0);
      softmaxInPlace(last);
      assert.ok(Math.abs(last[ex.ids[1]] - ex.surprise[0]) < 1e-12);
    }
  });

  it("measures the loss of the first test windows as Python", () => {
    const window = streams.test.subarray(0, 2 * w.cfg.context + 1);
    near(evaluate(w, window).loss, fx.gpt.window_loss, 1e-10, "window loss");
    near(bitsPerChar(file.gpt.test.loss, file.gpt.tokens.test, file.gpt.chars_count.test), file.gpt.test.bpc, 1e-4, "bits per character");
  });

  it("scores the tail of every windowed stream, including a single target", () => {
    const context = w.cfg.context;
    for (const targets of [1, 129, 257]) {
      const src = Array.from(streams.test.subarray(0, targets + 1));
      let total = 0;
      for (let at = 0; at < targets; at += context) {
        const end = Math.min(at + context, targets);
        total += sequenceLoss(w, src.slice(at, end), src.slice(at + 1, end + 1));
      }
      const result = evaluate(w, src);
      assert.equal(result.tokens, targets);
      near(result.loss, total / targets, 1e-12, "all scored targets");
    }
  });

  it("stores comparable scores on the same complete target stream and retains the old protocol", () => {
    const targets = streams.test.length - 1;
    const context = w.cfg.context;
    assert.equal(file.evaluation?.protocol, "complete-windows-v1");
    assert.equal(file.evaluation.test_characters, streams.chars.test);
    assert.equal(file.gpt.test.targets, targets);
    assert.equal(file.gpt.test.context, context);
    assert.equal(file.variants.find((r) => r.name === "noattn")?.targets, targets);
    assert.equal(file.variants.find((r) => r.name === "chars")?.context, 256);
    assert.ok(file.historical_evaluation);
    const tri = new NGram(streams.train, tok.vocab.length, 3);
    const archived = file.historical_evaluation.ngram[2];
    const refreshed = file.ngram[2];
    assert.equal(refreshed.targets, targets);
    assert.equal(refreshed.context, context);
    near(tri.losses(streams.test).mean, archived.loss, 2e-6, "continuous trigram");
    near(tri.losses(streams.test, context).mean, refreshed.loss, 2e-6, "windowed trigram");
    assert.notEqual(archived.bpc, refreshed.bpc);
  });

  it("keeps a causal score unchanged when a later input token changes", () => {
    const ids = Array.from(streams.test.subarray(0, 5));
    const changed = [...ids];
    changed[3] = (ids[3] + 1) % w.cfg.V;
    const position = 2;
    const a = scoresOf(w, trace(w, ids).z, position * w.cfg.dim);
    const b = scoresOf(w, trace(w, changed).z, position * w.cfg.dim);
    assert.deepEqual(a, b);
  });

  it("writes the same tokens as Python with every sampling setting", () => {
    for (const s of fx.gpt.samples) {
      const prompt = tok.encode(s.prompt);
      assert.deepEqual(prompt, s.prompt_ids);
      const out = generate(w, prompt, s.n, { temperature: s.temperature, topK: s.top_k, topP: s.top_p }, s.seed);
      assert.deepEqual(out, s.ids, `${s.prompt.slice(0, 20)} T=${s.temperature} k=${s.top_k} p=${s.top_p}`);
    }
  });

  it("finds the heads' roles and the copy test's losses", () => {
    const rows = headRoles(w, streams.test, 4);
    rows.forEach((r, k) => {
      const ref = fx.gpt.heads[k];
      for (const key of ["previous", "itself", "first", "distance"] as const)
        near(r[key], ref[key], 1e-9, `block ${r.block} head ${r.head} ${key}`);
    });
    const c = copyTest(w, fx.gpt.copy.length, fx.gpt.copy.n);
    near(c.first, fx.gpt.copy.first, 1e-9, "first copy");
    near(c.second, fx.gpt.copy.second, 1e-9, "second copy");
  });
});

describe("chapter 8: counting models", () => {
  it("gives Python's probabilities and test losses (orders 1–3)", () => {
    const V = tok.vocab.length;
    const tri = new NGram(streams.train, V, 3);
    for (const [ctx, c, p] of fx.ngram.p) near(tri.p(ctx, c), p, 1e-13, `p(${c} | ${ctx})`);
    [1, 2, 3].forEach((order, k) =>
      near(new NGram(streams.train, V, order).losses(streams.test).mean, fx.ngram.exact[k], 1e-12, `order ${order}`),
    );
  });
});

describe("chapter 8: training", () => {
  it("trains small GPTs step for step as PyTorch (float64)", () => {
    for (const run of fx.small) {
      const s = settingsOf(run.settings);
      const d = finish(corpusDataSteps(docs, s.merges, s.branches));
      assert.equal(d.tok.vocab.length, run.vocab);
      assert.equal(sha(d.tok.merges.map(([a, b, n]) => `${a} ${b} ${n}`).join("\n")), run.merges);
      const t = new Trainer(s, d.tok.vocab.length, d.train, d.valid);
      finish(t.run());
      assert.equal(t.history.length, run.history.length);
      t.history.forEach((h, k) => {
        const ref = run.history[k];
        assert.equal(h.step, ref.step);
        if (ref.train === null) assert.ok(Number.isNaN(h.train));
        else near(h.train, ref.train, 1e-9, `step ${h.step} train`);
        near(h.valid, ref.valid, 1e-9, `step ${h.step} valid`);
      });
      assert.equal(t.best!.step, run.best);
      for (const p of params(t.best!.w))
        assert.ok(relDiff(p.data, run.weights[p.name]) < 1e-8, `${JSON.stringify(run.settings.branches)} ${p.name}`);
    }
  });

  it("makes the copying toy's sequences, curve and weights as Python", () => {
    const rand = new Rand(fx.toy_batch.seed);
    for (let b = 0; b < fx.toy_batch.batch; b++) {
      const { x, mask } = toySequence(TOY, rand);
      assert.deepEqual(Array.from(x), fx.toy_batch.x[b]);
      assert.deepEqual(Array.from(mask), fx.toy_batch.mask[b]);
    }
    for (const run of fx.toy) {
      const t = new ToyTrainer({ ...TOY, layers: run.layers, steps: run.steps });
      finish(t.run());
      assert.equal(t.curve.length, run.curve.length);
      t.curve.forEach((row, k) => {
        assert.equal(row.step, run.curve[k].step);
        near(row.loss, run.curve[k].loss, 1e-9, `${run.layers} layers, step ${row.step}: loss`);
        near(row.right, run.curve[k].right, 1e-12, `${run.layers} layers, step ${row.step}: right`);
      });
      for (const p of params(t.w)) sameDigest(p.data, run.weights[p.name], 1e-8, `${run.layers} layers ${p.name}`);
    }
  });
});

describe("chapter 8: the ViT", () => {
  it("preserves the CLS scores under a patch permutation only when position vectors are removed", async () => {
    const model = await vitOf(file.vit);
    const image = new Float64Array(784);
    image[0] = 1;
    image[28 + 1] = 0.5;
    const swapped = swapPatches(model, image, 0, 1);
    const patches = patchesOf(model, image, 1);
    const after = patchesOf(model, swapped, 1);
    const area = model.s.patch ** 2;
    assert.deepEqual(after.slice(area, 2 * area), patches.slice(0, area));
    assert.deepEqual(after.slice(0, area), patches.slice(area, 2 * area));
    const noPositions = { ...model, positions: null };
    assert.ok(relDiff(vitForward(noPositions, image, 1).scores, vitForward(noPositions, swapped, 1).scores) < 1e-10);
    assert.ok(relDiff(vitForward(model, image, 1).scores, vitForward(model, swapped, 1).scores) > 1e-6);
  });

  it("reads Python's digits, attention and position similarity", async () => {
    const v = await vitOf(file.vit);
    const mnist = data<{ images: { gzip: string } }>("mnist-test");
    const pixels = gz(mnist.images).subarray(16);
    fx.vit.images.forEach((img: number, k: number) => {
      // Python's digits are pixel / 255 in float32 (ViT_MNIST.mnist), the page divides in float64: round as Python did
      const x = Float64Array.from(pixels.subarray(img * 784, img * 784 + 784), (q) => Math.fround(q / 255));
      const pass = vitForward(v, x, 1);
      assert.ok(relDiff(pass.scores, fx.vit.logits[k]) < 1e-9, `image ${img}: scores`);
      const { perBlock, rollout } = clsAttention(v, pass);
      perBlock.forEach((m, l) => assert.ok(relDiff(m, fx.vit.cls[l][k]) < 1e-9, `image ${img}: block ${l}`));
      assert.ok(relDiff(rollout, fx.vit.rollout[k]) < 1e-9, `image ${img}: rollout`);
    });
    assert.ok(relDiff(positionSimilarity(v).subarray(0, 200), fx.vit.similarity) < 1e-9);
  });
});

describe("chapter 8: what the review found", () => {
  it("computes the scores past the context a block at a time, with the same numbers", () => {
    const ids = [0, ...gpt.tok.encode(EXAMPLE_LONG)].slice(0, gpt.w.cfg.context);
    assert.equal(ids.length, gpt.w.cfg.context);
    assert.deepEqual(finish(nextScoresSteps(gpt.w, ids)), nextScores(gpt.w, ids));
    // the writer once the window slides: the same scores whether it yields or not
    const a = new Writer(gpt.w, gpt.tok.encode(EXAMPLE_LONG));
    const b = new Writer(gpt.w, gpt.tok.encode(EXAMPLE_LONG));
    assert.ok(a.ids.length > gpt.w.cfg.context);
    assert.deepEqual(finish(a.scoreSteps()), b.scores());
  });

  it("feeds a prompt that fits the window a token at a time, with the numbers of one pass", () => {
    const prompt = gpt.tok.encode(EXAMPLE_LONG).slice(0, 60);
    const a = new Writer(gpt.w, prompt);
    const steps = a.scoreSteps();
    let yields = 0;
    let r = steps.next();
    for (; !r.done; r = steps.next()) yields++;
    assert.equal(yields, prompt.length); // [DOC] and 59 tokens fed, the 60th scored
    // the same numbers as pushing every token through the cache, as the writer did before
    const pushAll = (ids: number[]) => {
      const s = new Session(gpt.w);
      let z: Float64Array = new Float64Array(0);
      for (const id of ids) z = s.push(id);
      return z;
    };
    assert.deepEqual(r.value, pushAll([0, ...prompt]));
    // a token added later costs one step, and nothing new means the whole text again
    a.add(prompt[0]);
    assert.deepEqual(finish(a.scoreSteps()), pushAll([0, ...prompt, prompt[0]]));
    assert.deepEqual(finish(a.scoreSteps()), pushAll([0, ...prompt, prompt[0]]));
  });

  it("keeps an unseen character apart from a learned piece that reads [?]", () => {
    const tok = new Tokenizer(["?", "[", "]", "a"], [
      ["[", "?", 5],
      ["[?", "]", 5],
    ] as never);
    assert.equal(tok.vocab[tok.encode("[?]")[0]], "[?]");
    assert.notEqual(tok.encode("[?]")[0], 1);
    assert.deepEqual(tok.encode("aé"), [tok.index.get("a"), 1]);
    assert.deepEqual(tok.pieces("é"), ["[?]"]);
  });

  it("sorts strings by code point, as Python does", () => {
    assert.deepEqual(["😀", "\uFFFD", "a", "ab", "\uE000"].sort(byCodePoint), ["a", "ab", "\uE000", "\uFFFD", "😀"]);
  });

  it("reads a no-break space, a thin space or a tab as a space", () => {
    assert.equal(normalise("30\u00a0MPa\tve\u2009\u202fdaha"), "30 MPa ve daha");
    assert.deepEqual(gpt.tok.encode("30\u00a0MPa"), gpt.tok.encode("30 MPa"));
  });

  it("measures nothing on an empty stream", () => {
    const r = evaluate(gpt.w, []);
    assert.ok(Number.isNaN(r.loss));
    assert.equal(r.tokens, 0);
  });

  it("counts only full generated spans inside a single document", () => {
    const ids = [2, 3, 4, 5, 6, 7, 8, 9];
    const index = finish(CopyIndex.build([0, ...ids, 0, ...ids]));
    assert.equal(index.copies(ids.slice(0, 7)).total, 0);
    assert.equal(index.copies([0, ...ids.slice(0, 7)]).total, 0);
    assert.deepEqual(index.copies(ids).places, [{ at: 0, place: 1 }]);
    const two = index.copies([...ids, 10]);
    assert.equal(two.total, 2);
    assert.equal(two.found, 1);
    assert.equal(two.copied[8], 0);
  });

  it("reads an entire signed numeral without confusing a decimal prefix with the answer", () => {
    for (const [raw, value] of [
      ["30 MPa", 30],
      ["30,0", 30],
      ["30.5", 30.5],
      ["−30", -30],
      ["-30", -30],
      ["130", 130],
      ["30e2", 3000],
      ["30.000", null],
      ["…", null],
    ] as const)
      assert.equal(firstWrittenNumber(raw).value, value, raw);
  });
});
