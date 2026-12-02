/**
 * Training in the browser, with the recipe of RNN_Earthquake.py: the records of one building, mini-batches,
 * windows with the hidden state carried from one to the next (truncated BPTT), gradient clipping and Adam on
 * the mean squared error. An epoch is a generator that yields after every record, so the page keeps
 * drawing while it trains (runSliced).
 */
import {
  Adam,
  backward,
  clipNorm,
  createModel,
  forward,
  lastState,
  mseGrad,
  X_SCALE,
  Y_SCALE,
  zeroState,
  type Kind,
  type Model,
  type State,
} from "./cells.ts";
import { mean, nrmse, peakError, residual } from "./metrics.ts";
import { Rand, samples, type Building, type Sample } from "./quake.ts";

/** A record in the network's units: x / 0.1 g, y / 2 cm. */
export interface Scaled {
  x: Float64Array;
  y: Float64Array;
}

export const scaled = (s: { x: ArrayLike<number>; y: ArrayLike<number> }): Scaled => ({
  x: Float64Array.from(s.x, (v) => v / X_SCALE),
  y: Float64Array.from(s.y, (v) => v / Y_SCALE),
});

export interface TrainOptions {
  lr: number;
  batch: number;
  /** maximum gradient norm (0: no clipping) */
  clip: number;
  /** steps per window (0: the whole record) */
  window: number;
}

function shuffled(n: number, rand: Rand): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand.uniform() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** One pass over the training records; yields after every record (and window); returns the mean training loss. */
export function* trainEpoch(m: Model, opt: Adam, data: Scaled[], o: TrainOptions, rand: Rand): Generator<void, number> {
  const order = shuffled(data.length, rand);
  const grad = new Float64Array(m.params.length);
  let total = 0;
  let updates = 0;
  for (let b = 0; b < order.length; b += o.batch) {
    const batch = order.slice(b, b + o.batch);
    const steps = data[batch[0]].x.length;
    const L = o.window > 0 ? Math.min(o.window, steps) : steps;
    const states: State[] = batch.map(() => zeroState(m));
    for (let s = 0; s < steps; s += L) {
      const e = Math.min(steps, s + L);
      grad.fill(0);
      let loss = 0;
      for (let k = 0; k < batch.length; k++) {
        const r = data[batch[k]];
        const tr = forward(m, r.x, s, e, states[k]);
        const dy = new Float64Array(e - s);
        loss += mseGrad(tr.y, r.y, s, batch.length * (e - s), dy);
        backward(m, tr, r.x, s, dy, grad);
        states[k] = lastState(m, tr);
        yield;
      }
      if (o.clip > 0) clipNorm(grad, o.clip);
      opt.step(m.params, grad);
      total += loss;
      updates++;
    }
  }
  return total / updates;
}

/** How a model does on a set of records, in cm and as fractions. */
export interface Score {
  nrmse: number;
  peak: number;
  /** cm, mean |residual drift error| */
  residual: number;
}

export function* scoreSteps(m: Model, set: { x: ArrayLike<number>; y: ArrayLike<number> }[]): Generator<void, Score> {
  const n: number[] = [];
  const p: number[] = [];
  const r: number[] = [];
  for (const s of set) {
    const x = Float64Array.from(s.x, (v) => v / X_SCALE);
    const pred = forward(m, x).y.map((v) => v * Y_SCALE);
    n.push(nrmse(pred, s.y));
    p.push(peakError(pred, s.y));
    r.push(Math.abs(residual(pred) - residual(s.y)));
    yield;
  }
  return { nrmse: mean(n), peak: mean(p), residual: mean(r) };
}

/** Runs a generator to its end. */
export function finish<T>(gen: Generator<void, T>): T {
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}

const tick = (): Promise<void> =>
  new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
    channel.port2.postMessage(0);
  });

/**
 * Runs a generator in slices of about `budget` ms, letting the page draw in between (a message, not a timer:
 * timers are slowed down in background tabs). Returns null if shouldStop() turns true between two slices.
 */
export async function runSliced<T>(gen: Generator<void, T>, shouldStop: () => boolean = () => false, budget = 12): Promise<T | null> {
  let deadline = performance.now() + budget;
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
    if (performance.now() > deadline) {
      await tick();
      if (shouldStop()) return null;
      deadline = performance.now() + budget;
    }
  }
}

export interface TrainSetup {
  kind: Kind;
  H: number;
  building: Building;
  /** training records (validation: a quarter of them, at least 20) */
  records: number;
  options: TrainOptions;
  seed: number;
}

export interface EpochResult {
  epoch: number;
  /** mean training loss (scaled MSE) */
  loss: number;
  /** validation NRMSE */
  val: number;
  seconds: number;
}

/** A training run: its data, model, optimizer and history, one epoch at a time. */
export class Trainer {
  readonly setup: TrainSetup;
  readonly model: Model;
  readonly opt: Adam;
  readonly train: Sample[];
  readonly val: Sample[];
  readonly history: EpochResult[] = [];
  epoch = 0;
  private readonly data: Scaled[];
  private readonly rand: Rand;

  constructor(setup: TrainSetup) {
    this.setup = setup;
    this.model = createModel(setup.kind, setup.H, setup.seed);
    this.opt = new Adam(this.model.params.length, setup.options.lr);
    this.train = samples("train", setup.records, setup.building);
    this.val = samples("val", Math.max(20, Math.round(setup.records / 4)), setup.building);
    this.data = this.train.map(scaled);
    this.rand = new Rand(setup.seed + 1);
  }

  /**
   * The learning rate of epoch k (0, 1, …) of a run of `epochs` epochs: a cosine from lr down to lr/100, as
   * RNN_Earthquake.py does with PyTorch's CosineAnnealingLR. Every start (or "continue") is a new run.
   */
  cosine(k: number, epochs: number): void {
    const lr = this.setup.options.lr;
    this.opt.lr = lr / 100 + (lr - lr / 100) * 0.5 * (1 + Math.cos((Math.PI * k) / epochs));
  }

  *epochSteps(): Generator<void, EpochResult> {
    const started = performance.now();
    const loss = yield* trainEpoch(this.model, this.opt, this.data, this.setup.options, this.rand);
    const score = yield* scoreSteps(this.model, this.val);
    this.epoch++;
    const result = { epoch: this.epoch, loss, val: score.nrmse, seconds: (performance.now() - started) / 1000 };
    this.history.push(result);
    return result;
  }
}
