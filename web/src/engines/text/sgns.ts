/**
 * word2vec: skip-gram with negative sampling (Mikolov et al. 2013), as train_sgns() in Embeddings_Corpus.py trains
 * it with PyTorch. The same random numbers (dropped words, windows, the order of the pairs, noise words), the
 * same batches and steps; the gradients are written out by hand instead of by autograd:
 *
 *   loss of a pair = −log σ(u_o·v) − Σ_k log σ(−u_k·v)
 *   ∂/∂v = (σ(u_o·v) − 1)·u_o + Σ_k σ(u_k·v)·u_k,   ∂/∂u_o = (σ(u_o·v) − 1)·v,   ∂/∂u_k = σ(u_k·v)·v
 *
 * summed over a batch and taken with the weights before the batch, as PyTorch does. Plain loops over
 * Float64Arrays; an epoch is a generator that yields every few batches, so the page keeps drawing.
 */
import { Rand, shuffled } from "../rand.ts";
import { power } from "./count.ts";

export interface SgnsOptions {
  dim: number;
  window: number;
  negative: number;
  epochs: number;
  lr: number;
  batch: number;
  /** word2vec's t */
  subsample: number;
  seed: number;
}

/** The settings of Embeddings_Corpus.py. */
export const SGNS_DEFAULTS: SgnsOptions = { dim: 50, window: 5, negative: 5, epochs: 30, lr: 0.025, batch: 512, subsample: 1e-3, seed: 0 };

export const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
/** log σ(x), without overflow */
export const logSigmoid = (x: number): number => (x >= 0 ? -Math.log1p(Math.exp(-x)) : x - Math.log1p(Math.exp(x)));

/** A word with frequency f stays with probability √(t/f) + t/f (at most 1). */
export function keepProbability(counts: Int32Array, t: number): Float64Array {
  let total = 0;
  for (const c of counts) total += c;
  return Float64Array.from(counts, (c) => {
    const f = c / total;
    return Math.min(1, Math.sqrt(t / f) + t / f);
  });
}

/** Noise words are drawn in proportion to count^0.75: the cumulative distribution. */
export function noiseCdf(counts: Int32Array, alpha = 0.75): Float64Array {
  const s = new Float64Array(counts.length);
  let acc = 0;
  counts.forEach((c, i) => (s[i] = acc += power(c, alpha)));
  for (let i = 0; i < s.length; i++) s[i] /= acc;
  return s;
}

/** The first word whose cumulative probability reaches u (numpy's searchsorted). */
export function drawFrom(cdf: Float64Array, u: number): number {
  let lo = 0;
  let hi = cdf.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cdf[mid] < u) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * One epoch's (word, context) pairs: frequent words are dropped at random, every word that stays draws its window
 * (1 … window words on each side), then the pairs are shuffled. epoch_pairs() in Embeddings_Corpus.py.
 */
export function epochPairs(
  streams: readonly Int32Array[],
  keep: Float64Array,
  window: number,
  rand: Rand,
): { centers: Int32Array; contexts: Int32Array } {
  const cs: number[] = [];
  const os: number[] = [];
  for (const stream of streams) {
    const x: number[] = [];
    for (const w of stream) if (rand.uniform() < keep[w]) x.push(w);
    const b = x.map(() => 1 + Math.floor(rand.uniform() * window));
    for (let k = 1; k <= Math.min(window, x.length - 1); k++) {
      for (let i = 0; i + k < x.length; i++)
        if (b[i] >= k) {
          cs.push(x[i]);
          os.push(x[i + k]);
        }
      for (let i = 0; i + k < x.length; i++)
        if (b[i + k] >= k) {
          cs.push(x[i + k]);
          os.push(x[i]);
        }
    }
  }
  const order = shuffled(cs.length, rand);
  return { centers: Int32Array.from(order, (i) => cs[i]), contexts: Int32Array.from(order, (i) => os[i]) };
}

/**
 * Adds the gradient of one pair's loss (word `center`, its real context `context`, the noise words) to gW and gC,
 * computed with the weights W and C as they are, and returns the loss.
 */
export function pairGradient(
  W: Float64Array,
  C: Float64Array,
  d: number,
  center: number,
  context: number,
  noise: ArrayLike<number>,
  gW: Float64Array,
  gC: Float64Array,
): number {
  const c = center * d;
  const o = context * d;
  let dot = 0;
  for (let j = 0; j < d; j++) dot += W[c + j] * C[o + j];
  let loss = -logSigmoid(dot);
  let g = sigmoid(dot) - 1;
  for (let j = 0; j < d; j++) {
    gW[c + j] += g * C[o + j];
    gC[o + j] += g * W[c + j];
  }
  for (let k = 0; k < noise.length; k++) {
    const n = noise[k] * d;
    dot = 0;
    for (let j = 0; j < d; j++) dot += W[c + j] * C[n + j];
    loss -= logSigmoid(-dot);
    g = sigmoid(dot);
    for (let j = 0; j < d; j++) {
      gW[c + j] += g * C[n + j];
      gC[n + j] += g * W[c + j];
    }
  }
  return loss;
}

/** A non-mutating single-pair SGD demonstration. Repeated samples contribute
 * repeatedly to the loss but share one parameter row, just as in the full table. */
export function previewPairStep(
  words: ArrayLike<number>,
  contexts: ArrayLike<number>,
  d: number,
  center: number,
  positive: number,
  noise: readonly number[],
  lr: number,
) {
  const ids = Array.from(new Set([positive, ...noise]));
  const negative = noise.map((id) => ids.indexOf(id));
  const W = Float64Array.from({ length: d }, (_, j) => words[center * d + j]);
  const C = Float64Array.from({ length: ids.length * d }, (_, j) => contexts[ids[Math.floor(j / d)] * d + (j % d)]);
  const gW = new Float64Array(W.length);
  const gC = new Float64Array(C.length);
  const before = pairGradient(W, C, d, 0, 0, negative, gW, gC);
  for (let j = 0; j < W.length; j++) W[j] -= lr * gW[j];
  for (let j = 0; j < C.length; j++) C[j] -= lr * gC[j];
  const after = pairGradient(W, C, d, 0, 0, negative, new Float64Array(W.length), new Float64Array(C.length));
  return { before, after, rows: 1 + ids.length, wordGrad: Math.hypot(...gW), contextGrad: Math.hypot(...gC.subarray(0, d)) };
}

/** Notes that row r has a gradient in this batch. */
function mark(touched: Uint8Array, rows: number[], r: number): void {
  if (!touched[r]) {
    touched[r] = 1;
    rows.push(r);
  }
}

/** A skip-gram model and its training, one epoch at a time. */
export class SkipGram {
  readonly V: number;
  readonly o: SgnsOptions;
  /** v: the word vectors, V × dim (the embeddings we keep) */
  readonly W: Float64Array;
  /** u: the context vectors, V × dim */
  readonly C: Float64Array;
  readonly history: number[] = [];
  epoch = 0;
  /** pairs seen so far, and in all (the step falls linearly over them) */
  private done = 0;
  private total = 0;
  private readonly rand: Rand;
  private readonly keep: Float64Array;
  private readonly cdf: Float64Array;
  private readonly streams: readonly Int32Array[];

  constructor(streams: readonly Int32Array[], counts: Int32Array, options: Partial<SgnsOptions> = {}) {
    this.o = { ...SGNS_DEFAULTS, ...options };
    const { dim } = this.o;
    this.V = counts.length;
    this.streams = streams;
    this.rand = new Rand(this.o.seed);
    this.W = new Float64Array(this.V * dim);
    for (let i = 0; i < this.W.length; i++) this.W[i] = (this.rand.uniform() - 0.5) / dim;
    this.C = new Float64Array(this.V * dim);
    this.keep = keepProbability(counts, this.o.subsample);
    this.cdf = noiseCdf(counts);
  }

  /** The step size of the next batch: lr, falling linearly to lr/10,000 at the end of the last epoch. */
  get lr(): number {
    return this.o.lr * Math.max(1e-4, 1 - this.done / this.total);
  }

  /** One epoch; yields after every `slice` batches with the share of the epoch done; returns the mean loss per pair. */
  *epochSteps(slice = 20): Generator<number, number> {
    const { dim: d, negative: K, batch } = this.o;
    const { centers, contexts } = epochPairs(this.streams, this.keep, this.o.window, this.rand);
    const P = centers.length;
    if (!this.total) this.total = P * this.o.epochs;
    const gW = new Float64Array(this.W.length);
    const gC = new Float64Array(this.C.length);
    const touchedW = new Uint8Array(this.V);
    const touchedC = new Uint8Array(this.V);
    const rowsW: number[] = [];
    const rowsC: number[] = [];
    const noise = new Int32Array(K);
    const { W, C } = this;
    let loss = 0;
    let batches = 0;
    for (let s = 0; s < P; s += batch) {
      const e = Math.min(P, s + batch);
      const lr = this.lr;
      this.done += e - s;
      for (let p = s; p < e; p++) {
        for (let k = 0; k < K; k++) noise[k] = drawFrom(this.cdf, this.rand.uniform());
        loss += pairGradient(W, C, d, centers[p], contexts[p], noise, gW, gC);
        mark(touchedW, rowsW, centers[p]);
        mark(touchedC, rowsC, contexts[p]);
        for (let k = 0; k < K; k++) mark(touchedC, rowsC, noise[k]);
      }
      for (const r of rowsW) {
        for (let j = 0; j < d; j++) {
          W[r * d + j] -= lr * gW[r * d + j];
          gW[r * d + j] = 0;
        }
        touchedW[r] = 0;
      }
      for (const r of rowsC) {
        for (let j = 0; j < d; j++) {
          C[r * d + j] -= lr * gC[r * d + j];
          gC[r * d + j] = 0;
        }
        touchedC[r] = 0;
      }
      rowsW.length = 0;
      rowsC.length = 0;
      if (++batches % slice === 0) yield e / P;
    }
    this.epoch++;
    this.history.push(loss / P);
    return loss / P;
  }
}
