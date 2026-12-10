/**
 * Counting: the words that get a vector, how often two words occur near each other, positive pointwise mutual
 * information (PPMI), and its largest singular directions (randomized SVD): vocabulary(), cooccurrence(), ppmi()
 * and randomized_svd() in Embeddings_Corpus.py, with the same random directions.
 */
import { Rand } from "../rand.ts";
import { eigenSymmetric, fixSigns, orthonormalize } from "./linalg.ts";
import { byCodePoint, countWords, type Doc } from "./text.ts";

export interface Vocabulary {
  words: string[];
  counts: Int32Array;
  index: Map<string, number>;
}

/** The words with at least minCount occurrences, the most frequent first (ties alphabetically). */
export function vocabulary(docs: readonly Pick<Doc, "words">[], minCount = 5): Vocabulary {
  const c = countWords(docs.map((d) => d.words));
  const words = [...c.keys()].filter((w) => c.get(w)! >= minCount).sort((a, b) => c.get(b)! - c.get(a)! || byCodePoint(a, b));
  const index = new Map(words.map((w, i) => [w, i]));
  return { words, counts: Int32Array.from(words, (w) => c.get(w)!), index };
}

/** Every document as word numbers; words without a vector are left out, so a window reaches over them. */
export const idStreams = (docs: readonly Pick<Doc, "words">[], index: Map<string, number>): Int32Array[] =>
  docs.map((d) => {
    const out: number[] = [];
    for (const w of d.words) {
      const i = index.get(w);
      if (i !== undefined) out.push(i);
    }
    return Int32Array.from(out);
  });

/** A sparse matrix as its non-zero entries, sorted by row and then column. */
export interface Coo {
  n: number;
  rows: Int32Array;
  cols: Int32Array;
  vals: Float64Array;
}

/** How often word j occurs within `window` words of word i, in the same document. */
export function cooccurrence(streams: readonly Int32Array[], V: number, window = 5): Coo {
  let total = 0;
  for (const x of streams) for (let k = 1; k <= Math.min(window, x.length - 1); k++) total += 2 * (x.length - k);
  const keys = new Float64Array(total);
  let p = 0;
  for (const x of streams)
    for (let k = 1; k <= Math.min(window, x.length - 1); k++) {
      for (let i = 0; i + k < x.length; i++) keys[p++] = x[i] * V + x[i + k];
      for (let i = 0; i + k < x.length; i++) keys[p++] = x[i + k] * V + x[i];
    }
  keys.sort();
  let unique = 0;
  for (let i = 0; i < keys.length; i++) if (i === 0 || keys[i] !== keys[i - 1]) unique++;
  const rows = new Int32Array(unique);
  const cols = new Int32Array(unique);
  const vals = new Float64Array(unique);
  let u = -1;
  for (let i = 0; i < keys.length; i++) {
    if (i === 0 || keys[i] !== keys[i - 1]) {
      u++;
      rows[u] = Math.floor(keys[i] / V);
      cols[u] = keys[i] - rows[u] * V;
    }
    vals[u]++;
  }
  return { n: V, rows, cols, vals };
}

/** x^alpha; for 0.75 as √√(x³), which Python computes to the same last digit (power() in Embeddings_Corpus.py). */
export const power = (x: number, alpha: number): number => (alpha === 0.75 ? Math.sqrt(Math.sqrt(x * x * x)) : x ** alpha);

/**
 * log P(w, c) / (P(w)·P(c)), and 0 where that is below 0. The context probabilities come from counts raised to
 * alpha, which lifts rare contexts.
 */
export function ppmi(co: Coo, alpha = 0.75): Float64Array {
  const V = co.n;
  let total = 0;
  const row = new Float64Array(V);
  const col = new Float64Array(V);
  for (let p = 0; p < co.vals.length; p++) {
    total += co.vals[p];
    row[co.rows[p]] += co.vals[p];
    col[co.cols[p]] += co.vals[p];
  }
  const pc = Float64Array.from(col, (c) => power(c, alpha));
  let s = 0;
  for (const v of pc) s += v;
  for (let j = 0; j < V; j++) pc[j] /= s;
  return Float64Array.from(co.vals, (n, p) => Math.max(0, Math.log(n / total / ((row[co.rows[p]] / total) * pc[co.cols[p]]))));
}

/** The entries with a value above 0, as a sparse matrix of the same size. */
export function positive(co: Coo, vals: Float64Array): Coo {
  const keep: number[] = [];
  vals.forEach((v, p) => {
    if (v > 0) keep.push(p);
  });
  return {
    n: co.n,
    rows: Int32Array.from(keep, (p) => co.rows[p]),
    cols: Int32Array.from(keep, (p) => co.cols[p]),
    vals: Float64Array.from(keep, (p) => vals[p]),
  };
}

/** A·M and Aᵀ·M for the sparse A and a dense M (n × k, row-major). */
function cooTimes(A: Coo, M: Float64Array, k: number, transpose: boolean): Float64Array {
  const out = new Float64Array(A.n * k);
  const [from, to] = transpose ? [A.rows, A.cols] : [A.cols, A.rows];
  for (let p = 0; p < A.vals.length; p++) {
    const v = A.vals[p];
    const o = to[p] * k;
    const m = from[p] * k;
    for (let j = 0; j < k; j++) out[o + j] += v * M[m + j];
  }
  return out;
}

export interface Svd {
  /** n × k, row-major: the left singular vectors, each turned so that its largest entry is positive */
  U: Float64Array;
  S: Float64Array;
  k: number;
}

/**
 * The k largest singular values and left singular vectors of a sparse n × n matrix: A times k + `oversample`
 * random directions, then `iterations` times A·Aᵀ, which turns them towards A's strongest directions; the small
 * problem left is solved exactly (Halko, Martinsson and Tropp 2011). Yields after every product.
 */
export function* randomizedSvd(A: Coo, k = 50, seed = 0, oversample = 10, iterations = 4): Generator<void, Svd> {
  const n = A.n;
  const L = k + oversample;
  const rand = new Rand(seed);
  const omega = new Float64Array(n * L);
  for (let i = 0; i < omega.length; i++) omega[i] = rand.gauss();
  let Q = orthonormalize(cooTimes(A, omega, L, false), n, L);
  yield;
  for (let it = 0; it < iterations; it++) {
    Q = orthonormalize(cooTimes(A, Q, L, true), n, L);
    yield;
    Q = orthonormalize(cooTimes(A, Q, L, false), n, L);
    yield;
  }
  const Z = cooTimes(A, Q, L, true); // Aᵀ·Q = (Qᵀ·A)ᵀ, n × L
  const G = new Float64Array(L * L); // Qᵀ·A·Aᵀ·Q
  for (let r = 0; r < n; r++)
    for (let i = 0; i < L; i++) {
      const z = Z[r * L + i];
      for (let j = i; j < L; j++) G[i * L + j] += z * Z[r * L + j];
    }
  for (let i = 0; i < L; i++) for (let j = 0; j < i; j++) G[i * L + j] = G[j * L + i];
  yield;
  const { values, vectors } = eigenSymmetric(G, L);
  const U = new Float64Array(n * k);
  for (let r = 0; r < n; r++)
    for (let i = 0; i < L; i++) {
      const q = Q[r * L + i];
      for (let j = 0; j < k; j++) U[r * k + j] += q * vectors[i * L + j];
    }
  return { U: fixSigns(U, n, k), S: Float64Array.from(values.subarray(0, k), (v) => Math.sqrt(Math.max(v, 0))), k };
}

/** The word vectors of counting: U·√S. */
export function svdVectors(svd: Svd, n: number): Float64Array {
  const E = new Float64Array(n * svd.k);
  for (let r = 0; r < n; r++) for (let j = 0; j < svd.k; j++) E[r * svd.k + j] = svd.U[r * svd.k + j] * Math.sqrt(svd.S[j]);
  return E;
}
