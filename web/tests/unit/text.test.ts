/**
 * Chapter 6's engine (engines/text) against Python: tests/fixtures/text-parity.json and public/data/text-*.js were
 * written by tools/export_text_assets.py with Embeddings_Corpus.py. The corpus is read from the data file and every
 * step is computed again here: words, vocabulary, BPE, TF-IDF, the classifier, PPMI and SVD, skip-gram, reading.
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
import { Rand } from "../../src/engines/rand.ts";
import { BPE, suffixPieces, tokenCost, trainBPE, type Merge } from "../../src/engines/text/bpe.ts";
import { corpusOf, modelOf, type CorpusFile, type ModelsFile } from "../../src/engines/text/corpus.ts";
import { cooccurrence, idStreams, pairCounts, positive, ppmi, randomizedSvd, vocabulary } from "../../src/engines/text/count.ts";
import { epochPairs, keepProbability, pairGradient, previewPairStep, SkipGram } from "../../src/engines/text/sgns.ts";
import { analogy, compareSpaces, neighbours, neighbourOverlap, pca2, pick, unitRows, wordBranches } from "../../src/engines/text/space.ts";
import { heaps, zipf } from "../../src/engines/text/stats.ts";
import { confusion, predict, search, softmaxSteps, TfIdf } from "../../src/engines/text/tfidf.ts";
import { branchesOf, byCodePoint, countWords, paragraphs, splitDocuments, trLower, trUpper, words } from "../../src/engines/text/text.ts";
import { corpusArchive, crc32, README } from "../../src/chapters/embeddings/zip.ts";

const web = join(dirname(fileURLToPath(import.meta.url)), "../..");

function data<T>(name: string): T {
  const window: { __AI_DATA__?: Record<string, unknown> } = {};
  runInNewContext(readFileSync(join(web, `public/data/${name}.js`), "utf8"), { window });
  return structuredClone(window.__AI_DATA__![name]) as T; // into this realm, so that deepStrictEqual compares plain arrays
}
const gz = (p: { gzip: string }) => new Uint8Array(gunzipSync(fromBase64(p.gzip)));

const corpusFile = JSON.parse(new TextDecoder().decode(gz(data<{ json: { gzip: string } }>("text-corpus").json))) as CorpusFile;
const corpus = corpusOf(corpusFile);
const docs = corpus.docs;
const modelsFile = data<ModelsFile>("text-models");
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fx = JSON.parse(readFileSync(join(web, "tests/fixtures/text-parity.json"), "utf8")) as any;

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

describe("text: words and the corpus", () => {
  it("holds the corpus as it is in corpus/ (run tools/export_text_assets.py after changing a document)", () => {
    for (const d of corpusFile.docs) {
      const path = join(web, "..", "corpus", d.b, d.l === "en" ? "en" : "", d.f);
      const lines = readFileSync(path, "utf8").replace(/\r\n?/g, "\n").split("\n"); // as Python reads text files
      const end = lines.indexOf("---", 1);
      assert.equal(lines.slice(end + 1).join("\n"), d.x, path);
    }
  });

  it("splits words as Embeddings_Corpus.words(): Turkish lower case, letters only, NFC", () => {
    for (const s of fx.words) {
      assert.deepEqual(words(s.text), s.tr, s.text);
      assert.deepEqual(words(s.text, "en"), s.en, s.text);
    }
    assert.equal(trLower("IŞIK İZMİR"), "ışık izmir");
    assert.equal(trUpper("ışık izmir"), "IŞIK İZMİR");
    assert.notEqual("İ".toLowerCase(), "i", "the trap: plain toLowerCase() leaves a combining dot");
  });

  it("reads the same corpus: documents, every word and its count, Zipf, Heaps, the documents kept apart", () => {
    const c = fx.corpus;
    assert.equal(docs.length, c.docs);
    assert.equal(corpus.english.length, c.translations);
    const counts = countWords(docs.map((d) => d.words));
    let tokens = 0;
    for (const n of counts.values()) tokens += n;
    assert.equal(tokens, c.tokens);
    assert.equal(counts.size, c.distinct);
    const lines = [...counts.keys()].sort(byCodePoint).map((w) => `${w} ${counts.get(w)}`);
    assert.equal(createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 16), c.hash, "every word and its count");
    assert.ok(Math.abs(zipf(counts) - c.zipf) < 1e-12);
    const h = heaps(docs);
    assert.deepEqual(h.points, c.heaps.points);
    assert.ok(Math.abs(h.beta - c.heaps.beta) < 1e-12 && Math.abs(h.K / c.heaps.K - 1) < 1e-12);
    assert.deepEqual(
      [...splitDocuments(docs)].sort((a, b) => a - b),
      c.held,
    );
    assert.equal(paragraphs(docs).length, c.paragraphs);
    assert.deepEqual(branchesOf(docs), corpusFile.branches);
  });
});

describe("text: corpus.zip", () => {
  it("rebuilds every file of corpus/ byte for byte, in a valid ZIP", () => {
    assert.equal(crc32(new TextEncoder().encode("hello")), 0x3610a686);
    const zip = corpusArchive(corpusFile);
    const view = new DataView(zip.buffer);
    const dec = new TextDecoder();
    let at = 0;
    let n = 0;
    while (view.getUint32(at, true) === 0x04034b50) {
      const size = view.getUint32(at + 18, true);
      const nameLength = view.getUint16(at + 26, true);
      const name = dec.decode(zip.subarray(at + 30, at + 30 + nameLength));
      const data = zip.subarray(at + 30 + nameLength, at + 30 + nameLength + size);
      assert.equal(crc32(data), view.getUint32(at + 14, true), name);
      const original = name === "corpus/README.md" ? README : readFileSync(join(web, "..", name), "utf8").replace(/\r\n?/g, "\n");
      assert.equal(dec.decode(data), original, name);
      at += 30 + nameLength + size;
      n++;
    }
    assert.equal(n, corpusFile.docs.length + 1);
    assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50, "the end record");
    assert.equal(view.getUint16(zip.length - 12, true), n);
  });
});

describe("text: BPE", () => {
  const all = docs.flatMap((d) => d.words);
  const merges = trainBPE(countWords([all]), 2000);
  const bpe = new BPE(merges);

  it("learns the same 2000 merges as Python, in the same order and with the same counts", () => {
    assert.equal(merges.length, fx.bpe.merges.length);
    merges.forEach((m: Merge, i: number) => assert.deepEqual(m, fx.bpe.merges[i], `merge ${i + 1}`));
  });

  it("splits words the same way and finds the same suffixes", () => {
    assert.equal(bpe.tokens(all), fx.bpe.tokens);
    for (const [w, pieces] of Object.entries(fx.bpe.splits)) assert.deepEqual(bpe.split(w), pieces, w);
    assert.deepEqual(suffixPieces(all, bpe), fx.bpe.suffixes);
    const steps = bpe.steps("kolonlarda");
    assert.deepEqual(steps.at(-1)!.pieces, bpe.split("kolonlarda"));
    for (let i = 1; i < steps.length; i++)
      assert.ok(steps[i].merge > steps[i - 1].merge, "merges are applied in the order they were learned");
  });

  it("counts the same tokens for the same documents in Turkish and English", () => {
    assert.deepEqual(tokenCost(docs, corpus.english), fx.cost);
  });
});

describe("text: TF-IDF and the branch classifier", () => {
  const units = paragraphs(docs);

  it("finds the same paragraphs with the same scores", () => {
    const tfidf = new TfIdf(units.map((u) => u.words));
    assert.equal(tfidf.vocab.length, fx.tfidf.vocab);
    for (const [w, idf] of Object.entries(fx.tfidf.idf)) assert.ok(Math.abs(tfidf.idf[tfidf.index.get(w)!] - (idf as number)) < 1e-12, w);
    const X = tfidf.matrix(units.map((u) => u.words));
    for (const s of fx.search) {
      const hits = search(X, tfidf.vector(words(s.query)), 5);
      assert.deepEqual(
        hits.map((h) => h.row),
        s.rows,
        s.query,
      );
      assert.ok(
        relDiff(
          hits.map((h) => h.score),
          s.scores,
        ) < 1e-12,
      );
    }
  });

  it("trains the same softmax regression on the same paragraphs and gets the same confusion matrix", () => {
    const names = branchesOf(docs);
    const held = splitDocuments(docs);
    const train = units.filter((u) => !held.has(u.doc));
    const test = units.filter((u) => held.has(u.doc));
    const tfidf = new TfIdf(
      train.map((u) => u.words),
      2,
    );
    const label = (u: { doc: number }) => names.indexOf(docs[u.doc].branch);
    const c = fx.classify;
    assert.equal(train.length, c.train);
    assert.equal(test.length, c.test);
    assert.equal(tfidf.vocab.length, c.features);
    const model = finish(softmaxSteps(tfidf.matrix(train.map((u) => u.words)), train.map(label), names.length));
    assert.ok(
      relDiff(
        Array.from({ length: 5 }, (_, i) => model.W[i * names.length]),
        c.W00,
      ) < 1e-9,
    );
    assert.ok(relDiff(model.b, c.b) < 1e-9);
    const pred = predict(tfidf.matrix(test.map((u) => u.words)), model);
    assert.deepEqual(confusion(test.map(label), pred, names.length), c.confusion);
  });
});

describe("text: counting and prediction on a small part of the corpus", () => {
  const s = fx.small;
  const small = s.files.map(([b, f]: [string, string]) => docs.find((d) => d.branch === b && d.file === f)!);
  const v = vocabulary(small, 3);
  const streams = idStreams(small, v.index);

  it("has the same vocabulary, co-occurrence counts and PPMI", () => {
    assert.deepEqual(v.words, s.vocab);
    assert.deepEqual([...v.counts], s.counts);
    const co = cooccurrence(streams, v.words.length, 2);
    assert.equal(co.vals.length, s.cooc.entries);
    assert.equal(
      co.vals.reduce((a, b) => a + b, 0),
      s.cooc.total,
    );
    assert.deepEqual(
      s.cooc.first.map((_: unknown, i: number) => [co.rows[i], co.cols[i], co.vals[i]]),
      s.cooc.first,
    );
    const p = ppmi(co);
    assert.ok(relDiff(p.subarray(0, 20), s.ppmi.first) < 1e-12);
    assert.equal(positive(co, p).vals.length, s.ppmi.positive);
  });

  it("finds the same singular values and vectors (randomized SVD, the same random directions)", () => {
    const co = cooccurrence(streams, v.words.length, 2);
    const svd = finish(randomizedSvd(positive(co, ppmi(co)), 6, 3));
    assert.ok(relDiff(svd.S, s.svd.S) < 1e-10, "singular values");
    assert.ok(relDiff(svd.U, s.svd.U) < 1e-7, "singular vectors, signs fixed the same way");
  });

  it("draws the same (word, context) pairs", () => {
    const pairs = epochPairs(streams, keepProbability(v.counts, 1e-3), 3, new Rand(11));
    assert.equal(pairs.centers.length, s.pairs.count);
    assert.deepEqual([...pairs.centers.subarray(0, 40)], s.pairs.centers);
    assert.deepEqual([...pairs.contexts.subarray(0, 40)], s.pairs.contexts);
  });

  it("trains the same skip-gram as PyTorch, step for step", () => {
    const sg = new SkipGram(streams, v.counts, { dim: 8, window: 3, negative: 3, epochs: 2, lr: 0.05, batch: 16, seed: 7 });
    for (let e = 0; e < 2; e++) finish(sg.epochSteps());
    assert.ok(relDiff(sg.history, s.sgns.history) < 1e-9, `loss ${sg.history} vs ${s.sgns.history}`);
    assert.ok(relDiff(sg.W, s.sgns.W) < 1e-9, "word vectors");
    assert.ok(relDiff(sg.C, s.sgns.C) < 1e-9, "context vectors");
  });

  it("matches a full-table step with duplicate negatives and a positive drawn as noise", () => {
    const d = 3;
    const W = Float64Array.from({ length: 4 * d }, (_, i) => (i - 6) / 10);
    const C = Float64Array.from({ length: 4 * d }, (_, i) => (3 - i) / 10);
    const noise = [2, 1, 3, 2, 1];
    const lr = 0.025;
    const step = previewPairStep(W, C, d, 3, 1, noise, lr);
    const gW = new Float64Array(W.length);
    const gC = new Float64Array(C.length);
    const before = pairGradient(W, C, d, 3, 1, noise, gW, gC);
    assert.equal(step.rows, 4); // W[3], C[1], C[2], C[3]
    assert.equal(step.wordGrad, Math.hypot(...gW.subarray(3 * d)));
    assert.equal(step.contextGrad, Math.hypot(...gC.subarray(d, 2 * d)));
    assert.equal(step.before, before);
    const after = pairGradient(
      W.map((v, i) => v - lr * gW[i]),
      C.map((v, i) => v - lr * gC[i]),
      d,
      3,
      1,
      noise,
      gW,
      gC,
    );
    assert.equal(step.after, after);
  });

  it("has the gradient of the loss (finite differences)", () => {
    const r = new Rand(5);
    const d = 6;
    const W = Float64Array.from({ length: 4 * d }, () => r.gauss() * 0.5);
    const C = Float64Array.from({ length: 4 * d }, () => r.gauss() * 0.5);
    const gW = new Float64Array(W.length);
    const gC = new Float64Array(C.length);
    const noise = [2, 3, 2];
    pairGradient(W, C, d, 0, 1, noise, gW, gC);
    const loss = () => pairGradient(W, C, d, 0, 1, noise, new Float64Array(W.length), new Float64Array(C.length));
    for (const [M, g] of [
      [W, gW],
      [C, gC],
    ] as const)
      for (let i = 0; i < M.length; i++) {
        const keep = M[i];
        M[i] = keep + 1e-6;
        const up = loss();
        M[i] = keep - 1e-6;
        const down = loss();
        M[i] = keep;
        assert.ok(Math.abs((up - down) / 2e-6 - g[i]) < 1e-7, `entry ${i}`);
      }
  });
});

describe("text: the whole corpus and the shipped vectors", () => {
  it("has the vocabulary the models were trained on", () => {
    const v = vocabulary(docs);
    assert.deepEqual(v.words, modelsFile.words);
    assert.deepEqual([...v.counts], modelsFile.counts);
  });

  it("finds counting's singular values on the whole corpus", () => {
    const v = vocabulary(docs);
    const co = cooccurrence(idStreams(docs, v.index), v.words.length, 5);
    assert.deepEqual(pairCounts(co), { diagonal: 1617, pairs: 572486 });
    const svd = finish(randomizedSvd(positive(co, ppmi(co)), 50, 0));
    assert.ok(relDiff(svd.S.subarray(0, 10), fx.ppmi.singular) < 1e-6, `${[...svd.S.subarray(0, 3)]} vs ${fx.ppmi.singular.slice(0, 3)}`);
  });

  it("reads the shipped vectors as Python does: neighbours, analogies, alignment, a map, branches", async () => {
    const names = Object.keys(modelsFile.models);
    const units: Record<string, Float64Array> = {};
    let d = 0;
    for (const name of names) {
      const m = await modelOf(modelsFile, name);
      d = m.dim;
      units[name] = unitRows(m.vectors, m.words.length, d);
      for (const [w, ids] of Object.entries(fx.reading[name].neighbours))
        assert.deepEqual(
          neighbours(units[name], d, m.words, m.index.get(w)!, 10).map((h) => h.index),
          ids,
          `${name}: ${w}`,
        );
    }
    const index = new Map(modelsFile.words.map((w, i) => [w, i]));
    for (const row of modelsFile.analogies) {
      const [a, b, c, e] = row.words.map((w) => index.get(w)!);
      for (const name of names) {
        const r = analogy(units[name], d, modelsFile.words, [a, b, c], 3, e);
        assert.equal(r.rank, row.rank[name], `${name}: ${row.words.join(" ")}`);
        assert.deepEqual(
          r.top.map((h) => h.index),
          row.top[name],
        );
        assert.equal(r.kept.index, row.kept[name]);
      }
    }
    const al = fx.reading.align;
    const rows = modelsFile.counts.flatMap((c, i) => (c >= 10 ? [i] : []));
    assert.equal(rows.length, al.rows);
    const A = unitRows(pick(units["sgns-0"], d, rows), rows.length, d);
    const B = unitRows(pick(units["sgns-1"], d, rows), rows.length, d);
    const cmp = compareSpaces(A, B, rows.length, d);
    assert.ok(Math.abs(cmp.before - al.before) < 1e-9 && Math.abs(cmp.after - al.after) < 1e-9, `${cmp.before} ${cmp.after}`);
    assert.ok(Math.abs(neighbourOverlap(A, B, rows.length, d) - al.overlap) < 1e-12);
    const sel = fx.reading.pca.rows as number[];
    const P = pca2(unitRows(pick(units["sgns-0"], d, sel), sel.length, d), sel.length, d);
    assert.ok(relDiff(Array.from(P.points.subarray(0, 20)), fx.reading.pca.first.flat()) < 1e-9);
    const main = await modelOf(modelsFile, "sgns-0");
    for (const { pair, score } of fx.reading.scores) {
      const [i, j] = pair.map((w: string) => main.index.get(w)!);
      let dot = 0;
      for (let k = 0; k < main.dim; k++) dot += main.vectors[i * main.dim + k] * main.contexts![j * main.dim + k];
      assert.ok(Math.abs(dot - score) < 1e-9, `u·v of ${pair}`);
    }
    const lab = wordBranches(docs, modelsFile.words);
    assert.equal(lab.label.filter((x) => x >= 0).length, fx.reading.labels["branch words"]);
    assert.deepEqual([...lab.label.subarray(0, 50)], fx.reading.labels.first);
  });
});
