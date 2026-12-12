/**
 * Chapter 7's engine (engines/attention) against Python: tests/fixtures/attention-parity.json and
 * public/data/attention-models.js were written by tools/export_attention_assets.py with Attention_Corpus.py. The
 * corpus and chapter 6's vectors are read from chapter 6's data files, and every step is computed again here:
 * sentences, blanks, the training step for step, the shipped models, the heads, the meanings, the classifier.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { gunzipSync } from "node:zlib";
import { fromBase64 } from "../../src/engines/data.ts";
import { Rand, shuffled } from "../../src/engines/rand.ts";
import { corpusOf, modelOf, type CorpusFile, type ModelsFile } from "../../src/engines/text/corpus.ts";
import {
  MODEL_ORDER,
  TRAIN_ONLY_ORDER,
  settingsOf,
  weightsOf,
  type AttentionFile,
  type TrainOnlyFile,
} from "../../src/engines/attention/data.ts";
import {
  evaluateSteps,
  forward,
  initWeights,
  scores,
  sentenceGrad,
  SETTINGS,
  softmaxInPlace,
  topK,
  Trainer,
  zeroGrads,
  type Grads,
  type Settings,
  type Weights,
} from "../../src/engines/attention/model.ts";
import { poolAccuracy, readable, trainPoolSteps } from "../../src/engines/attention/pool.ts";
import {
  averageOfOthers,
  contextVectors,
  frequencyScore,
  headDistances,
  nearestSameGroup,
  occurrences,
} from "../../src/engines/attention/read.ts";
import { chooseBlanks, corpusData, encodeText, idsOf, sentencesOf, validationExample } from "../../src/engines/attention/sentences.ts";
import { branchesOf, words } from "../../src/engines/text/text.ts";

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
const textModels = data<ModelsFile>("text-models");
const vocab = textModels.words;
const file = data<AttentionFile>("attention-models");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fx = JSON.parse(readFileSync(join(web, "tests/fixtures/attention-parity.json"), "utf8")) as any;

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

const finish = <T>(gen: Generator<unknown, T>): T => {
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
};

const full = corpusData(docs, vocab);

describe("attention: train-only comparison", () => {
  it("fits the vocabulary on training documents and scores every variant on the same eligible blanks", async () => {
    const clean = data<TrainOnlyFile>("attention-train-only");
    const cut = corpusData(docs, clean.vocab);
    const trainDocs = new Set(cut.train.map((row) => row.doc));
    assert.equal(trainDocs.size, clean.partitions.train.documents);
    assert.equal(new Set(cut.valid.map((row) => row.doc)).size, clean.partitions.valid.documents);
    assert.equal(new Set(cut.test.map((row) => row.doc)).size, clean.partitions.test.documents);
    const counts = new Map<string, number>();
    for (const index of trainDocs) {
      for (const w of words(docs[index].text, docs[index].lang)) counts.set(w, (counts.get(w) ?? 0) + 1);
    }
    const expected = [...counts]
      .filter(([, n]) => n >= 5)
      .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : a > b ? 1 : 0))
      .map(([word]) => word);
    assert.deepEqual(clean.vocab, expected);
    const V = expected.length;
    const testWords = cut.test.flatMap((r) => Array.from(r.ids));
    assert.equal(clean.testWords, testWords.length);
    assert.equal(clean.testUnknown, testWords.filter((id) => id === V).length);
    const eligible = frequencyScore(cut.counts, cut.test);
    assert.equal(eligible.blanks, clean.frequency.blanks);
    assert.ok(Math.abs(eligible.top5 - clean.frequency.top5) < 0.00001);
    const { at, ids } = clean.sample;
    assert.ok(cut.test.some((row) => row.ids.length === ids.length && row.ids.every((id, i) => id === ids[i])));
    assert.ok(ids[at] < V);
    const input = [...ids];
    input[at] = V + 1;
    const factors = [];
    for (const name of TRAIN_ONLY_ORDER) {
      const m = clean.models[name];
      assert.equal(m.test.blanks, eligible.blanks);
      const w = await weightsOf(m);
      assert.equal(w.V, V);
      assert.equal(w.s.init, "train-word2vec");
      factors.push(`${w.s.mix}/${w.s.positions}`);
      const predicted = scores(w, forward(w, input).H, at * w.d);
      assert.deepEqual(
        topK(predicted, 5).map(({ word }) => word),
        clean.sample.predictions[name],
      );
    }
    assert.deepEqual(factors, ["attention/sin", "uniform/sin", "attention/none", "uniform/none"]);
  });
});

describe("attention: sentences and blanks", () => {
  it("recognises only explicit mask markers and keeps ordinary words in order", () => {
    const index = new Map([
      ["qqboslukqq", 0],
      ["qqmaskqq", 1],
      ["basınç", 2],
    ]);
    const result = encodeText("qqboslukqq [MaSk] basınç __ qqmaskqq [MASK]", index, 3, 5);
    assert.deepEqual(result.words, ["qqboslukqq", "[MASK]", "basınç", "[MASK]", "qqmaskqq"]);
    assert.deepEqual(Array.from(result.ids), [0, 4, 2, 4, 1]);
    assert.equal(result.cut, 1);
  });
  it("uses chapter 6's vocabulary", () => {
    assert.equal(file.vocab.count, vocab.length);
    assert.equal(file.vocab.hash, sha(vocab.join("\n")));
  });

  it("cuts the corpus into the same sentences as Attention_Corpus.sentences()", () => {
    let count = 0;
    let wordsTotal = 0;
    for (const d of docs)
      for (const s of sentencesOf(d.text, d.lang)) {
        count++;
        wordsTotal += s.length;
      }
    assert.equal(count, fx.sentences.count);
    assert.equal(wordsTotal, fx.sentences.words);
    assert.equal(full.train.length, fx.sentences.train);
    assert.equal(full.valid.length, fx.sentences.valid);
    assert.equal(full.test.length, fx.sentences.test);
    const rows = [...full.train, ...full.valid, ...full.test].map((r, k) => ({ r, k }));
    rows.sort((a, b) => a.r.doc - b.r.doc || a.k - b.k);
    assert.equal(sha(rows.map(({ r }) => `${r.doc} ${r.words.join(" ")}`).join("\n")), fx.sentences.hash);
    assert.deepEqual(
      [...new Set(full.valid.map((r) => r.doc))].sort((a, b) => a - b),
      fx.sentences.valid_docs,
    );
    assert.deepEqual(
      full.train.slice(0, 5).map((r) => [...r.ids]),
      fx.sentences.first,
    );
    let unknown = 0;
    let n = 0;
    for (const { r } of rows)
      for (const id of r.ids) {
        n++;
        if (id === vocab.length) unknown++;
      }
    assert.ok(Math.abs(unknown / n - fx.sentences.unknown) < 1e-12);
  });

  it("draws the same blanks", () => {
    const rand = new Rand(5);
    const got = full.train.slice(0, 60).map((r) => chooseBlanks(r.ids, vocab.length, rand, SETTINGS.blanks));
    assert.deepEqual(got, fx.blanks);
  });

  it("chooses an interior validation word the model can predict in every branch", () => {
    const branches = new Set(docs.map((d) => d.branch));
    assert.equal(branches.size, 15);
    const rows = [...full.train, ...full.valid, ...full.test];
    for (const branch of branches) {
      const d = corpusData(docs, vocab, [branch], undefined, rows);
      const ex = validationExample(d);
      assert.ok(ex, branch);
      assert.ok(ex.at > 0 && ex.at < ex.ids.length - 1);
      assert.equal(d.vocab[ex.ids[ex.at]], ex.words[ex.at], branch);
      assert.ok(d.valid.some((r) => r.ids === ex.ids));
    }
    const d = corpusData(docs, vocab, ["betonarme", "hidrolik"], undefined, rows);
    assert.equal(d.vocab.length, 2277);
  });

  it("skips impossible examples and reports the absence of a scoreable validation word", () => {
    const missing = { words: ["a", "outside", "outside", "a"], ids: new Int32Array([0, 1, 1, 0]), doc: 1, branch: "test" };
    const valid = { ...missing, words: ["a", "outside", "a", "a"], ids: new Int32Array([0, 1, 0, 0]) };
    assert.equal(validationExample({ vocab: ["a"], valid: [missing] }), null);
    assert.equal(validationExample({ vocab: ["a"], valid: [missing, valid] })?.at, 2);
  });

  it("keeps the words of three branches as Python does", () => {
    const b = corpusData(docs, vocab, ["betonarme", "hidrolik", "ulastirma-trafik"]);
    assert.equal(b.vocab.length, fx.branches.vocab);
    assert.equal(sha(b.vocab.join("\n")), fx.branches.hash);
    assert.deepEqual(b.vocab.slice(0, 30), fx.branches.first);
    assert.equal(b.train.length, fx.branches.train);
    assert.equal(b.valid.length, fx.branches.valid);
    assert.equal(b.test.length, fx.branches.test);
    assert.deepEqual([...b.counts.subarray(0, 30)], fx.branches.counts);
    assert.deepEqual([...b.train[7].ids], fx.branches.ids);
  });
});

/** The engine's settings from a small run's Python settings. */
const small = (k: number): { s: Settings; branches: string[] } => ({
  s: settingsOf(fx.small[k].settings),
  branches: fx.small[k].settings.branches,
});

describe("attention: training, step for step against PyTorch (float64)", () => {
  for (let k = 0; k < fx.small.length; k++) {
    const { s, branches } = small(k);
    it(`trains the same model: ${s.mix}, positions ${s.positions}, ${s.heads} head(s)${s.residual ? ", residual" : ""}${s.freeze ? ", frozen vectors" : ""}`, () => {
      const d = corpusData(docs, vocab, branches);
      assert.equal(d.vocab.length, fx.small[k].vocab);
      const t = new Trainer(d.vocab.length, s, d.train, d.valid, d.counts, null);
      for (let e = 0; e < s.epochs; e++) finish(t.epochSteps());
      const py = fx.small[k];
      assert.ok(
        relDiff(
          t.history.map((r) => r.train),
          py.history.map((r: { train: number }) => r.train),
        ) < 1e-9,
        "training losses",
      );
      for (let e = 0; e < s.epochs; e++) {
        const a = t.history[e].valid!;
        const b = py.history[e].valid;
        assert.ok(Math.abs(a.loss - b.loss) < 1e-9 * Math.abs(b.loss), `validation loss of epoch ${e + 1}`);
        assert.equal(a.blanks, b.blanks);
        assert.ok(Math.abs(a.top1 - b.top1) < 1e-12 && Math.abs(a.top5 - b.top5) < 1e-12, "validation top-1 and top-5");
      }
      assert.equal(t.best!.epoch, py.best);
      for (const name of ["words", "special", "Wq", "Wk", "Wv", "Wo", "bias"] as const)
        assert.ok(relDiff(t.best!.w[name], py.weights[name]) < 1e-9, `${name}: ${relDiff(t.best!.w[name], py.weights[name])}`);
    });
  }

  for (const py of fx.digested) {
    const s = settingsOf(py.settings);
    it(`trains the same model: ${s.mix}, positions ${s.positions}, ${s.heads} heads of ${s.dim / s.heads}, residual ${s.residual}, pieces of ${s.minWords}–${s.maxLen} words`, () => {
      const d = corpusData(docs, vocab, py.settings.branches, { maxLen: s.maxLen, minWords: s.minWords });
      assert.equal(d.vocab.length, py.vocab);
      const t = new Trainer(d.vocab.length, s, d.train, d.valid, d.counts, null);
      for (let e = 0; e < s.epochs; e++) finish(t.epochSteps());
      assert.ok(
        relDiff(
          t.history.map((r) => r.train),
          py.history.map((r: { train: number }) => r.train),
        ) < 1e-9,
        "training losses",
      );
      assert.equal(t.best!.epoch, py.best);
      for (const name of ["words", "special", "Wq", "Wk", "Wv", "Wo", "bias"] as const) {
        const w = t.best!.w[name];
        const want = py.weights[name];
        let sum = 0;
        let squares = 0;
        for (const v of w) {
          sum += v;
          squares += v * v;
        }
        assert.ok(relDiff(w.subarray(0, want.first.length), want.first) < 1e-9, `${name}: first numbers`);
        assert.ok(Math.abs(sum - want.sum) < 1e-9 * Math.max(1, Math.abs(want.sum)), `${name}: sum ${sum} vs ${want.sum}`);
        assert.ok(Math.abs(squares - want.squares) < 1e-9 * want.squares, `${name}: sum of squares`);
      }
    });
  }

  it("has the gradient of the loss (finite differences)", () => {
    for (const change of [{}, { mix: "uniform" as const, residual: false }, { heads: 1 }]) {
      const s: Settings = { ...SETTINGS, dim: 6, heads: 2, init: "random", maxLen: 8, ...change };
      const V = 9;
      const counts = Int32Array.from({ length: V }, (_, i) => 1 + i);
      const w = initWeights(V, s, null, counts, new Rand(11));
      const x = [3, V + 1, 5, V, 2, V + 1];
      const holes = [1, 5];
      const targets = [4, 7];
      const lossOf = () => {
        const g = zeroGrads(w);
        return sentenceGrad(w, x, holes, targets, g, workFor(w));
      };
      const g: Grads = zeroGrads(w);
      sentenceGrad(w, x, holes, targets, g, workFor(w));
      const names = ["words", "special", "Wv", "Wo", "bias", ...(s.mix === "attention" ? (["Wq", "Wk"] as const) : [])] as const;
      for (const name of names) {
        const p = w[name];
        const grad = g[name]!;
        // the words of the sentence (3, 5, 2: input and output side), an output-only word (8), and [UNK], [MASK]
        const at = name === "words" ? [3 * 6, 5 * 6 + 2, 2 * 6 + 5, 8 * 6 + 1] : name === "special" ? [1, 6 + 4] : [0, 7, p.length - 1];
        for (const i of at) {
          const keep = p[i];
          p[i] = keep + 1e-6;
          const up = lossOf();
          p[i] = keep - 1e-6;
          const down = lossOf();
          p[i] = keep;
          const numeric = (up - down) / 2e-6;
          assert.ok(Math.abs(numeric - grad[i]) < 1e-6 * Math.max(1, Math.abs(numeric)), `${name}[${i}]: ${grad[i]} vs ${numeric}`);
        }
      }
    }
  });

  it("without positions, mixing the words mixes the outputs the same way (attention does not see the order)", () => {
    const s: Settings = { ...SETTINGS, dim: 8, heads: 2, init: "random", positions: "none" };
    const w = initWeights(20, s, null, new Int32Array(20).fill(1), new Rand(2));
    const ids = [4, 9, 1, 15, 7, 3];
    const order = [...shuffled(ids.length, new Rand(9))];
    const a = forward(w, ids);
    const b = forward(
      w,
      order.map((i) => ids[i]),
    );
    for (let r = 0; r < ids.length; r++)
      assert.ok(relDiff(b.H.subarray(r * 8, r * 8 + 8), a.H.subarray(order[r] * 8, order[r] * 8 + 8)) < 1e-12, `row ${r}`);
    const p = {
      ...w,
      s: { ...s, positions: "sin" as const },
      P: initWeights(20, { ...s, positions: "sin" }, null, new Int32Array(20).fill(1), new Rand(2)).P,
    };
    const c = forward(p, ids);
    const e = forward(
      p,
      order.map((i) => ids[i]),
    );
    assert.ok(relDiff(e.H.subarray(0, 8), c.H.subarray(order[0] * 8, order[0] * 8 + 8)) > 1e-3, "with positions the order counts");
  });
});

/** A work space as the engine makes it (the engine keeps its own private). */
function workFor(w: Weights) {
  const { d, heads, V } = w;
  const L = w.s.maxLen;
  const f = (n: number) => new Float64Array(n);
  return {
    X: f(L * d),
    K: f(L * d),
    Vv: f(L * d),
    gX: f(L * d),
    gK: f(L * d),
    gV: f(L * d),
    q: f(d),
    a: f(heads * L),
    c: f(d),
    o: f(d),
    hv: f(d),
    z: f(V),
    gh: f(d),
    gc: f(d),
    gq: f(d),
    ga: f(L),
  };
}

describe("attention: the shipped models", async () => {
  const models = Object.fromEntries(await Promise.all(MODEL_ORDER.map(async (n) => [n, await weightsOf(file.models[n])] as const)));

  for (const name of MODEL_ORDER)
    it(`${name}: the same numbers for a sentence, the same guesses, the same scores on 300 test sentences`, () => {
      const w = models[name];
      for (const ex of fx.shipped[name].examples) {
        const p = forward(w, ex.ids);
        assert.ok(relDiff(p.H, ex.H) < 1e-9, `h of "${ex.text}"`);
        assert.ok(relDiff(p.A, ex.A) < 1e-9, `weights of "${ex.text}"`);
        if (ex.top) {
          const at = (ex.ids as number[]).indexOf(w.V + 1);
          const z = scores(w, p.H, at * w.d);
          softmaxInPlace(z);
          const top = topK(z, 5);
          assert.deepEqual(
            top.map((t) => t.word),
            ex.top.map((t: number[]) => t[0]),
          );
          assert.ok(
            relDiff(
              top.map((t) => t.p),
              ex.top.map((t: number[]) => t[1]),
            ) < 1e-9,
          );
        }
      }
      const got = finish(evaluateSteps(w, full.test.slice(0, 300)));
      const want = fx.shipped[name].first300;
      assert.equal(got.blanks, want.blanks);
      assert.ok(Math.abs(got.loss - want.loss) < 1e-9 * want.loss, `loss ${got.loss} vs ${want.loss}`);
      assert.equal(Math.round(got.top1 * got.blanks), Math.round(want.top1 * want.blanks));
      assert.equal(Math.round(got.top5 * got.blanks), Math.round(want.top5 * want.blanks));
    });

  it("scores word frequency alone as Python does (the models' starting point)", () => {
    const f = frequencyScore(full.counts, full.test);
    const want = file.frequency.test;
    assert.equal(f.blanks, want.blanks);
    assert.ok(Math.abs(f.loss - want.loss) < 1e-5 && Math.abs(f.top1 - want.top1) < 1e-5 && Math.abs(f.top5 - want.top5) < 1e-5);
  });

  it("reads the heads' distances as Python does", () => {
    const dist = headDistances(models.attention, full.test.slice(0, 300));
    assert.ok(relDiff(dist, fx.heads300.flat()) < 1e-9);
  });

  it("finds the same share of same-branch neighbours for a word's vectors in context", async () => {
    const word = fx.senses.word as string;
    const all = occurrences([...full.train, ...full.valid, ...full.test], word);
    const by = new Map<string, number>();
    for (const o of all) by.set(o.row.branch, (by.get(o.row.branch) ?? 0) + 1);
    const top = [...by.entries()]
      .map(([b, n], k) => ({ b, n, k }))
      .sort((x, y) => y.n - x.n || x.k - y.k)
      .slice(0, 3)
      .map((x) => x.b);
    const found = all.filter((o) => top.includes(o.row.branch));
    assert.equal(found.length, fx.senses.occurrences);
    assert.equal(new Set(found.map((o) => o.row)).size, fx.senses.sentences);
    const groups = found.map((o) => o.row.branch);
    const where = found.map((o) => o.row);
    const w = models.attention;
    const vis = nearestSameGroup(contextVectors(w, found, false), found.length, w.d, groups, where).share;
    const hid = nearestSameGroup(contextVectors(w, found, true), found.length, w.d, groups, where).share;
    const sgns = await modelOf(textModels, "sgns-0");
    const avg = nearestSameGroup(averageOfOthers(Float64Array.from(sgns.vectors), w.d, found), found.length, w.d, groups, where).share;
    assert.ok(Math.abs(vis - fx.senses["attention, word visible"]) < 1e-12, `visible ${vis}`);
    assert.ok(Math.abs(hid - fx.senses["attention, word hidden"]) < 1e-12, `hidden ${hid}`);
    assert.ok(Math.abs(avg - fx.senses["average of the other words"]) < 1e-12, `average ${avg}`);
  });
});

describe("attention: the branch classifier of Theory 3", async () => {
  const sgns = await modelOf(textModels, "sgns-0");
  const vectors = Float64Array.from(sgns.vectors);
  const names = branchesOf(docs);
  const train = readable(full.train, vocab.length);
  const test = readable(full.test, vocab.length);
  const labels = Int32Array.from(train, (r) => names.indexOf(r.branch));
  const testLabels = Int32Array.from(test, (r) => names.indexOf(r.branch));

  for (const mode of ["average", "attention"] as const)
    it(`${mode}: the same weights and accuracy as PyTorch after two epochs`, () => {
      const m = finish(trainPoolSteps(train, labels, vectors, sgns.dim, names.length, mode, { epochs: 2, lr: 0.01, batch: 64, seed: 0 }));
      const want = fx.pool[mode];
      assert.ok(relDiff(m.q, want.q.length ? want.q : new Array(m.d).fill(0)) < 1e-9 || mode === "average", "q");
      assert.ok(relDiff(m.W, want.W) < 1e-9, "W");
      assert.ok(relDiff(m.b, want.b) < 1e-9, "b");
      assert.ok(Math.abs(poolAccuracy(m, test, testLabels, vectors) - want.accuracy) < 1e-12);
    });

  it("encodes a sentence typed by hand with the vocabulary ([UNK] for an unknown word)", () => {
    const ids = idsOf(["kolon", "qqq", "ve"], full.index, vocab.length);
    assert.deepEqual([...ids], [full.index.get("kolon"), vocab.length, full.index.get("ve")]);
  });

  it("reads typed sentences as Attention_Corpus.encode() does: [MASK] or _, cases, symbols, NFD, 32 words", () => {
    for (const t of fx.typed) {
      const e = encodeText(t.text, full.index, vocab.length);
      assert.deepEqual(e.words, t.words, t.text);
      assert.deepEqual([...e.ids], t.ids, t.text);
      assert.equal(e.cut, t.cut, t.text);
    }
  });
});
