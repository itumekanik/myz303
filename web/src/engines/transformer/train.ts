/**
 * Training as Transformer_Corpus.py trains: train() on windows of a stream of tokens (AdamW, warm-up and cosine,
 * clipping at 1, the step with the lowest validation loss kept), and train_toy(), the copying toy (Adam with a
 * constant step, no clipping). The same random numbers as Python: the first weights, the windows, the toy's
 * sequences. Each step is a generator step, so the page keeps drawing (runSliced in engines/run.ts).
 */
import { Rand, shuffled } from "../rand.ts";
import {
  AdamW,
  clipGradients,
  copyWeights,
  initWeights,
  lrAt,
  sequenceGrad,
  sequenceLoss,
  zeroGrads,
  type Config,
  type Weights,
} from "./gpt.ts";

/** SETTINGS of Transformer_Corpus.py (Python's names in brackets where they differ). */
export interface Settings {
  merges: number;
  layers: number;
  dim: number;
  heads: number;
  context: number;
  ffn: number;
  positions: "sin" | "learned" | "none";
  scale: boolean;
  norm: "pre" | "post" | "none";
  residual: boolean;
  attention: boolean;
  causal: boolean;
  tied: boolean;
  /** [init_tokens], [init_positions] */
  initTokens: number;
  initPositions: number;
  dropout: number;
  steps: number;
  batch: number;
  lr: number;
  warmup: number;
  /** [weight_decay] */
  weightDecay: number;
  /** [eval_every] */
  evalEvery: number;
  seed: number;
  branches: string[];
}

/** AdamW's two averages (BETAS in Python). */
export const BETAS: [number, number] = [0.9, 0.99];

/** Python's settings as the engine names them. */
export function settingsOf(py: Record<string, unknown>): Settings {
  return {
    merges: py.merges as number,
    layers: py.layers as number,
    dim: py.dim as number,
    heads: py.heads as number,
    context: py.context as number,
    ffn: py.ffn as number,
    positions: py.positions as Settings["positions"],
    scale: py.scale as boolean,
    norm: py.norm as Settings["norm"],
    residual: py.residual as boolean,
    attention: py.attention as boolean,
    causal: (py.causal ?? true) as boolean,
    tied: (py.tied ?? true) as boolean,
    initTokens: (py.init_tokens ?? 0.02) as number,
    initPositions: (py.init_positions ?? 0.02) as number,
    dropout: py.dropout as number,
    steps: py.steps as number,
    batch: py.batch as number,
    lr: py.lr as number,
    warmup: py.warmup as number,
    weightDecay: py.weight_decay as number,
    evalEvery: py.eval_every as number,
    seed: py.seed as number,
    branches: [...((py.branches as string[]) ?? [])],
  };
}

export const configOf = (s: Settings, V: number): Config => ({
  V,
  dim: s.dim,
  heads: s.heads,
  layers: s.layers,
  context: s.context,
  ffn: s.ffn,
  positions: s.positions,
  scale: s.scale,
  norm: s.norm,
  residual: s.residual,
  attention: s.attention,
  causal: s.causal,
  tied: s.tied,
  initTokens: s.initTokens,
  initPositions: s.initPositions,
});

/** The mean loss over windows of `context` tokens laid end to end (evaluate() in Python), and the tokens counted. */
export function* evaluateSteps(w: Weights, src: ArrayLike<number>): Generator<number, { loss: number; tokens: number }> {
  const L = w.cfg.context;
  const n = Math.floor((src.length - 1) / L);
  if (n <= 0) return { loss: NaN, tokens: 0 };
  let total = 0;
  for (let a = 0; a < n; a++) {
    const x = Array.prototype.slice.call(src, a * L, a * L + L) as number[];
    const y = Array.prototype.slice.call(src, a * L + 1, a * L + L + 1) as number[];
    total += sequenceLoss(w, x, y);
    yield (a + 1) / n;
  }
  return { loss: total / (n * L), tokens: n * L };
}

export function evaluate(w: Weights, src: ArrayLike<number>): { loss: number; tokens: number } {
  const gen = evaluateSteps(w, src);
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}

/** n windows from random places (windows() in Python): the inputs and, one token later, the targets. */
export function windows(src: ArrayLike<number>, n: number, context: number, rand: Rand): { x: number[][]; y: number[][] } {
  const x: number[][] = [];
  const y: number[][] = [];
  for (let k = 0; k < n; k++) {
    const i = Math.floor(rand.uniform() * (src.length - context));
    x.push(Array.prototype.slice.call(src, i, i + context) as number[]);
    y.push(Array.prototype.slice.call(src, i + 1, i + context + 1) as number[]);
  }
  return { x, y };
}

export interface HistoryRow {
  step: number;
  /** the mean training loss since the last row (NaN at step 0) */
  train: number;
  valid: number;
}

/** train() of Transformer_Corpus.py on token streams (dropout must be 0: the page has none). */
export class Trainer {
  readonly s: Settings;
  readonly w: Weights;
  readonly rand: Rand;
  readonly history: HistoryRow[] = [];
  best: { step: number; score: number; w: Weights } | null = null;
  private readonly adam: AdamW;
  private running: number[] = [];
  readonly train: ArrayLike<number>;
  readonly valid: ArrayLike<number>;
  step = 0;

  constructor(s: Settings, V: number, train: ArrayLike<number>, valid: ArrayLike<number>) {
    if (s.dropout !== 0) throw new Error("the page trains without dropout");
    this.s = s;
    this.train = train;
    this.valid = valid;
    this.rand = new Rand(s.seed);
    this.w = initWeights(configOf(s, V), this.rand);
    this.adam = new AdamW({ lr: s.lr, betas: BETAS, weightDecay: s.weightDecay });
  }

  /** Runs the training to its end; yields after every sequence. */
  *run(): Generator<number, void> {
    const { s, w } = this;
    for (; this.step <= s.steps; this.step++) {
      const step = this.step;
      if (step % s.evalEvery === 0 || step === s.steps) {
        let valid = NaN;
        const checked = this.valid.length > s.context;
        if (checked) valid = yield* evalInline(w, this.valid);
        const mean = this.running.length ? this.running.reduce((a, b) => a + b, 0) / this.running.length : NaN;
        this.history.push({ step, train: mean, valid });
        this.running = [];
        const score = checked ? (Number.isFinite(valid) ? valid : Infinity) : -step; // no validation: the last step
        if (!this.best || score < this.best.score) this.best = { step, score, w: copyWeights(w) };
      }
      if (step === s.steps) break;
      const lr = lrAt(step, s.lr, s.warmup, s.steps);
      const { x, y } = windows(this.train, s.batch, s.context, this.rand);
      const g = zeroGrads(w);
      const weight = 1 / (s.batch * s.context);
      let loss = 0;
      for (let b = 0; b < x.length; b++) {
        loss += sequenceGrad(w, x[b], y[b], weight, g);
        yield step;
      }
      if (!Number.isFinite(loss)) throw new Error(`the loss stopped being a number at step ${step}: the training diverged`);
      clipGradients(g, 1);
      this.adam.step(w, g, lr);
      this.running.push(loss * weight);
    }
  }
}

function* evalInline(w: Weights, src: ArrayLike<number>): Generator<number, number> {
  const r = yield* evaluateSteps(w, src);
  return r.loss;
}

// =====================================================================
// The copying toy
// =====================================================================
export interface Toy {
  symbols: number;
  half: number;
  layers: number;
  dim: number;
  heads: number;
  steps: number;
  batch: number;
  lr: number;
  seed: number;
}

/** TOY in Python. */
export const TOY: Toy = { symbols: 24, half: 8, layers: 2, dim: 32, heads: 2, steps: 1500, batch: 32, lr: 5e-3, seed: 0 };

/** The GPT the toy trains (toy_settings() in Python): attention only, learned positions, an output matrix of its own. */
export function toyConfig(t: Toy): Config {
  return {
    V: t.symbols,
    dim: t.dim,
    heads: t.heads,
    layers: t.layers,
    context: 2 * t.half - 1,
    ffn: 0,
    positions: "learned",
    scale: false,
    norm: "pre",
    residual: true,
    attention: true,
    causal: true,
    tied: false,
    initTokens: 1,
    initPositions: 0.1,
  };
}

/**
 * One sequence of the toy (toy_batch() in Python): random filler, then h different symbols (3 ≤ h ≤ half) and the
 * same h again. mask marks the targets a copy can predict: the repeat after its first symbol.
 */
export function toySequence(t: Toy, rand: Rand): { x: Int32Array; mask: Uint8Array; h: number; filler: number } {
  const L = 2 * t.half;
  const h = 3 + Math.floor(rand.uniform() * (t.half - 2));
  const seg = shuffled(t.symbols, rand).subarray(0, h);
  const f = L - 2 * h;
  const x = new Int32Array(L);
  for (let i = 0; i < f; i++) x[i] = Math.floor(rand.uniform() * t.symbols);
  x.set(seg, f);
  x.set(seg, f + h);
  const mask = new Uint8Array(L - 1);
  for (let i = f + h; i < L - 1; i++) mask[i] = 1;
  return { x, mask, h, filler: f };
}

export interface ToyRow {
  step: number;
  /** the mean loss and the share right on the copyable targets of the step's batch */
  loss: number;
  right: number;
}

/** train_toy() in Python. */
export class ToyTrainer {
  readonly t: Toy;
  readonly w: Weights;
  readonly rand: Rand;
  readonly curve: ToyRow[] = [];
  private readonly adam: AdamW;
  step = 0;

  constructor(t: Toy) {
    this.t = t;
    this.rand = new Rand(t.seed);
    this.w = initWeights(toyConfig(t), this.rand);
    this.adam = new AdamW({ lr: t.lr, betas: BETAS, weightDecay: 0 });
  }

  /** Runs `count` more steps (all that are left if not given); yields after every sequence. */
  *run(count = Infinity): Generator<number, void> {
    const { t, w } = this;
    const L = 2 * t.half - 1;
    const right = new Uint8Array(L);
    for (let k = 0; k < count && this.step < t.steps; k++, this.step++) {
      const batch = Array.from({ length: t.batch }, () => toySequence(t, this.rand));
      const g = zeroGrads(w);
      const weight = 1 / (t.batch * L);
      let masked = 0;
      let lossOn = 0;
      let rightOn = 0;
      for (const { x, mask } of batch) {
        const ids = x.subarray(0, L);
        const targets = x.subarray(1);
        const each = new Float64Array(L);
        sequenceGrad(w, ids, targets, weight, g, right, each);
        for (let i = 0; i < L; i++)
          if (mask[i]) {
            masked++;
            lossOn += each[i];
            rightOn += right[i];
          }
        yield this.step;
      }
      if (this.step % 50 === 0 || this.step === t.steps - 1)
        this.curve.push({ step: this.step, loss: lossOn / masked, right: rightOn / masked });
      this.adam.step(w, g, t.lr);
    }
  }
}
