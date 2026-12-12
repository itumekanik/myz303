/**
 * Chapter 5: the computations behind the demos, the Math widgets and the Practice answers, without any page:
 * they use only the engine (engines/rnn), so the unit tests run them in Node and check the numbers the pages show.
 */
import { forward, predict, X_SCALE, type Model } from "../../engines/rnn/cells.ts";
import { nrmse } from "../../engines/rnn/metrics.ts";
import { DT, Rand, sample, type Building } from "../../engines/rnn/quake.ts";

/** The record the demos show: test record 17 (PGA 0.32 g). */
export const MAIN_RECORD = 17;

/** Window lengths (samples) of the MLP the Theory tab compares with: 0.02 s … 5 s. */
export const WINDOWS = [1, 10, 25, 50, 100, 150, 250];

/** Maximise the displacement contrast at similar accelerations, with room for both marks on a phone. */
export function sameInputMoments(x: ArrayLike<number>, y: ArrayLike<number>): [number, number] | null {
  let best: [number, number] | null = null;
  let gap = 0;
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  const minimum = Math.min(0.08, peak / 4);
  for (let i = 0; i < x.length; i++) {
    if (Math.abs(x[i]) < minimum) continue;
    for (let j = i + Math.ceil(1.2 / DT); j < x.length; j++) {
      if (Math.abs(x[i] - x[j]) > 0.004) continue;
      const d = Math.abs(y[i] - y[j]);
      if (d > gap) {
        gap = d;
        best = [i, j];
      }
    }
  }
  return best;
}

/** A small RNN with three hidden neurons and hand-picked weights, for the step-by-step demo. */
export const TOY = {
  W: [
    [0.5, -0.3, 0.2],
    [0.4, 0.6, 0],
    [-0.2, 0.1, 0.7],
  ],
  U: [1.0, -0.8, 0.5],
  b: [0, 0.1, -0.1],
  V: [1.2, -0.7, 0.9],
  x: [0, 1, 0.5, -0.5, 0, 0, 0, 0],
};

/** h_t of the toy RNN for every step (h_0 = 0). */
export function toySteps(inputs: readonly number[] = TOY.x): number[][] {
  const hs = [[0, 0, 0]];
  for (const xt of inputs) {
    const prev = hs[hs.length - 1];
    hs.push(TOY.W.map((row, i) => Math.tanh(row.reduce((s, w, k) => s + w * prev[k], 0) + TOY.U[i] * xt + TOY.b[i])));
  }
  return hs;
}

/** The toy RNN's output at every step: y_t = V h_t. */
export const toyOutputs = (states = toySteps()): number[] => states.slice(1).map((hh) => TOY.V.reduce((s, v, i) => s + v * hh[i], 0));

/** A_d = e^{AΔt} and B_d = A⁻¹(A_d − I)B for u'' + 2ζωu' + ω²u = −a (state [u, u']), exactly (ζ < 1). */
export function discreteBuilding(T0: number, zeta: number, dt = DT): { Ad: number[][]; Bd: number[] } {
  const w = (2 * Math.PI) / T0;
  const wd = w * Math.sqrt(1 - zeta * zeta);
  const e = Math.exp(-zeta * w * dt);
  const c = Math.cos(wd * dt);
  const s = Math.sin(wd * dt);
  const Ad = [
    [e * (c + ((zeta * w) / wd) * s), (e * s) / wd],
    [(-e * w * w * s) / wd, e * (c - ((zeta * w) / wd) * s)],
  ];
  // A⁻¹ = [[−2ζ/ω, −1/ω²], [1, 0]], B = [0, −1]
  const MB = [-Ad[0][1], -(Ad[1][1] - 1)];
  const Bd = [((-2 * zeta) / w) * MB[0] - MB[1] / (w * w), MB[0]];
  return { Ad, Bd };
}

/** A record with measurement noise on both sensors: level × the record's RMS, from a seeded generator. */
export function noisy(v: ArrayLike<number>, level: number, seed: number): Float64Array {
  if (!level) return Float64Array.from(v);
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  const rms = Math.sqrt(s / v.length);
  const r = new Rand(seed);
  return Float64Array.from(v, (x) => x + level * rms * r.gauss());
}

/** The errors of a model on n records of a building, with noise: the alarm's raw material. */
export function alarmErrors(m: Model, split: "val" | "test", n: number, b: Building, noise: number): number[] {
  return Array.from({ length: n }, (_, i) => {
    const s = sample(split, i, b);
    const x = noisy(s.x, noise, 10_000 + i);
    const y = noisy(s.y, noise, 20_000 + i);
    return nrmse(predict(m, x), y);
  });
}

/**
 * Backpropagation through time by hand, for an RNN with one neuron: h_t = tanh(w h_{t−1} + u x_t), ŷ_t = h_t,
 * L = (1/N) Σ (ŷ_t − y_t)². Returns every number of the forward and the backward pass, and the gradient of w
 * checked against a finite difference.
 */
export function scalarBptt(w: number, u = 1, x = [1, 0, 0], y = [0.5, 0.3, 0.1]) {
  const N = x.length;
  const run = (wv: number) => {
    const hs = [0];
    for (let t = 0; t < N; t++) hs.push(Math.tanh(wv * hs[t] + u * x[t]));
    return hs;
  };
  const loss = (wv: number) =>
    run(wv)
      .slice(1)
      .reduce((s, v, t) => s + (v - y[t]) ** 2, 0) / N;
  const h = run(w);
  const e = h.slice(1).map((v, t) => (2 * (v - y[t])) / N);
  // δ_t = ∂L/∂h_t: the output's own error plus what flows back from step t + 1
  const delta = new Array<number>(N).fill(0);
  for (let t = N - 1; t >= 0; t--) delta[t] = e[t] + (t + 1 < N ? w * (1 - h[t + 2] ** 2) * delta[t + 1] : 0);
  const parts = delta.map((d, t) => (1 - h[t + 1] ** 2) * d * h[t]);
  const grad = parts.reduce((a, b) => a + b, 0);
  const eps = 1e-6;
  const numeric = (loss(w + eps) - loss(w - eps)) / (2 * eps);
  return { h: h.slice(1), e, delta, parts, grad, numeric, loss: loss(w) };
}

/** How the trained LSTM's cells keep or forget, on one record: each cell's mean forget gate. */
export function forgetGates(m: Model, xg: ArrayLike<number>, lastSteps = 250): { all: number[]; last: number[]; bias: number[] } {
  const H = m.H;
  const tr = forward(
    m,
    Float64Array.from(xg, (v) => v / X_SCALE),
  );
  const all = new Array<number>(H).fill(0);
  const last = new Array<number>(H).fill(0);
  for (let t = 0; t < tr.steps; t++) {
    for (let i = 0; i < H; i++) {
      const f = tr.gates[t * 4 * H + H + i];
      all[i] += f / tr.steps;
      if (t >= tr.steps - lastSteps) last[i] += f / lastSteps;
    }
  }
  const bias = Array.from({ length: H }, (_, i) => m.p.bih[H + i] + m.p.bhh[H + i]);
  return { all, last, bias };
}
