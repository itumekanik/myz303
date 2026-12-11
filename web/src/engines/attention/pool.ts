/**
 * The simplest attention (Theory 3): which branch is a sentence from? Its known words' vectors (chapter 6's
 * word2vec, fixed) are averaged and a linear layer gives a score per branch. "average": every word the same
 * weight. "attention": a learned query q asks every word, word i gets the weight softmax_i(q·x_i / √d). Pool and
 * train_pool() in Attention_Corpus.py: zero start (so the attention starts as the plain average), Adam, batches of
 * sentences in a new random order every epoch, float64.
 */
import { Rand, shuffled } from "../rand.ts";
import { adamFactors, adamUpdate } from "./model.ts";
import type { Sentence } from "./sentences.ts";

export type PoolMode = "average" | "attention";

export interface PoolOptions {
  epochs: number;
  lr: number;
  batch: number;
  seed: number;
}

/** POOL of Attention_Corpus.py. */
export const POOL: PoolOptions = { epochs: 30, lr: 0.01, batch: 64, seed: 0 };

export interface Pool {
  mode: PoolMode;
  d: number;
  classes: number;
  /** d: the query */
  q: Float64Array;
  /** d × classes, and classes */
  W: Float64Array;
  b: Float64Array;
}

/** The sentences the classifier can read: those with at least one word that has a vector. */
export const readable = (rows: readonly Sentence[], V: number): Sentence[] => rows.filter((r) => r.ids.some((id) => id < V));

/**
 * A sentence's weights (one per word; 0 for a word without a vector), the averaged vector c and the scores.
 * `vectors` are the V word vectors (V × d).
 */
export function poolForward(
  m: Pool,
  vectors: ArrayLike<number>,
  ids: ArrayLike<number>,
): { a: Float64Array; c: Float64Array; z: Float64Array } {
  const { d, classes } = m;
  const V = vectors.length / d;
  const L = ids.length;
  const a = new Float64Array(L);
  const c = new Float64Array(d);
  const z = new Float64Array(classes);
  poolRow(m, vectors, V, ids, a, c, z);
  return { a, c, z };
}

function poolRow(
  m: Pool,
  vectors: ArrayLike<number>,
  V: number,
  ids: ArrayLike<number>,
  a: Float64Array,
  c: Float64Array,
  z: Float64Array,
): void {
  const { d, classes, q } = m;
  const L = ids.length;
  const root = Math.sqrt(d);
  let max = -Infinity;
  for (let i = 0; i < L; i++) {
    const id = ids[i];
    if (id >= V) continue;
    let s = 0;
    if (m.mode === "attention") for (let j = 0; j < d; j++) s += vectors[id * d + j] * q[j];
    a[i] = m.mode === "attention" ? s / root : 0;
    if (a[i] > max) max = a[i];
  }
  let sum = 0;
  for (let i = 0; i < L; i++) sum += a[i] = ids[i] < V ? Math.exp(a[i] - max) : 0;
  c.fill(0);
  for (let i = 0; i < L; i++) {
    a[i] /= sum;
    const id = ids[i];
    if (id < V) for (let j = 0; j < d; j++) c[j] += a[i] * vectors[id * d + j];
  }
  for (let y = 0; y < classes; y++) {
    let s = m.b[y];
    for (let j = 0; j < d; j++) s += c[j] * m.W[j * classes + y];
    z[y] = s;
  }
}

/** One sentence of class `label`: adds the gradient of its cross-entropy to gq, gW and gb; returns the loss. */
function poolGrad(
  m: Pool,
  vectors: ArrayLike<number>,
  V: number,
  ids: ArrayLike<number>,
  label: number,
  t: { a: Float64Array; c: Float64Array; z: Float64Array; gc: Float64Array; ga: Float64Array },
  g: { q: Float64Array; W: Float64Array; b: Float64Array },
): number {
  const { d, classes } = m;
  const { a, c, z, gc, ga } = t;
  poolRow(m, vectors, V, ids, a, c, z);
  let max = -Infinity;
  for (let y = 0; y < classes; y++) if (z[y] > max) max = z[y];
  let sum = 0;
  for (let y = 0; y < classes; y++) sum += z[y] = Math.exp(z[y] - max);
  const loss = Math.log(sum) - Math.log(z[label]);
  for (let y = 0; y < classes; y++) z[y] = z[y] / sum - (y === label ? 1 : 0); // ∂loss/∂score
  for (let j = 0; j < d; j++) {
    let s = 0;
    for (let y = 0; y < classes; y++) {
      g.W[j * classes + y] += c[j] * z[y];
      s += m.W[j * classes + y] * z[y];
    }
    gc[j] = s;
  }
  for (let y = 0; y < classes; y++) g.b[y] += z[y];
  if (m.mode !== "attention") return loss;
  const root = Math.sqrt(d);
  let dot = 0;
  const L = ids.length;
  for (let i = 0; i < L; i++) {
    const id = ids[i];
    if (id >= V) continue;
    let s = 0;
    for (let j = 0; j < d; j++) s += gc[j] * vectors[id * d + j];
    ga[i] = s;
    dot += a[i] * s;
  }
  for (let i = 0; i < L; i++) {
    const id = ids[i];
    if (id >= V) continue;
    const gs = (a[i] * (ga[i] - dot)) / root;
    for (let j = 0; j < d; j++) g.q[j] += gs * vectors[id * d + j];
  }
  return loss;
}

/**
 * Trains the classifier: a generator that yields the share done after every batch and returns the model.
 * `labels[r]` is the class of `rows[r]`.
 */
export function* trainPoolSteps(
  rows: readonly Sentence[],
  labels: ArrayLike<number>,
  vectors: ArrayLike<number>,
  d: number,
  classes: number,
  mode: PoolMode,
  o: PoolOptions = POOL,
): Generator<number, Pool> {
  const V = vectors.length / d;
  const m: Pool = { mode, d, classes, q: new Float64Array(d), W: new Float64Array(d * classes), b: new Float64Array(classes) };
  const g = { q: new Float64Array(d), W: new Float64Array(d * classes), b: new Float64Array(classes) };
  const ms = { q: new Float64Array(d), W: new Float64Array(d * classes), b: new Float64Array(classes) };
  const vs = { q: new Float64Array(d), W: new Float64Array(d * classes), b: new Float64Array(classes) };
  const longest = rows.reduce((n, r) => Math.max(n, r.ids.length), 0);
  const t = {
    a: new Float64Array(longest),
    c: new Float64Array(d),
    z: new Float64Array(classes),
    gc: new Float64Array(d),
    ga: new Float64Array(longest),
  };
  const rand = new Rand(o.seed);
  const total = o.epochs * rows.length;
  let step = 0;
  for (let e = 0; e < o.epochs; e++) {
    const order = shuffled(rows.length, rand);
    for (let a = 0; a < order.length; a += o.batch) {
      const part = order.subarray(a, a + o.batch);
      g.q.fill(0);
      g.W.fill(0);
      g.b.fill(0);
      for (const r of part) poolGrad(m, vectors, V, rows[r].ids, labels[r], t, g);
      step++;
      const { stepSize, root2 } = adamFactors(o.lr, step);
      const names: ("q" | "W" | "b")[] = mode === "attention" ? ["q", "W", "b"] : ["W", "b"];
      for (const name of names) adamUpdate(m[name], g[name], ms[name], vs[name], 1 / part.length, stepSize, root2);
      yield (e * rows.length + a + part.length) / total;
    }
  }
  return m;
}

/** The share of sentences whose highest score is their own class. */
export function poolAccuracy(m: Pool, rows: readonly Sentence[], labels: ArrayLike<number>, vectors: ArrayLike<number>): number {
  let right = 0;
  rows.forEach((r, k) => {
    const { z } = poolForward(m, vectors, r.ids);
    let best = 0;
    for (let y = 1; y < z.length; y++) if (z[y] > z[best]) best = y;
    if (best === labels[k]) right++;
  });
  return right / rows.length;
}
