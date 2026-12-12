/**
 * Recurrent networks with one input (the ground acceleration) and one output (the roof displacement),
 * laid out exactly as PyTorch stores them, so the weights RNN_Earthquake.py saves load as they are:
 *
 * - "linear": h_t = W h_{t−1} + U x_t,  y_t = V h_t + D x_t   (no activation: the building's own form);
 * - "rnn":    nn.RNN (tanh),  "gru": nn.GRU,  "lstm": nn.LSTM, each followed by nn.Linear(H, 1).
 *
 * Forward pass, backpropagation through time (BPTT), gradient clipping and Adam, in plain loops over
 * Float64Arrays: small enough to read, fast enough to train in a browser (tests/unit/rnn.test.ts checks
 * the gradients against finite differences and the outputs against PyTorch).
 */
import { Rand } from "./quake.ts";

export type Kind = "linear" | "rnn" | "gru" | "lstm";
export const KINDS: Kind[] = ["linear", "rnn", "gru", "lstm"];
/** Rows of the input and recurrent matrices per hidden neuron: GRU has 3 gates, LSTM 4. */
export const GATES: Record<Kind, number> = { linear: 1, rnn: 1, gru: 3, lstm: 4 };

/** The network sees the ground acceleration divided by 0.1 g and predicts the displacement divided by 2 cm. */
export const X_SCALE = 0.1;
export const Y_SCALE = 2;

/** The weights, as views into one array (Adam and gradient clipping see a single vector). */
export interface Parts {
  /** input weights, (G·H) × 1 (linear: U) */
  wih: Float64Array;
  /** recurrent weights, (G·H) × H, row-major (linear: W) */
  whh: Float64Array;
  bih: Float64Array;
  bhh: Float64Array;
  /** output weights, 1 × H (linear: V) */
  wout: Float64Array;
  bout: Float64Array;
  /** linear only: the direct input-to-output weight D */
  d: Float64Array;
}

const PART_ORDER: (keyof Parts)[] = ["wih", "whh", "bih", "bhh", "wout", "bout", "d"];

export function partSizes(kind: Kind, H: number): Record<keyof Parts, number> {
  if (kind === "linear") return { wih: H, whh: H * H, bih: 0, bhh: 0, wout: H, bout: 0, d: 1 };
  const g = GATES[kind] * H;
  return { wih: g, whh: g * H, bih: g, bhh: g, wout: H, bout: 1, d: 0 };
}

export const paramCount = (kind: Kind, H: number): number => Object.values(partSizes(kind, H)).reduce((a, b) => a + b, 0);

export function partsOf(flat: Float64Array, kind: Kind, H: number): Parts {
  const sizes = partSizes(kind, H);
  const parts = {} as Parts;
  let o = 0;
  for (const name of PART_ORDER) {
    parts[name] = flat.subarray(o, o + sizes[name]);
    o += sizes[name];
  }
  return parts;
}

export interface Model {
  kind: Kind;
  H: number;
  params: Float64Array;
  p: Parts;
}

/**
 * PyTorch's default start: every weight and bias uniform in ±1/√H, and, as in RNN_Earthquake.py, the LSTM's forget
 * gate open (its input bias 1, its recurrent bias 0). The linear model starts near W = 0.9 I.
 */
export function createModel(kind: Kind, H: number, seed = 0): Model {
  const params = new Float64Array(paramCount(kind, H));
  const p = partsOf(params, kind, H);
  const r = new Rand(seed);
  if (kind === "linear") {
    for (let i = 0; i < H; i++) for (let j = 0; j < H; j++) p.whh[i * H + j] = (i === j ? 0.9 : 0) + 0.01 * r.gauss();
    for (let i = 0; i < H; i++) p.wih[i] = 0.1 * r.gauss();
    for (let i = 0; i < H; i++) p.wout[i] = 0.1 * r.gauss();
  } else {
    const bound = 1 / Math.sqrt(H);
    for (let i = 0; i < params.length; i++) params[i] = r.between(-bound, bound);
    if (kind === "lstm") {
      // the gates are stacked i, f, g, o: the forget gate's biases are the second block of H
      for (let i = H; i < 2 * H; i++) {
        p.bih[i] = 1;
        p.bhh[i] = 0;
      }
    }
  }
  return { kind, H, params, p };
}

/** PyTorch's names for the parts (state_dict keys). */
export const TORCH_NAMES: Record<keyof Parts, string> = {
  wih: "rnn.weight_ih_l0",
  whh: "rnn.weight_hh_l0",
  bih: "rnn.bias_ih_l0",
  bhh: "rnn.bias_hh_l0",
  wout: "out.weight",
  bout: "out.bias",
  d: "D",
};
const LINEAR_NAMES: Partial<Record<keyof Parts, string>> = { wih: "U", whh: "W", wout: "V", d: "D" };

/** A model from a PyTorch state_dict (every tensor flattened row-major). */
export function modelFrom(kind: Kind, H: number, state: Record<string, ArrayLike<number>>): Model {
  const m = createModel(kind, H);
  const sizes = partSizes(kind, H);
  for (const name of PART_ORDER) {
    if (!sizes[name]) continue;
    const key = kind === "linear" ? LINEAR_NAMES[name]! : TORCH_NAMES[name];
    const values = state[key];
    if (!values || values.length !== sizes[name]) throw new Error(`${kind}: ${key} should have ${sizes[name]} numbers`);
    m.p[name].set(values);
  }
  return m;
}

export const cloneModel = (m: Model): Model => {
  const params = new Float64Array(m.params);
  return { kind: m.kind, H: m.H, params, p: partsOf(params, m.kind, m.H) };
};

const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));

/** The hidden state carried from one window to the next (c: LSTM only). */
export interface State {
  h: Float64Array;
  c: Float64Array;
}

export const zeroState = (m: Model): State => ({ h: new Float64Array(m.H), c: new Float64Array(m.kind === "lstm" ? m.H : 0) });

/** What a forward pass keeps: every step's hidden state (and the gates), for BPTT and for the pictures. */
export interface Trace {
  steps: number;
  /** (steps + 1) × H: h[0] is the state before the first step */
  h: Float64Array;
  /** LSTM: (steps + 1) × H cell states */
  c: Float64Array;
  /** steps × G·H gate values after their activation (GRU: r, z, n; LSTM: i, f, g, o) */
  gates: Float64Array;
  /** GRU: steps × H values of W_hn h + b_hn */
  ghn: Float64Array;
  /** steps outputs (scaled) */
  y: Float64Array;
}

/** Runs the network over x[start … end) (scaled inputs) from a state. */
export function forward(m: Model, x: ArrayLike<number>, start = 0, end = x.length, init?: State): Trace {
  const { kind, H } = m;
  const { wih, whh, bih, bhh, wout, bout, d } = m.p;
  const steps = end - start;
  const G = GATES[kind] * H;
  const h = new Float64Array((steps + 1) * H);
  const c = new Float64Array(kind === "lstm" ? (steps + 1) * H : 0);
  const gates = new Float64Array(kind === "gru" || kind === "lstm" ? steps * G : 0);
  const ghn = new Float64Array(kind === "gru" ? steps * H : 0);
  const y = new Float64Array(steps);
  if (init) {
    h.set(init.h);
    if (kind === "lstm") c.set(init.c);
  }
  const a = new Float64Array(G);
  for (let t = 0; t < steps; t++) {
    const xt = x[start + t];
    const hp = t * H;
    const hn = hp + H;
    if (kind === "linear") {
      for (let i = 0; i < H; i++) {
        let s = wih[i] * xt;
        const row = i * H;
        for (let k = 0; k < H; k++) s += whh[row + k] * h[hp + k];
        h[hn + i] = s;
      }
    } else if (kind === "rnn") {
      for (let i = 0; i < H; i++) {
        let s = wih[i] * xt + bih[i] + bhh[i];
        const row = i * H;
        for (let k = 0; k < H; k++) s += whh[row + k] * h[hp + k];
        h[hn + i] = Math.tanh(s);
      }
    } else if (kind === "gru") {
      const go = t * G;
      for (let j = 0; j < G; j++) {
        let s = bhh[j];
        const row = j * H;
        for (let k = 0; k < H; k++) s += whh[row + k] * h[hp + k];
        a[j] = s; // the recurrent part, kept apart: n uses r ⊙ (W_hn h + b_hn)
      }
      for (let i = 0; i < H; i++) {
        const r = sigmoid(wih[i] * xt + bih[i] + a[i]);
        const z = sigmoid(wih[H + i] * xt + bih[H + i] + a[H + i]);
        const n = Math.tanh(wih[2 * H + i] * xt + bih[2 * H + i] + r * a[2 * H + i]);
        gates[go + i] = r;
        gates[go + H + i] = z;
        gates[go + 2 * H + i] = n;
        ghn[t * H + i] = a[2 * H + i];
        h[hn + i] = (1 - z) * n + z * h[hp + i];
      }
    } else {
      const go = t * G;
      for (let j = 0; j < G; j++) {
        let s = wih[j] * xt + bih[j] + bhh[j];
        const row = j * H;
        for (let k = 0; k < H; k++) s += whh[row + k] * h[hp + k];
        gates[go + j] = j >= 2 * H && j < 3 * H ? Math.tanh(s) : sigmoid(s);
      }
      for (let i = 0; i < H; i++) {
        const gi = gates[go + i];
        const gf = gates[go + H + i];
        const gg = gates[go + 2 * H + i];
        const gout = gates[go + 3 * H + i];
        const ct = gf * c[hp + i] + gi * gg;
        c[hn + i] = ct;
        h[hn + i] = gout * Math.tanh(ct);
      }
    }
    let out = kind === "linear" ? d[0] * xt : bout[0];
    for (let k = 0; k < H; k++) out += wout[k] * h[hn + k];
    y[t] = out;
  }
  return { steps, h, c, gates, ghn, y };
}

/** The state after the last step of a trace (to carry into the next window). */
export function lastState(m: Model, tr: Trace): State {
  const o = tr.steps * m.H;
  return { h: tr.h.slice(o, o + m.H), c: m.kind === "lstm" ? tr.c.slice(o, o + m.H) : new Float64Array(0) };
}

/**
 * Backpropagation through time over a trace: adds dLoss/dweights to grad (laid out like m.params), given
 * dy[t] = dLoss/dy_t. The gradient into the state before the first step is dropped (truncated BPTT).
 * hNorm / cNorm, when given, receive |dLoss/dh_t| and (LSTM) |dLoss/dc_t| at every step: how much of the
 * error reaches each step back in time.
 */
export function backward(
  m: Model,
  tr: Trace,
  x: ArrayLike<number>,
  start: number,
  dy: ArrayLike<number>,
  grad: Float64Array,
  hNorm?: Float64Array,
  cNorm?: Float64Array,
): void {
  const { kind, H } = m;
  const { whh, wout } = m.p;
  const g = partsOf(grad, kind, H);
  const G = GATES[kind] * H;
  const { h, c, gates, ghn } = tr;
  let dh = new Float64Array(H);
  let dhPrev = new Float64Array(H);
  const dc = new Float64Array(kind === "lstm" ? H : 0);
  const da = new Float64Array(G);
  const dgh = new Float64Array(G);
  for (let t = tr.steps - 1; t >= 0; t--) {
    const xt = x[start + t];
    const dyt = dy[t];
    const hp = t * H;
    const hn = hp + H;
    for (let k = 0; k < H; k++) {
      dh[k] += wout[k] * dyt;
      g.wout[k] += dyt * h[hn + k];
    }
    if (kind === "linear") g.d[0] += dyt * xt;
    else g.bout[0] += dyt;
    if (hNorm) {
      let s = 0;
      for (let k = 0; k < H; k++) s += dh[k] * dh[k];
      hNorm[t] = Math.sqrt(s);
    }
    dhPrev.fill(0);
    if (kind === "linear") {
      for (let i = 0; i < H; i++) {
        const di = dh[i];
        g.wih[i] += di * xt;
        const row = i * H;
        for (let k = 0; k < H; k++) {
          g.whh[row + k] += di * h[hp + k];
          dhPrev[k] += whh[row + k] * di;
        }
      }
    } else if (kind === "rnn") {
      for (let i = 0; i < H; i++) {
        const hi = h[hn + i];
        const di = dh[i] * (1 - hi * hi);
        g.wih[i] += di * xt;
        g.bih[i] += di;
        g.bhh[i] += di;
        const row = i * H;
        for (let k = 0; k < H; k++) {
          g.whh[row + k] += di * h[hp + k];
          dhPrev[k] += whh[row + k] * di;
        }
      }
    } else if (kind === "gru") {
      const go = t * G;
      for (let i = 0; i < H; i++) {
        const r = gates[go + i];
        const z = gates[go + H + i];
        const n = gates[go + 2 * H + i];
        const dn = dh[i] * (1 - z);
        const dz = dh[i] * (h[hp + i] - n);
        dhPrev[i] += dh[i] * z;
        const dan = dn * (1 - n * n);
        const dr = dan * ghn[t * H + i];
        const dar = dr * r * (1 - r);
        const daz = dz * z * (1 - z);
        da[i] = dar;
        da[H + i] = daz;
        da[2 * H + i] = dan;
        dgh[i] = dar;
        dgh[H + i] = daz;
        dgh[2 * H + i] = dan * r;
      }
      for (let j = 0; j < G; j++) {
        g.wih[j] += da[j] * xt;
        g.bih[j] += da[j];
        const dj = dgh[j];
        g.bhh[j] += dj;
        const row = j * H;
        for (let k = 0; k < H; k++) {
          g.whh[row + k] += dj * h[hp + k];
          dhPrev[k] += whh[row + k] * dj;
        }
      }
    } else {
      const go = t * G;
      if (cNorm) {
        let s = 0;
        for (let k = 0; k < H; k++) {
          const tc = Math.tanh(c[hn + k]);
          const v = dc[k] + dh[k] * gates[go + 3 * H + k] * (1 - tc * tc);
          s += v * v;
        }
        cNorm[t] = Math.sqrt(s);
      }
      for (let i = 0; i < H; i++) {
        const gi = gates[go + i];
        const gf = gates[go + H + i];
        const gg = gates[go + 2 * H + i];
        const gout = gates[go + 3 * H + i];
        const tc = Math.tanh(c[hn + i]);
        const dct = dc[i] + dh[i] * gout * (1 - tc * tc);
        da[i] = dct * gg * gi * (1 - gi);
        da[H + i] = dct * c[hp + i] * gf * (1 - gf);
        da[2 * H + i] = dct * gi * (1 - gg * gg);
        da[3 * H + i] = dh[i] * tc * gout * (1 - gout);
        dc[i] = dct * gf;
      }
      for (let j = 0; j < G; j++) {
        const dj = da[j];
        g.wih[j] += dj * xt;
        g.bih[j] += dj;
        g.bhh[j] += dj;
        const row = j * H;
        for (let k = 0; k < H; k++) {
          g.whh[row + k] += dj * h[hp + k];
          dhPrev[k] += whh[row + k] * dj;
        }
      }
    }
    const swap = dh;
    dh = dhPrev;
    dhPrev = swap;
  }
}

/** Mean squared error over the steps of one window (scaled units) and its gradient, divided by `count`. */
export function mseGrad(pred: ArrayLike<number>, target: ArrayLike<number>, start: number, count: number, dy: Float64Array): number {
  let loss = 0;
  for (let t = 0; t < pred.length; t++) {
    const e = pred[t] - target[start + t];
    loss += e * e;
    dy[t] = (2 * e) / count;
  }
  return loss / count;
}

/** Scales the gradient down when its norm is above max (PyTorch's clip_grad_norm_); returns the norm before. */
export function clipNorm(grad: Float64Array, max: number): number {
  let s = 0;
  for (const v of grad) s += v * v;
  const norm = Math.sqrt(s);
  const coef = max / (norm + 1e-6);
  if (coef < 1) for (let i = 0; i < grad.length; i++) grad[i] *= coef;
  return norm;
}

/** Adam with PyTorch's defaults (β₁ = 0.9, β₂ = 0.999, ε = 1e-8). */
export class Adam {
  lr: number;
  t = 0;
  private m: Float64Array;
  private v: Float64Array;

  constructor(size: number, lr: number) {
    this.lr = lr;
    this.m = new Float64Array(size);
    this.v = new Float64Array(size);
  }

  clone(): Adam {
    const copy = new Adam(this.m.length, this.lr);
    copy.t = this.t;
    copy.m.set(this.m);
    copy.v.set(this.v);
    return copy;
  }

  step(params: Float64Array, grad: Float64Array): void {
    this.t++;
    const b1 = 0.9;
    const b2 = 0.999;
    const bc1 = 1 - b1 ** this.t;
    const bc2 = Math.sqrt(1 - b2 ** this.t);
    const stepSize = this.lr / bc1;
    for (let i = 0; i < params.length; i++) {
      const gi = grad[i];
      this.m[i] = b1 * this.m[i] + (1 - b1) * gi;
      this.v[i] = b2 * this.v[i] + (1 - b2) * gi * gi;
      params[i] -= (stepSize * this.m[i]) / (Math.sqrt(this.v[i]) / bc2 + 1e-8);
    }
  }
}

/** cm: the model's displacement for a record of ground acceleration in g. */
export function predict(m: Model, xg: ArrayLike<number>): Float64Array {
  const x = Float64Array.from(xg, (v) => v / X_SCALE);
  return forward(m, x).y.map((v) => v * Y_SCALE);
}

/**
 * How strongly the output at step `at` depends on the hidden state at every earlier step: |∂y_at/∂h_t|
 * (and |∂y_at/∂c_t| for an LSTM). The vanishing gradient, measured on a real record.
 */
export function gradientThroughTime(m: Model, xg: ArrayLike<number>, at: number): { h: Float64Array; c: Float64Array } {
  const x = Float64Array.from(xg, (v) => v / X_SCALE);
  const tr = forward(m, x, 0, at + 1);
  const dy = new Float64Array(at + 1);
  dy[at] = 1;
  const hNorm = new Float64Array(at + 1);
  const cNorm = new Float64Array(m.kind === "lstm" ? at + 1 : 0);
  backward(m, tr, x, 0, dy, new Float64Array(m.params.length), hNorm, m.kind === "lstm" ? cNorm : undefined);
  return { h: hNorm, c: cNorm };
}
