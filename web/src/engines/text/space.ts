/**
 * Reading an embedding space: cosines, nearest neighbours, analogies (b − a + c), the orthogonal transformation that
 * lays one space on another (Procrustes), a two-dimensional map (principal components) and the branch of every word. The same
 * as section 7 of Embeddings_Corpus.py.
 */
import { finish } from "../run.ts";
import { Rand, shuffled } from "../rand.ts";
import { eigenSymmetric, svdSmall, times, transposeTimes } from "./linalg.ts";
import { topK } from "./tfidf.ts";
import { branchesOf, type Doc } from "./text.ts";

/** A set of word vectors: n × dim, row-major. */
export interface Space {
  words: string[];
  index: Map<string, number>;
  dim: number;
  vectors: Float64Array | Float32Array;
}

/** Every vector scaled to length 1: the dot product of two of them is then the cosine of their angle. */
export function unitRows(E: ArrayLike<number>, n: number, d: number): Float64Array {
  const U = Float64Array.from(E);
  for (let r = 0; r < n; r++) {
    let s = 0;
    for (let j = 0; j < d; j++) s += U[r * d + j] ** 2;
    const norm = Math.max(Math.sqrt(s), 1e-12);
    for (let j = 0; j < d; j++) U[r * d + j] /= norm;
  }
  return U;
}

/** A unit-length mean of the available unit word vectors. A zero result has no usable direction. */
export function meanWordVector(
  m: Pick<Space, "dim" | "index"> & { unit: Float64Array },
  words: readonly string[],
  weightOf: (word: string) => number = () => 1,
): Float64Array {
  const vector = new Float64Array(m.dim);
  for (const word of words) {
    const index = m.index.get(word);
    if (index === undefined) continue;
    const weight = weightOf(word);
    for (let j = 0; j < m.dim; j++) vector[j] += weight * m.unit[index * m.dim + j];
  }
  const length = Math.hypot(...vector);
  if (length > 0) for (let j = 0; j < m.dim; j++) vector[j] /= length;
  return vector;
}

/** U (unit rows) times q: the cosine of every word with q (if q has length 1). */
export function cosines(U: Float64Array, d: number, q: ArrayLike<number>): Float64Array {
  const n = U.length / d;
  const out = new Float64Array(n);
  for (let r = 0; r < n; r++) {
    let s = 0;
    for (let j = 0; j < d; j++) s += U[r * d + j] * q[j];
    out[r] = s;
  }
  return out;
}

export interface Hit {
  word: string;
  index: number;
  cos: number;
}

/** The k nearest words to word i (by cosine), the word itself left out. */
export function neighbours(U: Float64Array, d: number, words: readonly string[], i: number, k = 10): Hit[] {
  const s = cosines(U, d, U.subarray(i * d, (i + 1) * d));
  return topK(s, k, (j) => j === i).map((j) => ({ word: words[j], index: j, cos: s[j] }));
}

/**
 * a is to b as c is to ?: the words nearest to b − a + c (3CosAdd), a, b and c left out; `kept`: the nearest word
 * if they are not left out, often one of them. `rank`: where `expected` stands (1 = first), if given.
 */
export function analogy(
  U: Float64Array,
  d: number,
  words: readonly string[],
  [a, b, c]: [number, number, number],
  k = 5,
  expected?: number,
): { top: Hit[]; kept: Hit; rank?: number } {
  const q = new Float64Array(d);
  for (let j = 0; j < d; j++) q[j] = U[b * d + j] - U[a * d + j] + U[c * d + j];
  let norm = 0;
  for (const v of q) norm += v * v;
  norm = Math.sqrt(norm);
  for (let j = 0; j < d; j++) q[j] /= norm;
  const s = cosines(U, d, q);
  const [best] = topK(s, 1);
  const skip = (j: number) => j === a || j === b || j === c;
  const top = topK(s, k, skip).map((j) => ({ word: words[j], index: j, cos: s[j] }));
  let rank: number | undefined;
  if (expected !== undefined) {
    rank = 1;
    for (let j = 0; j < s.length; j++) if (!skip(j) && s[j] > s[expected]) rank++;
  }
  return { top, kept: { word: words[best], index: best, cos: s[best] }, rank };
}

/**
 * The orthogonal R (d × d) that lays the rows of B on those of A, both n × d: B·R as close to A as possible. From
 * the SVD BᵀA = U·S·Vᵀ: R = U·Vᵀ, a rotation or a rotation with a reflection (det R = −1).
 */
export function procrustes(A: ArrayLike<number>, B: ArrayLike<number>, n: number, d: number): Float64Array {
  const M = transposeTimes(B, A, n, d, d);
  const { U, V } = svdSmall(M, d, d);
  const R = new Float64Array(d * d);
  for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) for (let k = 0; k < d; k++) R[i * d + j] += U[i * d + k] * V[j * d + k];
  return R;
}

/** The rows `rows` of a space, as unit vectors (n × d). */
export function pick(U: ArrayLike<number>, d: number, rows: ArrayLike<number>): Float64Array {
  const out = new Float64Array(rows.length * d);
  for (let r = 0; r < rows.length; r++) for (let j = 0; j < d; j++) out[r * d + j] = U[rows[r] * d + j];
  return out;
}

/** Mean cosine of a word's two vectors (same row in A and B, unit vectors). */
export function meanCosine(A: ArrayLike<number>, B: ArrayLike<number>, n: number, d: number): number {
  let s = 0;
  for (let r = 0; r < n; r++) for (let j = 0; j < d; j++) s += A[r * d + j] * B[r * d + j];
  return s / n;
}

/**
 * How alike two spaces are on the same words (unit rows A and B, n × d): the mean cosine of a word's two vectors
 * before and after the rotation, which is fitted on a random half of the words and measured on the other half.
 */
export function compareSpaces(
  A: Float64Array,
  B: Float64Array,
  n: number,
  d: number,
  seed = 0,
): { before: number; after: number; R: Float64Array } {
  const order = shuffled(n, new Rand(seed));
  const half = Math.floor(n / 2);
  const fit = order.subarray(0, half);
  const test = order.subarray(half);
  const At = pick(A, d, test);
  const Bt = pick(B, d, test);
  const R = procrustes(pick(A, d, fit), pick(B, d, fit), half, d);
  return { before: meanCosine(At, Bt, test.length, d), after: meanCosine(At, times(Bt, R, test.length, d, d), test.length, d), R };
}

/** The share of the k nearest neighbours that two spaces (unit rows, the same n words) have in common. */
export function neighbourOverlap(A: Float64Array, B: Float64Array, n: number, d: number, k = 10): number {
  return finish(neighbourOverlapSteps(A, B, n, d, k));
}

/**
 * neighbourOverlap() in steps: it yields every few words, so that runSliced() keeps the page drawing (thousands of
 * words take a few seconds).
 */
export function* neighbourOverlapSteps(A: Float64Array, B: Float64Array, n: number, d: number, k = 10): Generator<void, number> {
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = new Set(topK(cosines(A, d, A.subarray(i * d, (i + 1) * d)), k, (j) => j === i));
    let same = 0;
    for (const j of topK(cosines(B, d, B.subarray(i * d, (i + 1) * d)), k, (j) => j === i)) if (a.has(j)) same++;
    total += same / k;
    if (i % 16 === 15) yield;
  }
  return total / n;
}

/**
 * The two directions along which the points (n × d) spread the most, and the points on them (n × 2). Each axis
 * is turned so that its point farthest from the middle lies on the positive side.
 */
export function pca2(
  X: ArrayLike<number>,
  n: number,
  d: number,
): { points: Float64Array; axes: Float64Array; variance: [number, number, number] } {
  const mean = new Float64Array(d);
  for (let r = 0; r < n; r++) for (let j = 0; j < d; j++) mean[j] += X[r * d + j] / n;
  const Xc = Float64Array.from({ length: n * d }, (_, i) => X[i] - mean[i % d]);
  const cov = transposeTimes(Xc, Xc, n, d, d);
  const { values, vectors } = eigenSymmetric(cov, d);
  const axes = new Float64Array(d * 2);
  for (let j = 0; j < d; j++) for (let a = 0; a < 2; a++) axes[j * 2 + a] = vectors[j * d + a];
  const points = times(Xc, axes, n, d, 2);
  for (let a = 0; a < 2; a++) {
    let far = 0;
    for (let r = 1; r < n; r++) if (Math.abs(points[r * 2 + a]) > Math.abs(points[far * 2 + a])) far = r;
    if (points[far * 2 + a] < 0) {
      for (let r = 0; r < n; r++) points[r * 2 + a] = -points[r * 2 + a];
      for (let j = 0; j < d; j++) axes[j * 2 + a] = -axes[j * 2 + a];
    }
  }
  let all = 0;
  for (const v of values) all += Math.max(v, 0);
  return { points, axes, variance: [values[0] / all, values[1] / all, all] };
}

/**
 * The branch of every word: the one that holds at least `share` of its relative frequency (its count in a branch
 * divided by the branch's length), or −1 (shared). Also the counts, words × branches.
 */
export function wordBranches(
  docs: readonly Doc[],
  words: readonly string[],
  share = 0.75,
): { label: Int32Array; names: string[]; count: Int32Array } {
  const names = branchesOf(docs);
  const index = new Map(words.map((w, i) => [w, i]));
  const B = names.length;
  const count = new Int32Array(words.length * B);
  const size = new Float64Array(B);
  for (const d of docs) {
    const j = names.indexOf(d.branch);
    size[j] += d.words.length;
    for (const w of d.words) {
      const i = index.get(w);
      if (i !== undefined) count[i * B + j]++;
    }
  }
  const label = new Int32Array(words.length).fill(-1);
  for (let i = 0; i < words.length; i++) {
    let sum = 0;
    let best = 0;
    for (let j = 0; j < B; j++) {
      const rel = count[i * B + j] / size[j];
      sum += rel;
      if (rel > count[i * B + best] / size[best]) best = j;
    }
    if (sum > 0 && count[i * B + best] / size[best] / sum >= share) label[i] = best;
  }
  return { label, names, count };
}

/** Vectors in 8 bits: every row divided by its largest magnitude and rounded to −127 … 127; the scale kept. */
export function quantize(E: ArrayLike<number>, n: number, d: number): { q: Int8Array; scale: Float32Array } {
  const q = new Int8Array(n * d);
  const scale = new Float32Array(n);
  for (let r = 0; r < n; r++) {
    let m = 0;
    for (let j = 0; j < d; j++) m = Math.max(m, Math.abs(E[r * d + j]));
    scale[r] = m / 127;
    for (let j = 0; j < d; j++) q[r * d + j] = m > 0 ? Math.round((E[r * d + j] / m) * 127) : 0;
  }
  return { q, scale };
}

export function dequantize(q: Int8Array, scale: ArrayLike<number>, d: number): Float32Array {
  const E = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) E[i] = q[i] * scale[Math.floor(i / d)];
  return E;
}
