/**
 * Chapter 8's Transformer: GPT and Block in Transformer_Corpus.py (and the blocks of ViT_MNIST.py), with the
 * training written out by hand instead of by autograd, in float64. The same first weights (mulberry32), the same
 * windows, the same AdamW steps as PyTorch (tests/unit/transformer.test.ts).
 *
 *   x_t = e(token_t)·(√d if scaled) + p_t                        the stream starts as token vector plus position
 *   a block (normalisation before, "pre", as GPT-2):
 *     x ← x + Attention(LN₁(x))     every token mixes the values of the tokens it may see (causal: 0 … t)
 *     x ← x + FFN(LN₂(x))           on every token alone: W_down·GELU(W_up·x + b) + b
 *   ("post", as the 2017 paper: x ← LN₁(x + Attention(x)), x ← LN₂(x + FFN(x)); without the residual connection
 *   the sub-layer's result replaces x)
 *   scores of the next token = LN(x)·Eᵀ (tied: the token vectors E again) or LN(x)·W_headᵀ + b
 *
 * Matrices are stored as PyTorch stores nn.Linear: W is out × in and y = W·x + b. Plain loops over Float64Arrays
 * in plain functions (see chapter 6's lesson on generators): a sequence at a time.
 */
import { Rand } from "../rand.ts";
import { sinusoids } from "../attention/model.ts";

export { sinusoids };

/** The settings of Transformer_Corpus.py that shape the model (Python's names in brackets). */
export interface Config {
  /** vocabulary size */
  V: number;
  dim: number;
  heads: number;
  layers: number;
  context: number;
  /** neurons of the feed-forward network; 0: none */
  ffn: number;
  positions: "sin" | "learned" | "none";
  /** token vectors times √dim */
  scale: boolean;
  norm: "pre" | "post" | "none";
  residual: boolean;
  attention: boolean;
  causal: boolean;
  tied: boolean;
  /** the spread of the first token and position vectors [init_tokens, init_positions] */
  initTokens: number;
  initPositions: number;
}

export interface Linear {
  /** nOut × nIn */
  W: Float64Array;
  b: Float64Array;
  nIn: number;
  nOut: number;
}

export interface Norm {
  w: Float64Array;
  b: Float64Array;
}

export interface BlockWeights {
  norm1: Norm | null;
  qkv: Linear | null;
  out: Linear | null;
  norm2: Norm | null;
  up: Linear | null;
  down: Linear | null;
}

export interface Weights {
  cfg: Config;
  /** V × dim: the input vectors, and the output layer when tied */
  tokens: Float64Array;
  /** context × dim: learned (a parameter), the sine codes, or null */
  positions: Float64Array | null;
  blocks: BlockWeights[];
  /** the last normalisation (only with "pre") */
  norm: Norm | null;
  /** the output layer when not tied: V × dim, and a bias */
  head: Linear | null;
}

const EPS = 1e-5;
/** GELU's tanh approximation as PyTorch computes it: √2 · 2/√π · ½ and 0.044715 */
const BETA = 1.4142135623730951 * 1.1283791670955126 * 0.5;
const KAPPA = 0.044715;

// =====================================================================
// Making weights
// =====================================================================
const linear = (nIn: number, nOut: number): Linear => ({ W: new Float64Array(nOut * nIn), b: new Float64Array(nOut), nIn, nOut });
const norm = (d: number): Norm => ({ w: new Float64Array(d).fill(1), b: new Float64Array(d) });

/** Weights of the right shapes: matrices and biases 0, normalisations 1 and 0. */
export function emptyWeights(cfg: Config): Weights {
  const d = cfg.dim;
  const blocks: BlockWeights[] = [];
  for (let l = 0; l < cfg.layers; l++)
    blocks.push({
      norm1: cfg.attention && cfg.norm !== "none" ? norm(d) : null,
      qkv: cfg.attention ? linear(d, 3 * d) : null,
      out: cfg.attention ? linear(d, d) : null,
      norm2: cfg.ffn && cfg.norm !== "none" ? norm(d) : null,
      up: cfg.ffn ? linear(d, cfg.ffn) : null,
      down: cfg.ffn ? linear(cfg.ffn, d) : null,
    });
  return {
    cfg,
    tokens: new Float64Array(cfg.V * d),
    positions: cfg.positions === "learned" ? new Float64Array(cfg.context * d) : cfg.positions === "sin" ? sinusoids(cfg.context, d) : null,
    blocks,
    norm: cfg.norm === "pre" ? norm(d) : null,
    head: cfg.tied ? null : linear(d, cfg.V),
  };
}

const draw = (a: Float64Array, rand: Rand, scale: number): void => {
  for (let i = 0; i < a.length; i++) a[i] = rand.gauss() * scale;
};

/** The first weights as init_weights() in Python draws them: the same numbers in the same order. */
export function initWeights(cfg: Config, rand: Rand): Weights {
  const w = emptyWeights(cfg);
  const small = 0.02 / Math.sqrt(2 * cfg.layers);
  draw(w.tokens, rand, cfg.initTokens);
  if (cfg.positions === "learned") draw(w.positions!, rand, cfg.initPositions);
  for (const b of w.blocks)
    for (const [lin, scale] of [
      [b.qkv, 0.02],
      [b.out, small],
      [b.up, 0.02],
      [b.down, small],
    ] as const)
      if (lin) draw(lin.W, rand, scale);
  if (w.head) draw(w.head.W, rand, 0.02);
  return w;
}

/** A parameter of the model: its name in PyTorch's state_dict, its numbers, and whether AdamW decays it (matrices). */
export interface Param {
  name: string;
  data: Float64Array;
  decay: boolean;
}

/** The parameters in the order of model.parameters() in PyTorch. */
export function params(w: Weights): Param[] {
  const out: Param[] = [{ name: "tokens", data: w.tokens, decay: true }];
  if (w.cfg.positions === "learned") out.push({ name: "positions", data: w.positions!, decay: true });
  w.blocks.forEach((b, l) => {
    const p = `blocks.${l}.`;
    const add = (name: string, x: Norm | Linear | null) => {
      if (!x) return;
      if ("w" in x)
        out.push({ name: p + name + ".weight", data: x.w, decay: false }, { name: p + name + ".bias", data: x.b, decay: false });
      else out.push({ name: p + name + ".weight", data: x.W, decay: true }, { name: p + name + ".bias", data: x.b, decay: false });
    };
    add("norm1", b.norm1);
    add("qkv", b.qkv);
    add("out", b.out);
    add("norm2", b.norm2);
    add("up", b.up);
    add("down", b.down);
  });
  if (w.norm) out.push({ name: "norm.weight", data: w.norm.w, decay: false }, { name: "norm.bias", data: w.norm.b, decay: false });
  if (w.head) out.push({ name: "head.weight", data: w.head.W, decay: true }, { name: "head.bias", data: w.head.b, decay: false });
  return out;
}

/** Weights from PyTorch's state_dict (name → numbers); the sine codes are made here. */
export function weightsFromState(cfg: Config, get: (name: string) => ArrayLike<number> | undefined): Weights {
  const w = emptyWeights(cfg);
  for (const p of params(w)) {
    const v = get(p.name);
    if (!v) throw new Error(`missing weights: ${p.name}`);
    if (v.length !== p.data.length) throw new Error(`${p.name}: ${v.length} numbers, ${p.data.length} expected`);
    p.data.set(v);
  }
  return w;
}

export const copyWeights = (w: Weights): Weights => {
  const c = emptyWeights(w.cfg);
  const src = params(w);
  params(c).forEach((p, i) => p.data.set(src[i].data));
  return c;
};

// =====================================================================
// The forward pass
// =====================================================================
/** Y (L × nOut) = X (L × nIn) · Wᵀ + b. */
function linearForward(X: Float64Array, L: number, lin: Linear, Y: Float64Array): void {
  const { W, b, nIn, nOut } = lin;
  for (let t = 0; t < L; t++) {
    const xo = t * nIn;
    const yo = t * nOut;
    for (let o = 0; o < nOut; o++) {
      const wo = o * nIn;
      let s = 0;
      for (let i = 0; i < nIn; i++) s += X[xo + i] * W[wo + i];
      Y[yo + o] = s + b[o];
    }
  }
}

/** Layer normalisation of every row; keeps each row's mean and 1/√(variance + ε) if asked. */
function normForward(X: Float64Array, L: number, d: number, n: Norm, Y: Float64Array, mean?: Float64Array, rstd?: Float64Array): void {
  for (let t = 0; t < L; t++) {
    const o = t * d;
    let m = 0;
    for (let i = 0; i < d; i++) m += X[o + i];
    m /= d;
    let v = 0;
    for (let i = 0; i < d; i++) {
      const c = X[o + i] - m;
      v += c * c;
    }
    const r = 1 / Math.sqrt(v / d + EPS);
    for (let i = 0; i < d; i++) Y[o + i] = (X[o + i] - m) * r * n.w[i] + n.b[i];
    if (mean) mean[t] = m;
    if (rstd) rstd[t] = r;
  }
}

export const gelu = (x: number): number => 0.5 * x * (1 + Math.tanh(BETA * (x + KAPPA * x * x * x)));

function geluGrad(x: number): number {
  const t = Math.tanh(BETA * (x + KAPPA * x * x * x));
  return 0.5 * (1 + t) + 0.5 * x * (1 - t * t) * BETA * (1 + 3 * KAPPA * x * x);
}

/**
 * Attention of one sequence: from qkv (L × 3d: queries, keys, values side by side) the weights A (heads × L × L,
 * zeros where the mask hides) and the mixed values Y (L × d, the heads side by side).
 */
function attend(qkv: Float64Array, L: number, d: number, heads: number, causal: boolean, A: Float64Array, Y: Float64Array): void {
  const dh = d / heads;
  const root = Math.sqrt(dh);
  const d3 = 3 * d;
  Y.fill(0, 0, L * d);
  for (let h = 0; h < heads; h++) {
    const qo = h * dh;
    const ko = d + h * dh;
    const vo = 2 * d + h * dh;
    for (let i = 0; i < L; i++) {
      const row = (h * L + i) * L;
      const last = causal ? i : L - 1;
      let max = -Infinity;
      for (let j = 0; j <= last; j++) {
        let s = 0;
        for (let k = 0; k < dh; k++) s += qkv[i * d3 + qo + k] * qkv[j * d3 + ko + k];
        s /= root;
        A[row + j] = s;
        if (s > max) max = s;
      }
      let z = 0;
      for (let j = 0; j <= last; j++) z += A[row + j] = Math.exp(A[row + j] - max);
      for (let j = 0; j <= last; j++) A[row + j] /= z;
      for (let j = last + 1; j < L; j++) A[row + j] = 0;
      for (let j = 0; j <= last; j++) {
        const a = A[row + j];
        for (let k = 0; k < dh; k++) Y[i * d + qo + k] += a * qkv[j * d3 + vo + k];
      }
    }
  }
}

/** Everything one block computed for one sequence: what the backward pass and the page's tabs read. */
export interface BlockTrace {
  /** the stream coming in, after the attention sub-layer, after the block (L × d) */
  x0: Float64Array;
  x1: Float64Array;
  x2: Float64Array;
  /** the attention sub-layer: its input (normalised for "pre"), q k v, the weights, the mixed values, W_O's result */
  h1: Float64Array;
  qkv: Float64Array;
  A: Float64Array;
  y: Float64Array;
  o: Float64Array;
  /** the feed-forward sub-layer: its input, W_up's result, after GELU, W_down's result */
  h2: Float64Array;
  u: Float64Array;
  g: Float64Array;
  f: Float64Array;
  /** for "post": the sums before the normalisations; the means and 1/√(var + ε) of each normalisation */
  s1: Float64Array;
  s2: Float64Array;
  m1: Float64Array;
  r1: Float64Array;
  m2: Float64Array;
  r2: Float64Array;
}

function blockTrace(cfg: Config, L: number): BlockTrace {
  const d = cfg.dim;
  const f = (n: number) => new Float64Array(n);
  return {
    x0: f(L * d),
    x1: f(L * d),
    x2: f(L * d),
    h1: f(L * d),
    qkv: f(cfg.attention ? 3 * L * d : 0),
    A: f(cfg.attention ? cfg.heads * L * L : 0),
    y: f(L * d),
    o: f(L * d),
    h2: f(L * d),
    u: f(L * cfg.ffn),
    g: f(L * cfg.ffn),
    f: f(L * d),
    s1: f(L * d),
    s2: f(L * d),
    m1: f(L),
    r1: f(L),
    m2: f(L),
    r2: f(L),
  };
}

/** One block on one sequence (L × d in tr.x0); fills the trace, the result in tr.x2. */
function blockForward(cfg: Config, b: BlockWeights, L: number, tr: BlockTrace): void {
  const d = cfg.dim;
  const n = L * d;
  const r = cfg.residual ? 1 : 0;
  const post = cfg.norm === "post";
  if (b.qkv) {
    const input = cfg.norm === "pre" ? tr.h1 : tr.x0;
    if (cfg.norm === "pre") normForward(tr.x0, L, d, b.norm1!, tr.h1, tr.m1, tr.r1);
    linearForward(input, L, b.qkv, tr.qkv);
    attend(tr.qkv, L, d, cfg.heads, cfg.causal, tr.A, tr.y);
    linearForward(tr.y, L, b.out!, tr.o);
    if (post) {
      for (let i = 0; i < n; i++) tr.s1[i] = r * tr.x0[i] + tr.o[i];
      normForward(tr.s1, L, d, b.norm1!, tr.x1, tr.m1, tr.r1);
    } else for (let i = 0; i < n; i++) tr.x1[i] = r * tr.x0[i] + tr.o[i];
  } else tr.x1.set(tr.x0.subarray(0, n));
  if (b.up) {
    const input = cfg.norm === "pre" ? tr.h2 : tr.x1;
    if (cfg.norm === "pre") normForward(tr.x1, L, d, b.norm2!, tr.h2, tr.m2, tr.r2);
    linearForward(input, L, b.up, tr.u);
    for (let i = 0; i < L * cfg.ffn; i++) tr.g[i] = gelu(tr.u[i]);
    linearForward(tr.g, L, b.down!, tr.f);
    if (post) {
      for (let i = 0; i < n; i++) tr.s2[i] = r * tr.x1[i] + tr.f[i];
      normForward(tr.s2, L, d, b.norm2!, tr.x2, tr.m2, tr.r2);
    } else for (let i = 0; i < n; i++) tr.x2[i] = r * tr.x1[i] + tr.f[i];
  } else tr.x2.set(tr.x1.subarray(0, n));
}

/** The whole way of one sequence through the model. */
export interface Trace {
  ids: Int32Array;
  L: number;
  /** the stream before the first block (token vector · scale + position) */
  x: Float64Array;
  blocks: BlockTrace[];
  /** the last normalisation's input statistics and its output (= the stream for "post" and "none") */
  z: Float64Array;
  mz: Float64Array;
  rz: Float64Array;
}

/** The stream before the first block. */
function embed(w: Weights, ids: ArrayLike<number>, L: number, X: Float64Array): void {
  const d = w.cfg.dim;
  const s = w.cfg.scale ? Math.sqrt(d) : 1;
  for (let t = 0; t < L; t++) {
    const id = ids[t];
    for (let i = 0; i < d; i++) X[t * d + i] = w.tokens[id * d + i] * s + (w.positions ? w.positions[t * d + i] : 0);
  }
}

/** Runs the blocks on X (L × d), returns the traces (the last block's x2 is the result). */
export function runBlocks(cfg: Config, blocks: readonly BlockWeights[], X: Float64Array, L: number): BlockTrace[] {
  const traces: BlockTrace[] = [];
  let input = X;
  for (const b of blocks) {
    const tr = blockTrace(cfg, L);
    tr.x0.set(input.subarray(0, L * cfg.dim));
    blockForward(cfg, b, L, tr);
    traces.push(tr);
    input = tr.x2;
  }
  return traces;
}

/** A sequence (at most context tokens) through the model, everything kept. */
export function trace(w: Weights, ids: ArrayLike<number>): Trace {
  const { cfg } = w;
  const L = ids.length;
  if (L > cfg.context) throw new Error(`${L} tokens, the model sees at most ${cfg.context}`);
  const d = cfg.dim;
  const x = new Float64Array(L * d);
  embed(w, ids, L, x);
  const blocks = runBlocks(cfg, w.blocks, x, L);
  const last = blocks.length ? blocks[blocks.length - 1].x2 : x;
  const z = new Float64Array(L * d);
  const mz = new Float64Array(L);
  const rz = new Float64Array(L);
  if (w.norm) normForward(last, L, d, w.norm, z, mz, rz);
  else z.set(last);
  return { ids: Int32Array.from(ids), L, x, blocks, z, mz, rz };
}

/** The scores of the vocabulary for a stream vector (normalised already when the model has a last normalisation). */
export function scoresOf(w: Weights, z: ArrayLike<number>, at = 0, out: Float64Array = new Float64Array(w.cfg.V)): Float64Array {
  const { V, dim: d } = w.cfg;
  const M = w.head ? w.head.W : w.tokens;
  for (let v = 0; v < V; v++) {
    let s = 0;
    for (let i = 0; i < d; i++) s += z[at + i] * M[v * d + i];
    out[v] = w.head ? s + w.head.b[v] : s;
  }
  return out;
}

/** What the model would write after a stream vector x that is not normalised yet (the logit lens). */
export function readStream(w: Weights, x: ArrayLike<number>, at = 0): Float64Array {
  const d = w.cfg.dim;
  const row = new Float64Array(d);
  for (let i = 0; i < d; i++) row[i] = x[at + i];
  if (w.norm) normForward(row, 1, d, w.norm, row);
  return scoresOf(w, row);
}

/** Softmax in place; returns log Σ exp z. */
export function softmaxInPlace(z: Float64Array): number {
  let max = -Infinity;
  for (const v of z) if (v > max) max = v;
  let sum = 0;
  for (let i = 0; i < z.length; i++) sum += z[i] = Math.exp(z[i] - max);
  for (let i = 0; i < z.length; i++) z[i] /= sum;
  return max + Math.log(sum);
}

/** The scores of the next token after a sequence (its last position). */
export function nextScores(w: Weights, ids: ArrayLike<number>): Float64Array {
  const tr = trace(w, ids);
  return scoresOf(w, tr.z, (tr.L - 1) * w.cfg.dim);
}

/**
 * nextScores() a block at a time, for a page that must keep drawing: yields after every block (a block over 128
 * tokens is a few dozen milliseconds), then normalises the last position only. The same numbers as nextScores().
 */
export function* nextScoresSteps(w: Weights, ids: ArrayLike<number>): Generator<number, Float64Array> {
  const { cfg } = w;
  const L = ids.length;
  if (L > cfg.context) throw new Error(`${L} tokens, the model sees at most ${cfg.context}`);
  const d = cfg.dim;
  let x: Float64Array = new Float64Array(L * d);
  embed(w, ids, L, x);
  for (let k = 0; k < w.blocks.length; k++) {
    const tr = blockTrace(cfg, L);
    tr.x0.set(x.subarray(0, L * d));
    blockForward(cfg, w.blocks[k], L, tr);
    x = tr.x2;
    yield k;
  }
  const last = x.slice((L - 1) * d, L * d);
  const z = new Float64Array(d);
  if (w.norm) normForward(last, 1, d, w.norm, z);
  else z.set(last);
  return scoresOf(w, z);
}

/**
 * Writing token by token with a cache of every block's keys and values: a new token costs one pass of one vector
 * through the blocks. Works while the text fits the context; after that the window slides and Session.slide()
 * computes the last `context` tokens again (generate() in Python does the same: it always looks at the last
 * `context` tokens from position 0).
 */
export class Session {
  readonly w: Weights;
  /** per block: keys and values of the tokens so far (context × d each) */
  private readonly K: Float64Array[];
  private readonly Vc: Float64Array[];
  length = 0;

  constructor(w: Weights) {
    this.w = w;
    const n = w.cfg.context * w.cfg.dim;
    this.K = w.blocks.map(() => new Float64Array(n));
    this.Vc = w.blocks.map(() => new Float64Array(n));
  }

  /** Adds a token; returns the scores of the token after it. */
  push(id: number): Float64Array {
    return scoresOf(this.w, this.feed(id));
  }

  /**
   * Adds a token without scoring the one after it (a prompt's tokens before its last: the 2,171 scores are not
   * needed); returns the last block's vector. push() is feed() and then the scores, so both give the same numbers.
   */
  feed(id: number): Float64Array {
    const { cfg } = this.w;
    const { dim: d, heads } = cfg;
    if (this.length >= cfg.context) throw new Error("the context is full");
    const t = this.length;
    const x = new Float64Array(d);
    const scale = cfg.scale ? Math.sqrt(d) : 1;
    for (let i = 0; i < d; i++) x[i] = this.w.tokens[id * d + i] * scale + (this.w.positions ? this.w.positions[t * d + i] : 0);
    const r = cfg.residual ? 1 : 0;
    const h = new Float64Array(d);
    const qkv = new Float64Array(3 * d);
    const y = new Float64Array(d);
    const o = new Float64Array(d);
    const a = new Float64Array(t + 1);
    const dh = d / heads;
    const root = Math.sqrt(dh);
    this.w.blocks.forEach((b, l) => {
      if (b.qkv) {
        if (cfg.norm === "pre") normForward(x, 1, d, b.norm1!, h);
        else h.set(x);
        linearForward(h, 1, b.qkv, qkv);
        this.K[l].set(qkv.subarray(d, 2 * d), t * d);
        this.Vc[l].set(qkv.subarray(2 * d, 3 * d), t * d);
        y.fill(0);
        for (let hd = 0; hd < heads; hd++) {
          const ho = hd * dh;
          let max = -Infinity;
          for (let j = 0; j <= t; j++) {
            let s = 0;
            for (let k = 0; k < dh; k++) s += qkv[ho + k] * this.K[l][j * d + ho + k];
            s /= root;
            a[j] = s;
            if (s > max) max = s;
          }
          let z = 0;
          for (let j = 0; j <= t; j++) z += a[j] = Math.exp(a[j] - max);
          for (let j = 0; j <= t; j++) {
            const aj = a[j] / z;
            for (let k = 0; k < dh; k++) y[ho + k] += aj * this.Vc[l][j * d + ho + k];
          }
        }
        linearForward(y, 1, b.out!, o);
        for (let i = 0; i < d; i++) x[i] = r * x[i] + o[i];
        if (cfg.norm === "post") normForward(x, 1, d, b.norm1!, x);
      }
      if (b.up) {
        if (cfg.norm === "pre") normForward(x, 1, d, b.norm2!, h);
        else h.set(x);
        const u = new Float64Array(cfg.ffn);
        linearForward(h, 1, b.up, u);
        for (let i = 0; i < cfg.ffn; i++) u[i] = gelu(u[i]);
        linearForward(u, 1, b.down!, o);
        for (let i = 0; i < d; i++) x[i] = r * x[i] + o[i];
        if (cfg.norm === "post") normForward(x, 1, d, b.norm2!, x);
      }
    });
    this.length++;
    if (this.w.norm) normForward(x, 1, d, this.w.norm, x);
    return x;
  }
}

// =====================================================================
// The backward pass
// =====================================================================
/** dX (L × nIn) += dY · W;  dW += dYᵀ · X;  db += Σ dY. */
function linearBackward(X: Float64Array, dY: Float64Array, L: number, lin: Linear, g: Linear, dX: Float64Array | null): void {
  const { W, nIn, nOut } = lin;
  for (let t = 0; t < L; t++) {
    const xo = t * nIn;
    const yo = t * nOut;
    for (let o = 0; o < nOut; o++) {
      const gy = dY[yo + o];
      if (gy === 0) continue;
      g.b[o] += gy;
      const wo = o * nIn;
      for (let i = 0; i < nIn; i++) g.W[wo + i] += gy * X[xo + i];
      if (dX) for (let i = 0; i < nIn; i++) dX[xo + i] += gy * W[wo + i];
    }
  }
}

/** Back through a layer normalisation whose input statistics are known: adds to dX, and to the gain and bias. */
function normBackward(
  X: Float64Array,
  dY: Float64Array,
  L: number,
  d: number,
  n: Norm,
  g: Norm,
  mean: Float64Array,
  rstd: Float64Array,
  dX: Float64Array,
): void {
  const xhat = new Float64Array(d);
  const dxhat = new Float64Array(d);
  for (let t = 0; t < L; t++) {
    const o = t * d;
    const m = mean[t];
    const r = rstd[t];
    let a = 0;
    let c = 0;
    for (let i = 0; i < d; i++) {
      xhat[i] = (X[o + i] - m) * r;
      dxhat[i] = dY[o + i] * n.w[i];
      g.w[i] += dY[o + i] * xhat[i];
      g.b[i] += dY[o + i];
      a += dxhat[i];
      c += dxhat[i] * xhat[i];
    }
    a /= d;
    c /= d;
    for (let i = 0; i < d; i++) dX[o + i] += r * (dxhat[i] - a - xhat[i] * c);
  }
}

/** Back through attention: from dY (L × d) to dqkv (L × 3d). */
function attendBackward(
  qkv: Float64Array,
  A: Float64Array,
  dY: Float64Array,
  L: number,
  d: number,
  heads: number,
  causal: boolean,
  dqkv: Float64Array,
): void {
  const dh = d / heads;
  const root = Math.sqrt(dh);
  const d3 = 3 * d;
  const da = new Float64Array(L);
  for (let h = 0; h < heads; h++) {
    const qo = h * dh;
    const ko = d + h * dh;
    const vo = 2 * d + h * dh;
    for (let i = 0; i < L; i++) {
      const row = (h * L + i) * L;
      const last = causal ? i : L - 1;
      let dot = 0;
      for (let j = 0; j <= last; j++) {
        let s = 0;
        const a = A[row + j];
        for (let k = 0; k < dh; k++) {
          const gy = dY[i * d + qo + k];
          s += gy * qkv[j * d3 + vo + k];
          dqkv[j * d3 + vo + k] += a * gy;
        }
        da[j] = s;
        dot += s * a;
      }
      for (let j = 0; j <= last; j++) {
        const gs = (A[row + j] * (da[j] - dot)) / root;
        if (gs === 0) continue;
        for (let k = 0; k < dh; k++) {
          dqkv[i * d3 + qo + k] += gs * qkv[j * d3 + ko + k];
          dqkv[j * d3 + ko + k] += gs * qkv[i * d3 + qo + k];
        }
      }
    }
  }
}

/** Back through one block: from dX2 (the gradient at its output) to the gradient at its input (returned). */
function blockBackward(cfg: Config, b: BlockWeights, gb: BlockWeights, L: number, tr: BlockTrace, dX2: Float64Array): Float64Array {
  const d = cfg.dim;
  const n = L * d;
  const r = cfg.residual ? 1 : 0;
  const post = cfg.norm === "post";
  let dX1 = new Float64Array(n);
  if (b.up) {
    let dS = dX2;
    if (post) {
      dS = new Float64Array(n);
      normBackward(tr.s2, dX2, L, d, b.norm2!, gb.norm2!, tr.m2, tr.r2, dS);
    }
    for (let i = 0; i < n; i++) dX1[i] = r * dS[i];
    const dG = new Float64Array(L * cfg.ffn);
    linearBackward(tr.g, dS, L, b.down!, gb.down!, dG);
    for (let i = 0; i < L * cfg.ffn; i++) dG[i] *= geluGrad(tr.u[i]);
    const dH = new Float64Array(n);
    linearBackward(cfg.norm === "pre" ? tr.h2 : tr.x1, dG, L, b.up, gb.up!, dH);
    if (cfg.norm === "pre") normBackward(tr.x1, dH, L, d, b.norm2!, gb.norm2!, tr.m2, tr.r2, dX1);
    else for (let i = 0; i < n; i++) dX1[i] += dH[i];
  } else dX1 = dX2.slice(0, n);
  let dX0 = new Float64Array(n);
  if (b.qkv) {
    let dS = dX1;
    if (post) {
      dS = new Float64Array(n);
      normBackward(tr.s1, dX1, L, d, b.norm1!, gb.norm1!, tr.m1, tr.r1, dS);
    }
    for (let i = 0; i < n; i++) dX0[i] = r * dS[i];
    const dYm = new Float64Array(n);
    linearBackward(tr.y, dS, L, b.out!, gb.out!, dYm);
    const dqkv = new Float64Array(3 * n);
    attendBackward(tr.qkv, tr.A, dYm, L, d, cfg.heads, cfg.causal, dqkv);
    const dH = new Float64Array(n);
    linearBackward(cfg.norm === "pre" ? tr.h1 : tr.x0, dqkv, L, b.qkv, gb.qkv!, dH);
    if (cfg.norm === "pre") normBackward(tr.x0, dH, L, d, b.norm1!, gb.norm1!, tr.m1, tr.r1, dX0);
    else for (let i = 0; i < n; i++) dX0[i] += dH[i];
  } else dX0 = dX1;
  return dX0;
}

/** Gradients have the shape of the weights. */
export const zeroGrads = (w: Weights): Weights => emptyWeightsZero(w.cfg);

function emptyWeightsZero(cfg: Config): Weights {
  const g = emptyWeights(cfg);
  for (const p of params(g)) p.data.fill(0);
  if (cfg.positions === "sin" && g.positions) g.positions.fill(0);
  return g;
}

/**
 * The loss of one sequence (the mean −ln p of its targets is NOT taken here: the summed loss is returned) and its
 * gradient, added to g with every target weighing `weight` (1 / the number of targets of the batch). `right`, if
 * given, gets for every position whether the most likely token was the target; `each` every position's loss.
 */
export function sequenceGrad(
  w: Weights,
  ids: ArrayLike<number>,
  targets: ArrayLike<number>,
  weight: number,
  g: Weights,
  right?: Uint8Array,
  each?: Float64Array,
  lossMask?: ArrayLike<number>,
): number {
  const { cfg } = w;
  const { V, dim: d } = cfg;
  const L = ids.length;
  const tr = trace(w, ids);
  const dZ = new Float64Array(L * d);
  const z = new Float64Array(V);
  const M = w.head ? w.head.W : w.tokens;
  const gM = w.head ? g.head!.W : g.tokens;
  let loss = 0;
  for (let t = 0; t < L; t++) {
    if (lossMask && !lossMask[t]) continue;
    scoresOf(w, tr.z, t * d, z);
    let max = -Infinity;
    let best = 0;
    for (let v = 0; v < V; v++)
      if (z[v] > max) {
        max = z[v];
        best = v;
      }
    if (right) right[t] = best === targets[t] ? 1 : 0;
    const zt = z[targets[t]];
    let sum = 0;
    for (let v = 0; v < V; v++) sum += z[v] = Math.exp(z[v] - max);
    const lt = max + Math.log(sum) - zt;
    if (each) each[t] = lt;
    loss += lt;
    for (let v = 0; v < V; v++) {
      const gz = (z[v] / sum - (v === targets[t] ? 1 : 0)) * weight;
      if (w.head) g.head!.b[v] += gz;
      for (let i = 0; i < d; i++) {
        dZ[t * d + i] += gz * M[v * d + i];
        gM[v * d + i] += gz * tr.z[t * d + i];
      }
    }
  }
  const lastX = tr.blocks.length ? tr.blocks[tr.blocks.length - 1].x2 : tr.x;
  let dX: Float64Array = new Float64Array(L * d);
  if (w.norm) normBackward(lastX, dZ, L, d, w.norm, g.norm!, tr.mz, tr.rz, dX);
  else dX = dZ;
  for (let l = w.blocks.length - 1; l >= 0; l--) dX = blockBackward(cfg, w.blocks[l], g.blocks[l], L, tr.blocks[l], dX);
  const s = cfg.scale ? Math.sqrt(d) : 1;
  for (let t = 0; t < L; t++) {
    const id = ids[t];
    for (let i = 0; i < d; i++) {
      g.tokens[id * d + i] += dX[t * d + i] * s;
      if (cfg.positions === "learned") g.positions![t * d + i] += dX[t * d + i];
    }
  }
  return loss;
}

/** The summed loss of one sequence (no gradient). */
export function sequenceLoss(w: Weights, ids: ArrayLike<number>, targets: ArrayLike<number>): number {
  const { V, dim: d } = w.cfg;
  const tr = trace(w, ids);
  const z = new Float64Array(V);
  let loss = 0;
  for (let t = 0; t < ids.length; t++) {
    scoresOf(w, tr.z, t * d, z);
    let max = -Infinity;
    for (let v = 0; v < V; v++) if (z[v] > max) max = z[v];
    let sum = 0;
    for (let v = 0; v < V; v++) sum += Math.exp(z[v] - max);
    loss += max + Math.log(sum) - z[targets[t]];
  }
  return loss;
}

// =====================================================================
// AdamW, the step size, clipping
// =====================================================================
export interface Optim {
  lr: number;
  betas: [number, number];
  weightDecay: number;
}

/** AdamW as torch.optim.AdamW computes it (single-tensor), ε = 1e-8: decay first, then the Adam step. */
export class AdamW {
  private readonly m = new Map<string, Float64Array>();
  private readonly v = new Map<string, Float64Array>();
  t = 0;
  readonly o: Optim;

  constructor(o: Optim) {
    this.o = o;
  }

  step(w: Weights, g: Weights, lr: number): void {
    this.t++;
    const [b1, b2] = this.o.betas;
    const w1 = 1 - b1;
    const w2 = 1 - b2;
    const stepSize = lr / (1 - b1 ** this.t);
    const root2 = Math.sqrt(1 - b2 ** this.t);
    const gp = params(g);
    params(w).forEach((p, k) => {
      const grad = gp[k].data;
      let m = this.m.get(p.name);
      let v = this.v.get(p.name);
      if (!m || !v) {
        m = new Float64Array(p.data.length);
        v = new Float64Array(p.data.length);
        this.m.set(p.name, m);
        this.v.set(p.name, v);
      }
      const decay = p.decay ? 1 - lr * this.o.weightDecay : 1;
      const x = p.data;
      for (let i = 0; i < x.length; i++) {
        if (p.decay) x[i] *= decay;
        const gi = grad[i];
        m[i] += (gi - m[i]) * w1;
        v[i] = v[i] * b2 + w2 * gi * gi;
        x[i] -= (stepSize * m[i]) / (Math.sqrt(v[i]) / root2 + 1e-8);
      }
    });
  }
}

/** torch.nn.utils.clip_grad_norm_: if the norm of all gradients is above `max`, they are scaled down to it. */
export function clipGradients(g: Weights, max = 1): number {
  const ps = params(g);
  let total = 0;
  for (const p of ps) {
    let s = 0;
    for (const x of p.data) s += x * x;
    total += s;
  }
  const norm = Math.sqrt(total);
  const coef = Math.min(1, max / (norm + 1e-6));
  if (coef < 1) for (const p of ps) for (let i = 0; i < p.data.length; i++) p.data[i] *= coef;
  return norm;
}

/** The step size at a step: warm-up, then a cosine down to a tenth (lr_at() in Python). */
export function lrAt(step: number, lr: number, warmup: number, steps: number): number {
  if (step < warmup) return (lr * (step + 1)) / warmup;
  const q = (step - warmup) / Math.max(1, steps - warmup);
  return lr * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * q)));
}
