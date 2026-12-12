/**
 * Counting: the words that get a vector, how often two words occur near each other, positive pointwise mutual
 * information (PPMI), and its largest singular directions (randomized SVD): vocabulary(), cooccurrence(), ppmi()
 * and randomized_svd() in Embeddings_Corpus.py, with the same random directions.
 */
import { Rand } from "../rand.ts";
import { finish } from "../run.ts";
import { eigenSymmetric, fixSigns, orthonormalizeSteps } from "./linalg.ts";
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

/** Distinct unordered pairs in a symmetric co-occurrence matrix, including the diagonal. */
export function pairCounts(co: Coo): { diagonal: number; pairs: number } {
  let diagonal = 0;
  for (let k = 0; k < co.rows.length; k++) if (co.rows[k] === co.cols[k]) diagonal++;
  return { diagonal, pairs: (co.vals.length + diagonal) / 2 };
}

/** How often word j occurs within `window` words of word i, in the same document. */
export const cooccurrence = (streams: readonly Int32Array[], V: number, window = 5): Coo => finish(cooccurrenceSteps(streams, V, window));

/**
 * cooccurrence() in steps, yielding the share done (0–1). Every word gathers its partners in a list of its own,
 * and each list is sorted alone: no step takes long, even for the 3.9 million pairs of 15 branches with a window
 * of 10, and the result is the same as sorting all pairs at once.
 */
export function* cooccurrenceSteps(streams: readonly Int32Array[], V: number, window = 5): Generator<number, Coo> {
  const pairsIn = (x: Int32Array) => {
    let n = 0;
    for (let k = 1; k <= Math.min(window, x.length - 1); k++) n += 2 * (x.length - k);
    return n;
  };
  const pairs = streams.reduce((n, x) => n + pairsIn(x), 0);
  const work = 4 * pairs; // four passes: count every word's partners, put them in place, sort every list, count
  const STEP = 1 << 17; // pairs between two yields
  let done = 0;
  let since = 0;
  // word r's partners will lie at start[r] … start[r + 1] − 1
  const start = new Int32Array(V + 1);
  for (const x of streams) {
    countPartners(x, window, start);
    since += pairsIn(x);
    if (since > STEP) {
      done += since;
      since = 0;
      yield done / work;
    }
  }
  for (let r = 0; r < V; r++) start[r + 1] += start[r];
  const next = start.slice(0, V);
  const partners = new Int32Array(pairs);
  for (const x of streams) {
    placePartners(x, window, next, partners);
    since += pairsIn(x);
    if (since > STEP) {
      done += since;
      since = 0;
      yield done / work;
    }
  }
  let unique = 0;
  for (let r = 0; r < V; r++) {
    const row = partners.subarray(start[r], start[r + 1]).sort();
    unique += distinct(row);
    since += row.length;
    if (since > STEP) {
      done += since;
      since = 0;
      yield done / work;
    }
  }
  const rows = new Int32Array(unique);
  const cols = new Int32Array(unique);
  const vals = new Float64Array(unique);
  let u = -1;
  for (let r = 0; r < V; r++) {
    u = collect(partners, start[r], start[r + 1], r, u, { n: V, rows, cols, vals });
    since += start[r + 1] - start[r];
    if (since > STEP) {
      done += since;
      since = 0;
      yield done / work;
    }
  }
  return { n: V, rows, cols, vals };
}

// The passes of cooccurrenceSteps() over one document or one word, as plain functions: the browser compiles them
// once and keeps them, while a loop inside a generator may run slowly again after a pause.

/** Counts every word's partners in one document: start[r + 1] += how many pairs have r first. */
function countPartners(x: Int32Array, window: number, start: Int32Array): void {
  for (let k = 1; k <= Math.min(window, x.length - 1); k++)
    for (let i = 0; i + k < x.length; i++) {
      start[x[i] + 1]++;
      start[x[i + k] + 1]++;
    }
}

/** Writes one document's pairs into the partner lists: word r's next free place is next[r]. */
function placePartners(x: Int32Array, window: number, next: Int32Array, partners: Int32Array): void {
  for (let k = 1; k <= Math.min(window, x.length - 1); k++)
    for (let i = 0; i + k < x.length; i++) {
      partners[next[x[i]]++] = x[i + k];
      partners[next[x[i + k]]++] = x[i];
    }
}

/** How many different numbers a sorted list holds. */
function distinct(row: Int32Array): number {
  let n = 0;
  for (let i = 0; i < row.length; i++) if (i === 0 || row[i] !== row[i - 1]) n++;
  return n;
}

/** Counts word r's sorted partner list partners[a … b − 1] into the entries after u; returns the last entry. */
function collect(partners: Int32Array, a: number, b: number, r: number, u: number, out: Coo): number {
  for (let i = a; i < b; i++) {
    if (i === a || partners[i] !== partners[i - 1]) {
      u++;
      out.rows[u] = r;
      out.cols[u] = partners[i];
    }
    out.vals[u]++;
  }
  return u;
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
  // plain loops: Float64Array.from with a function is several times slower on two million entries
  const pc = new Float64Array(V);
  for (let j = 0; j < V; j++) pc[j] = power(col[j], alpha);
  let s = 0;
  for (const v of pc) s += v;
  for (let j = 0; j < V; j++) pc[j] /= s;
  const out = new Float64Array(co.vals.length);
  for (let p = 0; p < out.length; p++) out[p] = Math.max(0, Math.log(co.vals[p] / total / ((row[co.rows[p]] / total) * pc[co.cols[p]])));
  return out;
}

/** The entries with a value above 0, as a sparse matrix of the same size. */
export function positive(co: Coo, vals: Float64Array): Coo {
  let m = 0;
  for (let p = 0; p < vals.length; p++) if (vals[p] > 0) m++;
  const out: Coo = { n: co.n, rows: new Int32Array(m), cols: new Int32Array(m), vals: new Float64Array(m) };
  let q = 0;
  for (let p = 0; p < vals.length; p++)
    if (vals[p] > 0) {
      out.rows[q] = co.rows[p];
      out.cols[q] = co.cols[p];
      out.vals[q++] = vals[p];
    }
  return out;
}

/** Adds entries p0 … p1 − 1 of A times M to out (n × k, row-major): a plain function, so the browser keeps it compiled. */
function addTimes(A: Coo, M: Float64Array, k: number, out: Float64Array, p0: number, p1: number): void {
  for (let p = p0; p < p1; p++) {
    const v = A.vals[p];
    const o = A.rows[p] * k;
    const m = A.cols[p] * k;
    for (let j = 0; j < k; j++) out[o + j] += v * M[m + j];
  }
}

/** A·M for the sparse A and a dense M (n × k, row-major); yields every 65,536 entries of A. */
function* cooTimes(A: Coo, M: Float64Array, k: number): Generator<void, Float64Array> {
  const out = new Float64Array(A.n * k);
  for (let p0 = 0; p0 < A.vals.length; p0 += 1 << 16) {
    addTimes(A, M, k, out, p0, Math.min(p0 + (1 << 16), A.vals.length));
    yield;
  }
  return out;
}

/**
 * Aᵀ, sorted by row and then column like A. Aᵀ·M then fills its rows one after the other, several times faster
 * than with A's entries, which would scatter over the rows; every row adds its terms in the same order.
 */
export function transpose(A: Coo): Coo {
  const m = A.vals.length;
  const start = new Int32Array(A.n + 1);
  for (let p = 0; p < m; p++) start[A.cols[p] + 1]++;
  for (let c = 0; c < A.n; c++) start[c + 1] += start[c];
  const out: Coo = { n: A.n, rows: new Int32Array(m), cols: new Int32Array(m), vals: new Float64Array(m) };
  for (let p = 0; p < m; p++) {
    const q = start[A.cols[p]]++; // A goes row by row, so every column's entries arrive in the order of their rows
    out.rows[q] = A.cols[p];
    out.cols[q] = A.rows[p];
    out.vals[q] = A.vals[p];
  }
  return out;
}

/** Runs a computation, yielding `value` whenever it yields. */
function* relay<T>(gen: Generator<void, T>, value: number): Generator<number, T> {
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
    yield value;
  }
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
 * problem left is solved exactly (Halko, Martinsson and Tropp 2011). It works in short steps and yields the
 * number of the product with A or Aᵀ it is at, 1 to 2·iterations + 2.
 */
export function* randomizedSvd(A: Coo, k = 50, seed = 0, oversample = 10, iterations = 4): Generator<number, Svd> {
  const n = A.n;
  const L = k + oversample;
  const rand = new Rand(seed);
  const omega = new Float64Array(n * L);
  for (let i = 0; i < omega.length; i++) omega[i] = rand.gauss();
  yield 1;
  const At = transpose(A);
  yield 1;
  let product = 0;
  /** One product, A·M or Aᵀ·M, with its columns then made orthonormal. */
  const turn = function* (B: Coo, M: Float64Array): Generator<number, Float64Array> {
    const Y = yield* relay(cooTimes(B, M, L), ++product);
    return yield* relay(orthonormalizeSteps(Y, n, L), product);
  };
  let Q = yield* turn(A, omega);
  for (let it = 0; it < iterations; it++) {
    Q = yield* turn(At, Q);
    Q = yield* turn(A, Q);
  }
  const Z = yield* relay(cooTimes(At, Q, L), ++product); // Aᵀ·Q = (Qᵀ·A)ᵀ, n × L
  const G = new Float64Array(L * L); // Qᵀ·A·Aᵀ·Q
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < L; i++) {
      const z = Z[r * L + i];
      for (let j = i; j < L; j++) G[i * L + j] += z * Z[r * L + j];
    }
    if ((r & 1023) === 1023) yield product;
  }
  for (let i = 0; i < L; i++) for (let j = 0; j < i; j++) G[i * L + j] = G[j * L + i];
  const { values, vectors } = eigenSymmetric(G, L);
  yield product;
  const U = new Float64Array(n * k);
  for (let r = 0; r < n; r++) {
    for (let i = 0; i < L; i++) {
      const q = Q[r * L + i];
      for (let j = 0; j < k; j++) U[r * k + j] += q * vectors[i * L + j];
    }
    if ((r & 1023) === 1023) yield product;
  }
  return { U: fixSigns(U, n, k), S: Float64Array.from(values.subarray(0, k), (v) => Math.sqrt(Math.max(v, 0))), k };
}

/** The word vectors of counting: U·√S. */
export function svdVectors(svd: Svd, n: number): Float64Array {
  const E = new Float64Array(n * svd.k);
  for (let r = 0; r < n; r++) for (let j = 0; j < svd.k; j++) E[r * svd.k + j] = svd.U[r * svd.k + j] * Math.sqrt(svd.S[j]);
  return E;
}
