/**
 * One layer of self-attention that fills blanks: FillBlank in Attention_Corpus.py, with its training written out
 * by hand instead of by autograd. The same random numbers (the first weights, the order of the sentences, the
 * blanks), the same batches and the same Adam steps as PyTorch, in float64.
 *
 *   x_i = e(word_i) + p_i                              word vector plus the code of its position
 *   q_i = x_i·W_Q,  k_j = x_j·W_K,  v_j = x_j·W_V      every head uses its own d/heads columns
 *   a_ij = softmax_j(q_i·k_j / √(d/heads))            where word i looks
 *   c_i = Σ_j a_ij v_j  (the heads side by side),  h_i = x_i + c_i·W_O
 *   score of word u for a blank at i = h_i·e(u) + b_u  (the same vectors e as at the input)
 *
 * The loss is the mean cross-entropy of the blanks of a batch. Only the rows of the blanks reach the loss, so the
 * training computes queries, weights and outputs for those rows only (keys and values for every word). Plain loops
 * over Float64Arrays, in plain functions (V8 keeps them fast; see chapter 6's lesson on generators); an epoch is a
 * generator that yields after every batch, so the page keeps drawing.
 */
import { Rand, shuffled } from "../rand.ts";
import { chooseBlanks, type Sentence } from "./sentences.ts";

export interface Settings {
  dim: number;
  heads: number;
  /** "attention": learned weights; "uniform": every other word of the sentence the same weight */
  mix: "attention" | "uniform";
  /** "sin": the Transformer's sine waves added to the words; "none": no order */
  positions: "sin" | "none";
  residual: boolean;
  init: "word2vec" | "train-word2vec" | "random";
  /** the word vectors stay as they are; only the attention (and [UNK], [MASK], the biases) learns */
  freeze: boolean;
  maxLen: number;
  minWords: number;
  /** the share of a sentence's known words hidden at a time */
  blanks: number;
  epochs: number;
  /** Adam's step for the attention, and the smaller one for the word vectors and their biases (fine-tuned) */
  lr: number;
  lrWords: number;
  batch: number;
  seed: number;
}

/** SETTINGS of Attention_Corpus.py. */
export const SETTINGS: Settings = {
  dim: 50,
  heads: 2,
  mix: "attention",
  positions: "sin",
  residual: true,
  init: "word2vec",
  freeze: false,
  maxLen: 32,
  minWords: 4,
  blanks: 0.15,
  epochs: 24,
  lr: 3e-3,
  lrWords: 1e-3,
  batch: 64,
  seed: 0,
};

/** The blanks of the validation and test sentences: the same for every model. */
export const EVAL_SEED = 1;

/** The position codes: sin(p / 10000^(2i/d)) as number 2i and cos(…) as number 2i + 1. */
export function sinusoids(length: number, d: number): Float64Array {
  const P = new Float64Array(length * d);
  for (let p = 0; p < length; p++)
    for (let i = 0; 2 * i < d; i++) {
      const angle = p / 10000 ** ((2 * i) / d);
      P[p * d + 2 * i] = Math.sin(angle);
      if (2 * i + 1 < d) P[p * d + 2 * i + 1] = Math.cos(angle);
    }
  return P;
}

export interface Weights {
  /** the words a blank can be; [UNK] is number V and [MASK] number V + 1 */
  V: number;
  d: number;
  heads: number;
  s: Settings;
  /** V × d, also the output layer */
  words: Float64Array;
  /** 2 × d: [UNK] and [MASK] */
  special: Float64Array;
  /** d × d each, used as x·W */
  Wq: Float64Array;
  Wk: Float64Array;
  Wv: Float64Array;
  Wo: Float64Array;
  /** V */
  bias: Float64Array;
  /** maxLen × d, zeros without positions */
  P: Float64Array;
}

const gaussian = (n: number, rand: Rand, scale: number): Float64Array => {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = rand.gauss() * scale;
  return out;
};

/** The first weights, drawn in the order of FillBlank.__init__(): words (if random), [UNK] and [MASK], W_Q, W_K, W_V, W_O. */
export function initWeights(V: number, s: Settings, vectors: ArrayLike<number> | null, counts: ArrayLike<number>, rand: Rand): Weights {
  const d = s.dim;
  const words = vectors ? Float64Array.from(vectors) : gaussian(V * d, rand, 0.5);
  const special = gaussian(2 * d, rand, 0.1);
  const bound = 1 / Math.sqrt(d);
  const mats: Float64Array[] = [];
  for (let m = 0; m < 4; m++) {
    const W = new Float64Array(d * d);
    for (let i = 0; i < W.length; i++) W[i] = (rand.uniform() * 2 - 1) * bound;
    mats.push(W);
  }
  let total = 0;
  for (let u = 0; u < V; u++) total += counts[u];
  const bias = new Float64Array(V);
  for (let u = 0; u < V; u++) bias[u] = Math.log((counts[u] + 1) / (total + V));
  return {
    V,
    d,
    heads: s.heads,
    s,
    words,
    special,
    Wq: mats[0],
    Wk: mats[1],
    Wv: mats[2],
    Wo: mats[3],
    bias,
    P: s.positions === "sin" ? sinusoids(s.maxLen, d) : new Float64Array(s.maxLen * d),
  };
}

export const copyWeights = (w: Weights): Weights => ({
  ...w,
  words: w.words.slice(),
  special: w.special.slice(),
  Wq: w.Wq.slice(),
  Wk: w.Wk.slice(),
  Wv: w.Wv.slice(),
  Wo: w.Wo.slice(),
  bias: w.bias.slice(),
});

// =====================================================================
// The forward pass
// =====================================================================
/** x_i = e(word_i) + p_i for every word of the sentence. */
function embed(w: Weights, ids: ArrayLike<number>, X: Float64Array): void {
  const { d, V } = w;
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i];
    const src = id < V ? w.words : w.special;
    const off = (id < V ? id : id - V) * d;
    for (let k = 0; k < d; k++) X[i * d + k] = src[off + k] + w.P[i * d + k];
  }
}

/** out (L × d) = X (L × d) · W (d × d). */
function times(X: Float64Array, W: Float64Array, out: Float64Array, L: number, d: number): void {
  out.fill(0, 0, L * d);
  for (let i = 0; i < L; i++)
    for (let a = 0; a < d; a++) {
      const x = X[i * d + a];
      for (let b = 0; b < d; b++) out[i * d + b] += x * W[a * d + b];
    }
}

/** out (d) = the row x (d, at xo) · W (d × d). */
function rowTimes(x: Float64Array, xo: number, W: Float64Array, out: Float64Array, d: number): void {
  out.fill(0, 0, d);
  for (let a = 0; a < d; a++) {
    const v = x[xo + a];
    for (let b = 0; b < d; b++) out[b] += v * W[a * d + b];
  }
}

/**
 * Where word i looks, head by head (a: heads × L), and what it gathers (c: d). q is its query (d), K and V every
 * word's key and value (L × d). `S`, if given, keeps the scaled scores before the softmax (heads × L).
 */
function attendRow(
  w: Weights,
  i: number,
  L: number,
  q: Float64Array,
  K: Float64Array,
  Vv: Float64Array,
  a: Float64Array,
  c: Float64Array,
  S?: Float64Array,
): void {
  const { d, heads } = w;
  const dh = d / heads;
  const root = Math.sqrt(dh);
  c.fill(0, 0, d);
  for (let h = 0; h < heads; h++) {
    const ho = h * dh;
    const ao = h * L;
    if (w.s.mix === "uniform") {
      for (let j = 0; j < L; j++) a[ao + j] = j === i || L === 1 ? 0 : 1 / (L - 1);
    } else {
      let max = -Infinity;
      for (let j = 0; j < L; j++) {
        let s = 0;
        for (let k = 0; k < dh; k++) s += q[ho + k] * K[j * d + ho + k];
        s /= root;
        a[ao + j] = s;
        if (S) S[ao + j] = s;
        if (s > max) max = s;
      }
      let z = 0;
      for (let j = 0; j < L; j++) z += a[ao + j] = Math.exp(a[ao + j] - max);
      for (let j = 0; j < L; j++) a[ao + j] /= z;
    }
    for (let j = 0; j < L; j++) {
      const aj = a[ao + j];
      for (let k = 0; k < dh; k++) c[ho + k] += aj * Vv[j * d + ho + k];
    }
  }
}

/** Every number of one sentence's way through the layer (the Inside tab shows them). */
export interface Pass {
  ids: Int32Array;
  L: number;
  /** L × d each */
  X: Float64Array;
  Q: Float64Array;
  K: Float64Array;
  V: Float64Array;
  /** heads × L × L: the scaled scores q·k/√(d/heads) (zeros for "uniform") and the weights */
  S: Float64Array;
  A: Float64Array;
  /** L × d: the gathered values (heads side by side), after W_O, and the output h */
  C: Float64Array;
  O: Float64Array;
  H: Float64Array;
}

/** A sentence through the layer: every word's query, weights and output. */
export function forward(w: Weights, ids: ArrayLike<number>): Pass {
  const { d, heads } = w;
  const L = ids.length;
  const X = new Float64Array(L * d);
  embed(w, ids, X);
  const Q = new Float64Array(L * d);
  const K = new Float64Array(L * d);
  const Vv = new Float64Array(L * d);
  if (w.s.mix === "attention") {
    times(X, w.Wq, Q, L, d);
    times(X, w.Wk, K, L, d);
  }
  times(X, w.Wv, Vv, L, d);
  const S = new Float64Array(heads * L * L);
  const A = new Float64Array(heads * L * L);
  const C = new Float64Array(L * d);
  const O = new Float64Array(L * d);
  const H = new Float64Array(L * d);
  const a = new Float64Array(heads * L);
  const s = new Float64Array(heads * L);
  const c = new Float64Array(d);
  const q = new Float64Array(d);
  for (let i = 0; i < L; i++) {
    for (let k = 0; k < d; k++) q[k] = Q[i * d + k];
    attendRow(w, i, L, q, K, Vv, a, c, s);
    for (let h = 0; h < heads; h++)
      for (let j = 0; j < L; j++) {
        A[(h * L + i) * L + j] = a[h * L + j];
        S[(h * L + i) * L + j] = w.s.mix === "attention" ? s[h * L + j] : 0;
      }
    C.set(c, i * d);
  }
  times(C, w.Wo, O, L, d);
  for (let i = 0; i < L * d; i++) H[i] = w.s.residual ? X[i] + O[i] : O[i];
  return { ids: Int32Array.from(ids), L, X, Q, K, V: Vv, S, A, C, O, H };
}

/** Work space for one sentence at a time (the longest sentence is maxLen words). */
interface Work {
  X: Float64Array;
  K: Float64Array;
  Vv: Float64Array;
  gX: Float64Array;
  gK: Float64Array;
  gV: Float64Array;
  q: Float64Array;
  a: Float64Array;
  c: Float64Array;
  o: Float64Array;
  hv: Float64Array;
  z: Float64Array;
  gh: Float64Array;
  gc: Float64Array;
  gq: Float64Array;
  ga: Float64Array;
}

function work(w: Weights): Work {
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

/** Keys and values of every word (the first half of the layer, the part every row needs). */
function keysValues(w: Weights, ids: ArrayLike<number>, k: Work): number {
  const L = ids.length;
  embed(w, ids, k.X);
  if (w.s.mix === "attention") times(k.X, w.Wk, k.K, L, w.d);
  times(k.X, w.Wv, k.Vv, L, w.d);
  return L;
}

/** h at row i (into k.hv), with k.X, k.K and k.Vv already computed; leaves q, a and c of the row in k. */
function outputRow(w: Weights, i: number, L: number, k: Work): void {
  const d = w.d;
  if (w.s.mix === "attention") rowTimes(k.X, i * d, w.Wq, k.q, d);
  attendRow(w, i, L, k.q, k.K, k.Vv, k.a, k.c);
  rowTimes(k.c, 0, w.Wo, k.o, d);
  for (let j = 0; j < d; j++) k.hv[j] = w.s.residual ? k.X[i * d + j] + k.o[j] : k.o[j];
}

/** The output vectors h of some rows of a sentence (rows.length × d): what a blank's guess, or a word's meaning in context, is read from. */
export function outputRows(w: Weights, ids: ArrayLike<number>, rows: readonly number[], k = work(w)): Float64Array {
  const L = keysValues(w, ids, k);
  const out = new Float64Array(rows.length * w.d);
  rows.forEach((i, r) => {
    outputRow(w, i, L, k);
    out.set(k.hv, r * w.d);
  });
  return out;
}

/** The score of every word for an output vector h (at offset `at`): h·e(u) + b_u. */
export function scores(w: Weights, h: ArrayLike<number>, at = 0, out: Float64Array = new Float64Array(w.V)): Float64Array {
  const { V, d, words, bias } = w;
  for (let u = 0; u < V; u++) {
    let s = bias[u];
    for (let j = 0; j < d; j++) s += h[at + j] * words[u * d + j];
    out[u] = s;
  }
  return out;
}

/** Softmax of scores, in place; returns the log of the normaliser (log Σ exp z, for the loss). */
export function softmaxInPlace(z: Float64Array): number {
  let max = -Infinity;
  for (const v of z) if (v > max) max = v;
  let sum = 0;
  for (let u = 0; u < z.length; u++) sum += z[u] = Math.exp(z[u] - max);
  for (let u = 0; u < z.length; u++) z[u] /= sum;
  return max + Math.log(sum);
}

/** The k most likely words of a probability vector, the most likely first (ties: the smaller number). */
export function topK(p: ArrayLike<number>, k: number): { word: number; p: number }[] {
  const best: { word: number; p: number }[] = [];
  for (let u = 0; u < p.length; u++) {
    if (best.length === k && p[u] <= best[k - 1].p) continue;
    let at = best.length;
    while (at > 0 && best[at - 1].p < p[u]) at--;
    best.splice(at, 0, { word: u, p: p[u] });
    if (best.length > k) best.pop();
  }
  return best;
}

/** The blank's word (number `target`) among the scores: the loss −log p and its rank (0: the first guess). */
function lossAndRank(z: Float64Array, target: number): { loss: number; rank: number } {
  let max = -Infinity;
  let rank = 0;
  const zt = z[target];
  for (const v of z) {
    if (v > max) max = v;
    if (v > zt) rank++;
  }
  let sum = 0;
  for (const v of z) sum += Math.exp(v - max);
  return { loss: max + Math.log(sum) - zt, rank };
}

export interface Score {
  loss: number;
  top1: number;
  top5: number;
  blanks: number;
}

/**
 * The mean loss, top-1 and top-5 on some sentences, with blanks drawn from their own random numbers (the same for
 * every model): evaluate() in Python. A generator that yields every 16 sentences.
 */
export function* evaluateSteps(w: Weights, rows: readonly Sentence[], seed = EVAL_SEED): Generator<number, Score> {
  const rand = new Rand(seed);
  const k = work(w);
  let loss = 0;
  let top1 = 0;
  let top5 = 0;
  let n = 0;
  const masked = new Int32Array(w.s.maxLen);
  for (let r = 0; r < rows.length; r++) {
    const ids = rows[r].ids;
    const holes = chooseBlanks(ids, w.V, rand, w.s.blanks);
    if (holes.length) {
      const x = masked.subarray(0, ids.length);
      x.set(ids);
      for (const i of holes) x[i] = w.V + 1;
      const L = keysValues(w, x, k);
      for (const i of holes) {
        outputRow(w, i, L, k);
        scores(w, k.hv, 0, k.z);
        const m = lossAndRank(k.z, ids[i]);
        loss += m.loss;
        if (m.rank === 0) top1++;
        if (m.rank < 5) top5++;
        n++;
      }
    }
    if (r % 16 === 15) yield r / rows.length;
  }
  return { loss: n ? loss / n : NaN, top1: n ? top1 / n : NaN, top5: n ? top5 / n : NaN, blanks: n };
}

// =====================================================================
// The backward pass and Adam
// =====================================================================
export interface Grads {
  /** null while the word vectors are frozen */
  words: Float64Array | null;
  special: Float64Array;
  Wq: Float64Array;
  Wk: Float64Array;
  Wv: Float64Array;
  Wo: Float64Array;
  bias: Float64Array;
}

const PARAMS = ["words", "special", "Wq", "Wk", "Wv", "Wo", "bias"] as const;
type Param = (typeof PARAMS)[number];

/** The parameters that learn: no queries and keys for "uniform", no word vectors when frozen. */
const learning = (s: Settings): Param[] =>
  PARAMS.filter((p) => !(p === "words" && s.freeze) && !(s.mix === "uniform" && (p === "Wq" || p === "Wk")));

export function zeroGrads(w: Weights): Grads {
  const { V, d } = w;
  return {
    words: w.s.freeze ? null : new Float64Array(V * d),
    special: new Float64Array(2 * d),
    Wq: new Float64Array(d * d),
    Wk: new Float64Array(d * d),
    Wv: new Float64Array(d * d),
    Wo: new Float64Array(d * d),
    bias: new Float64Array(V),
  };
}

/**
 * One blank: the scores of every word for h (k.hv), softmax, cross-entropy against `target`; adds the gradient of
 * that loss to the biases and the word vectors (the output side) and leaves ∂loss/∂h in k.gh. Returns the loss.
 */
function blankGrad(w: Weights, target: number, k: Work, g: Grads): number {
  const { V, d, words, bias } = w;
  const { hv, z, gh } = k;
  let max = -Infinity;
  for (let u = 0; u < V; u++) {
    let s = bias[u];
    for (let j = 0; j < d; j++) s += hv[j] * words[u * d + j];
    z[u] = s;
    if (s > max) max = s;
  }
  let sum = 0;
  for (let u = 0; u < V; u++) sum += z[u] = Math.exp(z[u] - max);
  const loss = Math.log(sum) - Math.log(z[target]);
  gh.fill(0, 0, d);
  const gw = g.words;
  for (let u = 0; u < V; u++) {
    const p = z[u] / sum - (u === target ? 1 : 0);
    g.bias[u] += p;
    if (gw)
      for (let j = 0; j < d; j++) {
        gh[j] += p * words[u * d + j];
        gw[u * d + j] += p * hv[j];
      }
    else for (let j = 0; j < d; j++) gh[j] += p * words[u * d + j];
  }
  return loss;
}

/** From ∂loss/∂h of row i (k.gh) back through W_O, the weighted sum, the softmax and the query; into gX, gK, gV and the weights. */
function rowBackward(w: Weights, i: number, L: number, k: Work, g: Grads): void {
  const { d, heads } = w;
  const dh = d / heads;
  const root = Math.sqrt(dh);
  const { gh, gc, gq, ga, a, c, q, K, Vv, gK, gV, gX, X } = k;
  if (w.s.residual) for (let j = 0; j < d; j++) gX[i * d + j] += gh[j];
  for (let x = 0; x < d; x++) {
    const cx = c[x];
    let s = 0;
    for (let y = 0; y < d; y++) {
      g.Wo[x * d + y] += cx * gh[y];
      s += w.Wo[x * d + y] * gh[y];
    }
    gc[x] = s;
  }
  gq.fill(0, 0, d);
  for (let h = 0; h < heads; h++) {
    const ho = h * dh;
    const ao = h * L;
    for (let j = 0; j < L; j++) {
      const aj = a[ao + j];
      let s = 0;
      for (let t = 0; t < dh; t++) {
        s += gc[ho + t] * Vv[j * d + ho + t];
        gV[j * d + ho + t] += aj * gc[ho + t];
      }
      ga[j] = s;
    }
    if (w.s.mix !== "attention") continue;
    let dot = 0;
    for (let j = 0; j < L; j++) dot += ga[j] * a[ao + j];
    for (let j = 0; j < L; j++) {
      const gs = (a[ao + j] * (ga[j] - dot)) / root;
      for (let t = 0; t < dh; t++) {
        gq[ho + t] += gs * K[j * d + ho + t];
        gK[j * d + ho + t] += gs * q[ho + t];
      }
    }
  }
  if (w.s.mix !== "attention") return;
  for (let x = 0; x < d; x++) {
    const xv = X[i * d + x];
    let s = 0;
    for (let y = 0; y < d; y++) {
      g.Wq[x * d + y] += xv * gq[y];
      s += w.Wq[x * d + y] * gq[y];
    }
    gX[i * d + x] += s;
  }
}

/** Keys and values back to the words, then the words back to their vectors. */
function inputBackward(w: Weights, ids: ArrayLike<number>, L: number, k: Work, g: Grads): void {
  const { d, V } = w;
  const { X, gX, gK, gV } = k;
  const attention = w.s.mix === "attention";
  for (let i = 0; i < L; i++)
    for (let x = 0; x < d; x++) {
      const xv = X[i * d + x];
      let s = 0;
      for (let y = 0; y < d; y++) {
        g.Wv[x * d + y] += xv * gV[i * d + y];
        s += w.Wv[x * d + y] * gV[i * d + y];
      }
      if (attention)
        for (let y = 0; y < d; y++) {
          g.Wk[x * d + y] += xv * gK[i * d + y];
          s += w.Wk[x * d + y] * gK[i * d + y];
        }
      gX[i * d + x] += s;
    }
  for (let i = 0; i < L; i++) {
    const id = ids[i];
    const dst = id < V ? g.words : g.special;
    if (!dst) continue;
    const off = (id < V ? id : id - V) * d;
    for (let j = 0; j < d; j++) dst[off + j] += gX[i * d + j];
  }
}

/**
 * One sentence: the loss of its blanks (`x` holds [MASK] at them, `targets` the hidden words) and its gradient,
 * added to g. Returns the summed loss.
 */
export function sentenceGrad(
  w: Weights,
  x: ArrayLike<number>,
  holes: readonly number[],
  targets: readonly number[],
  g: Grads,
  k: Work,
): number {
  const L = keysValues(w, x, k);
  k.gX.fill(0, 0, L * w.d);
  k.gK.fill(0, 0, L * w.d);
  k.gV.fill(0, 0, L * w.d);
  let loss = 0;
  holes.forEach((i, b) => {
    outputRow(w, i, L, k);
    loss += blankGrad(w, targets[b], k, g);
    rowBackward(w, i, L, k, g);
  });
  inputBackward(w, x, L, k, g);
  return loss;
}

/** Adam as torch.optim.Adam computes it (β = 0.9, 0.999, ε = 1e-8, no weight decay). */
export class Adam {
  private readonly m: Partial<Record<Param, Float64Array>> = {};
  private readonly v: Partial<Record<Param, Float64Array>> = {};
  t = 0;

  step(w: Weights, g: Grads, scale: number): void {
    this.t++;
    for (const name of learning(w.s)) {
      const { stepSize, root2 } = adamFactors(name === "words" || name === "bias" ? w.s.lrWords : w.s.lr, this.t);
      const p = w[name];
      const grad = g[name]!;
      const m = (this.m[name] ??= new Float64Array(p.length));
      const v = (this.v[name] ??= new Float64Array(p.length));
      adamUpdate(p, grad, m, v, scale, stepSize, root2);
    }
  }
}

/** One Adam step of one parameter array; `scale` turns the summed gradient into the mean (1 / number of blanks). */
export function adamUpdate(
  p: Float64Array,
  grad: Float64Array,
  m: Float64Array,
  v: Float64Array,
  scale: number,
  stepSize: number,
  root2: number,
): void {
  const w1 = 1 - 0.9; // as torch computes 1 − β1 and 1 − β2
  const w2 = 1 - 0.999;
  for (let i = 0; i < p.length; i++) {
    const gi = grad[i] * scale;
    m[i] += (gi - m[i]) * w1; // torch: exp_avg.lerp_(grad, 1 − β1)
    v[i] = v[i] * 0.999 + w2 * gi * gi;
    p[i] -= (stepSize * m[i]) / (Math.sqrt(v[i]) / root2 + 1e-8);
  }
}

/** Adam's step size and √(1 − β2^t) at step t. */
export const adamFactors = (lr: number, t: number): { stepSize: number; root2: number } => ({
  stepSize: lr / (1 - 0.9 ** t),
  root2: Math.sqrt(1 - 0.999 ** t),
});

export interface EpochRow {
  epoch: number;
  /** the mean loss of the epoch's blanks, while it learned */
  train: number;
  valid?: Score;
}

/**
 * Training as train() in Attention_Corpus.py: a new order of the sentences and new blanks in every epoch, Adam on
 * the mean loss of a batch's blanks; the weights of the epoch with the lowest validation loss are kept in `best`.
 */
export class Trainer {
  readonly w: Weights;
  readonly s: Settings;
  readonly train: readonly Sentence[];
  readonly valid: readonly Sentence[];
  readonly rand: Rand;
  readonly history: EpochRow[] = [];
  best: { epoch: number; loss: number; w: Weights } | null = null;
  private readonly adam = new Adam();
  private readonly k: Work;
  private readonly g: Grads;

  constructor(
    V: number,
    s: Settings,
    train: readonly Sentence[],
    valid: readonly Sentence[],
    counts: ArrayLike<number>,
    vectors: ArrayLike<number> | null,
  ) {
    this.s = s;
    this.train = train;
    this.valid = valid;
    this.rand = new Rand(s.seed);
    this.w = initWeights(V, s, vectors, counts, this.rand);
    this.k = work(this.w);
    this.g = zeroGrads(this.w);
  }

  /** One epoch; yields the share done every few sentences, returns its row of the history. */
  *epochSteps(): Generator<number, EpochRow> {
    const { w, s, rand, g, k } = this;
    const order = shuffled(this.train.length, rand);
    const x = new Int32Array(s.maxLen);
    let total = 0;
    let n = 0;
    for (let a = 0; a < order.length; a += s.batch) {
      const part = order.subarray(a, a + s.batch);
      const holes = Array.from(part, (j) => chooseBlanks(this.train[j].ids, w.V, rand, s.blanks));
      const N = holes.reduce((t, h) => t + h.length, 0);
      if (!N) continue;
      for (const name of PARAMS) g[name]?.fill(0);
      let loss = 0;
      for (let b = 0; b < part.length; b++) {
        const ids = this.train[part[b]].ids;
        const xs = x.subarray(0, ids.length);
        xs.set(ids);
        const targets = holes[b].map((i) => ids[i]);
        for (const i of holes[b]) xs[i] = w.V + 1;
        loss += sentenceGrad(w, xs, holes[b], targets, g, k);
        if (b % 4 === 3) yield (a + b + 1) / order.length; // a sentence takes a millisecond or two
      }
      this.adam.step(w, g, 1 / N);
      total += loss;
      n += N;
      yield (a + part.length) / order.length;
    }
    const row: EpochRow = { epoch: this.history.length + 1, train: total / n };
    if (this.valid.length) {
      const gen = evaluateSteps(w, this.valid);
      for (;;) {
        const r = gen.next();
        if (r.done) {
          row.valid = r.value;
          break;
        }
        yield 1;
      }
      if (!this.best || row.valid.loss < this.best.loss) this.best = { epoch: row.epoch, loss: row.valid.loss, w: copyWeights(w) };
    }
    this.history.push(row);
    return row;
  }
}
