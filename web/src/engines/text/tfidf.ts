/**
 * Texts as vectors over the vocabulary (TF-IDF), search by cosine, and which branch a paragraph comes from
 * (softmax regression, chapter 2's linear layer): TfIdf, search() and softmax_regression() in Embeddings_Corpus.py.
 */
import { byCodePoint } from "./text.ts";

/** A sparse matrix, row by row (CSR). */
export interface Csr {
  rows: number;
  cols: number;
  /** row r's entries are ptr[r] … ptr[r + 1] − 1 */
  ptr: Int32Array;
  idx: Int32Array;
  val: Float64Array;
}

/** each word's count times log(N / df), the vector scaled to length 1; df: the number of the N texts with the word */
export class TfIdf {
  readonly vocab: string[];
  readonly index = new Map<string, number>();
  readonly idf: Float64Array;
  readonly df: Int32Array;

  constructor(lists: readonly (readonly string[])[], minDf = 1) {
    const df = new Map<string, number>();
    for (const ws of lists) for (const w of new Set(ws)) df.set(w, (df.get(w) ?? 0) + 1);
    this.vocab = [...df.keys()].filter((w) => df.get(w)! >= minDf).sort(byCodePoint);
    this.vocab.forEach((w, i) => this.index.set(w, i));
    this.df = Int32Array.from(this.vocab, (w) => df.get(w)!);
    this.idf = Float64Array.from(this.df, (d) => Math.log(lists.length / d));
  }

  /** One text's vector: its word numbers (ascending) and values. */
  vector(ws: readonly string[]): { idx: Int32Array; val: Float64Array } {
    const c = new Map<number, number>();
    for (const w of ws) {
      const i = this.index.get(w);
      if (i !== undefined) c.set(i, (c.get(i) ?? 0) + 1);
    }
    const idx = Int32Array.from([...c.keys()].sort((a, b) => a - b));
    const val = Float64Array.from(idx, (i) => c.get(i)! * this.idf[i]);
    let s = 0;
    for (const v of val) s += v * v;
    const norm = Math.sqrt(s);
    if (norm > 0) for (let k = 0; k < val.length; k++) val[k] /= norm;
    return { idx, val };
  }

  matrix(lists: readonly (readonly string[])[]): Csr {
    const vecs = lists.map((ws) => this.vector(ws));
    const ptr = new Int32Array(lists.length + 1);
    vecs.forEach((v, r) => (ptr[r + 1] = ptr[r] + v.idx.length));
    const idx = new Int32Array(ptr[lists.length]);
    const val = new Float64Array(ptr[lists.length]);
    vecs.forEach((v, r) => {
      idx.set(v.idx, ptr[r]);
      val.set(v.val, ptr[r]);
    });
    return { rows: lists.length, cols: this.vocab.length, ptr, idx, val };
  }
}

/** X·M for a dense M (X.cols × k, row-major): X.rows × k. */
export function csrTimes(X: Csr, M: Float64Array, k: number): Float64Array {
  const out = new Float64Array(X.rows * k);
  for (let r = 0; r < X.rows; r++) {
    const o = r * k;
    for (let p = X.ptr[r]; p < X.ptr[r + 1]; p++) {
      const v = X.val[p];
      const m = X.idx[p] * k;
      for (let j = 0; j < k; j++) out[o + j] += v * M[m + j];
    }
  }
  return out;
}

/** Xᵀ·M for a dense M (X.rows × k, row-major): X.cols × k. */
export function csrTransposeTimes(X: Csr, M: Float64Array, k: number): Float64Array {
  const out = new Float64Array(X.cols * k);
  for (let r = 0; r < X.rows; r++) {
    const m = r * k;
    for (let p = X.ptr[r]; p < X.ptr[r + 1]; p++) {
      const v = X.val[p];
      const o = X.idx[p] * k;
      for (let j = 0; j < k; j++) out[o + j] += v * M[m + j];
    }
  }
  return out;
}

/** The rows of X sorted by their cosine with a query vector (both of length 1): the best `k`. */
export function search(X: Csr, query: { idx: Int32Array; val: Float64Array }, k = 5): { row: number; score: number }[] {
  const q = new Float64Array(X.cols);
  query.idx.forEach((i, j) => (q[i] = query.val[j]));
  const score = csrTimes(X, q, 1);
  return topK(score, k).map((row) => ({ row, score: score[row] }));
}

/** The indices of the k largest values, ties to the smaller index (numpy's stable argsort of −values). */
export function topK(values: ArrayLike<number>, k: number, skip?: (i: number) => boolean): number[] {
  const best: number[] = [];
  for (let i = 0; i < values.length; i++) {
    if (skip?.(i)) continue;
    const v = values[i];
    if (best.length === k && !(v > values[best[k - 1]])) continue;
    let j = best.length < k ? best.length : k - 1;
    best[j] = i;
    while (j > 0 && v > values[best[j - 1]]) {
      best[j] = best[j - 1];
      best[--j] = i;
    }
  }
  return best;
}

export interface Classifier {
  /** features × classes, row-major */
  W: Float64Array;
  b: Float64Array;
  classes: number;
}

/**
 * Softmax regression on sparse vectors: logits = X·W + b, the mean cross-entropy plus l2/2·|W|², full-batch Adam
 * from zero weights. A generator: yields after every epoch with the loss, so a page can draw the curve.
 */
export function* softmaxSteps(
  X: Csr,
  y: ArrayLike<number>,
  classes: number,
  epochs = 200,
  lr = 0.05,
  l2 = 1e-4,
): Generator<number, Classifier> {
  const C = classes;
  const W = new Float64Array(X.cols * C);
  const b = new Float64Array(C);
  const mW = new Float64Array(W.length);
  const vW = new Float64Array(W.length);
  const mb = new Float64Array(C);
  const vb = new Float64Array(C);
  const [b1, b2, eps] = [0.9, 0.999, 1e-8];
  let b1t = 1;
  let b2t = 1;
  const n = X.rows;
  for (let e = 0; e < epochs; e++) {
    const z = csrTimes(X, W, C);
    let loss = 0;
    for (let r = 0; r < n; r++) {
      const o = r * C;
      let max = -Infinity;
      for (let j = 0; j < C; j++) max = Math.max(max, (z[o + j] += b[j]));
      let s = 0;
      for (let j = 0; j < C; j++) s += z[o + j] = Math.exp(z[o + j] - max);
      for (let j = 0; j < C; j++) z[o + j] /= s;
      loss -= Math.log(z[o + y[r]]);
      z[o + y[r]] -= 1;
      for (let j = 0; j < C; j++) z[o + j] /= n; // now d(mean cross-entropy)/d(logits)
    }
    const gW = csrTransposeTimes(X, z, C);
    const gb = new Float64Array(C);
    for (let r = 0; r < n; r++) for (let j = 0; j < C; j++) gb[j] += z[r * C + j];
    b1t *= b1;
    b2t *= b2;
    for (let i = 0; i < W.length; i++) {
      const g = gW[i] + l2 * W[i];
      mW[i] = mW[i] * b1 + (1 - b1) * g;
      vW[i] = vW[i] * b2 + (1 - b2) * g * g;
      W[i] -= (lr * (mW[i] / (1 - b1t))) / (Math.sqrt(vW[i] / (1 - b2t)) + eps);
    }
    for (let j = 0; j < C; j++) {
      const g = gb[j];
      mb[j] = mb[j] * b1 + (1 - b1) * g;
      vb[j] = vb[j] * b2 + (1 - b2) * g * g;
      b[j] -= (lr * (mb[j] / (1 - b1t))) / (Math.sqrt(vb[j] / (1 - b2t)) + eps);
    }
    yield loss / n;
  }
  return { W, b, classes: C };
}

/** The predicted class of every row of X. */
export function predict(X: Csr, m: Classifier): Int32Array {
  const z = csrTimes(X, m.W, m.classes);
  const out = new Int32Array(X.rows);
  for (let r = 0; r < X.rows; r++) {
    let best = 0;
    for (let j = 1; j < m.classes; j++) if (z[r * m.classes + j] + m.b[j] > z[r * m.classes + best] + m.b[best]) best = j;
    out[r] = best;
  }
  return out;
}

/** counts[true][predicted] */
export function confusion(truth: ArrayLike<number>, pred: ArrayLike<number>, classes: number): number[][] {
  const m = Array.from({ length: classes }, () => new Array<number>(classes).fill(0));
  for (let i = 0; i < truth.length; i++) m[truth[i]][pred[i]]++;
  return m;
}
