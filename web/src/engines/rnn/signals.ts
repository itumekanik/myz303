/**
 * What happens inside a cell, step by step, on a record: the gates, the inputs of the activations, the cell
 * and hidden states (the Inside tab and the Theory diagram draw them). One forward pass (cells.ts) gives the
 * states and the gates; the inputs of tanh and σ are computed again from the states, exactly.
 *
 * Also: one neuron's sums at one step (the numbers of its equations), the weights cut into their blocks, how
 * many activation inputs lie where the activation is flat (saturation), and, for the linear RNN, the 2 × 2
 * matrix that turns its two hidden neurons into the building's displacement and velocity.
 */
import { createModel, forward, X_SCALE, Y_SCALE, type Kind, type Model, type Parts } from "./cells.ts";
import { responseState, type Building, type Sample } from "./quake.ts";

/** The vectors a cell computes on its way, in its own order: GRU r, z, n; LSTM i, f, g, o. */
export const GATE_NAMES: Record<Kind, string[]> = { linear: [], rnn: [], gru: ["r", "z", "n"], lstm: ["i", "f", "g", "o"] };

/** Which activation takes each input: GRU's n and LSTM's g go through tanh, the other gates through σ. */
export const TANH_GATES = new Set(["n", "g"]);

export interface Signals {
  kind: Kind;
  H: number;
  steps: number;
  /** the network's input at every step: the ground acceleration / 0.1 g */
  x: Float64Array;
  /** the prediction, cm */
  y: Float64Array;
  /** (steps + 1) × H: the hidden state before the first step, then after every step */
  h: Float64Array;
  /** LSTM: (steps + 1) × H cell states, like h; empty for the other cells */
  c: Float64Array;
  /** steps × H for every gate, after its activation */
  gates: Record<string, Float64Array>;
  /** steps × H for every activation's input: "a" for the tanh RNN (h = tanh a), the gates' names otherwise */
  pre: Record<string, Float64Array>;
}

const sigmoid = (v: number): number => 1 / (1 + Math.exp(-v));

/** Row `row` of the recurrent matrix times a state (H values from `offset`). */
export function recurrentRow(m: Model, row: number, h: ArrayLike<number>, offset = 0): number {
  const { whh } = m.p;
  let s = 0;
  for (let k = 0; k < m.H; k++) s += whh[row * m.H + k] * h[offset + k];
  return s;
}

/** Runs a model on a record (ground acceleration in g) and keeps every signal inside it. */
export function signalsOf(m: Model, xg: ArrayLike<number>): Signals {
  const { kind, H } = m;
  const x = Float64Array.from(xg, (v) => v / X_SCALE);
  const tr = forward(m, x);
  const steps = tr.steps;
  const names = GATE_NAMES[kind];
  const G = names.length * H;
  const gates: Record<string, Float64Array> = {};
  const pre: Record<string, Float64Array> = {};
  for (const name of names) {
    gates[name] = new Float64Array(steps * H);
    pre[name] = new Float64Array(steps * H);
  }
  if (kind === "rnn") pre.a = new Float64Array(steps * H);
  const { wih, bih, bhh } = m.p;
  for (let t = 0; t < steps; t++) {
    const hp = t * H;
    if (kind === "rnn") {
      for (let i = 0; i < H; i++) pre.a[hp + i] = wih[i] * x[t] + bih[i] + bhh[i] + recurrentRow(m, i, tr.h, hp);
    } else if (kind === "gru" || kind === "lstm") {
      for (let g = 0; g < names.length; g++) {
        const name = names[g];
        for (let i = 0; i < H; i++) {
          const j = g * H + i;
          gates[name][hp + i] = tr.gates[t * G + j];
          const rec = bhh[j] + recurrentRow(m, j, tr.h, hp);
          // GRU's candidate n sees the recurrent part through the reset gate: r ⊙ (W_hn h + b_hn)
          pre[name][hp + i] = wih[j] * x[t] + bih[j] + (kind === "gru" && name === "n" ? tr.gates[t * G + i] * rec : rec);
        }
      }
    }
  }
  return { kind, H, steps, x, y: tr.y.map((v) => v * Y_SCALE), h: tr.h, c: tr.c, gates, pre };
}

/** The same structure with the weights a model starts from before training (PyTorch's random start). */
export const untrained = (kind: Kind, H: number): Model => createModel(kind, H, 0);

// ---------------------------------------------------------------------------------------------------------
// One neuron at one step: the numbers of its equations
// ---------------------------------------------------------------------------------------------------------

/** A gate of one neuron: its input's three parts, the input and the activation's output. */
export interface GatePart {
  /** U x: the input weight times this step's input */
  ux: number;
  /** the two biases together */
  b: number;
  /** the recurrent part: (W h)ᵢ (GRU's n: r · (W h + b_hn)ᵢ, then b holds only b_in) */
  wh: number;
  /** ux + b + wh */
  sum: number;
  value: number;
}

export interface NeuronStep {
  kind: Kind;
  /** the step (0 … steps − 1) and the neuron (0 … H − 1) */
  t: number;
  i: number;
  /** the input at this step (scaled) */
  x: number;
  /** this neuron's state before and after the step */
  hPrev: number;
  h: number;
  /** LSTM: the cell state before and after */
  cPrev?: number;
  c?: number;
  /** linear: W row × h and U x; tanh RNN: the one sum before tanh */
  parts?: GatePart;
  /** GRU r, z, n; LSTM i, f, g, o */
  gates?: Record<string, GatePart>;
  /** GRU: (W_hn h + b_hn)ᵢ, the recurrent part the reset gate scales */
  ghn?: number;
}

export function neuronAt(m: Model, s: Signals, t: number, i: number): NeuronStep {
  const { kind, H } = m;
  const { wih, bih, bhh } = m.p;
  const hp = t * H;
  const out: NeuronStep = { kind, t, i, x: s.x[t], hPrev: s.h[hp + i], h: s.h[hp + H + i] };
  if (kind === "linear") {
    const wh = recurrentRow(m, i, s.h, hp);
    const ux = wih[i] * s.x[t];
    out.parts = { ux, b: 0, wh, sum: ux + wh, value: ux + wh };
  } else if (kind === "rnn") {
    const ux = wih[i] * s.x[t];
    const b = bih[i] + bhh[i];
    const wh = recurrentRow(m, i, s.h, hp);
    out.parts = { ux, b, wh, sum: ux + b + wh, value: Math.tanh(ux + b + wh) };
  } else {
    out.gates = {};
    GATE_NAMES[kind].forEach((name, g) => {
      const j = g * H + i;
      const ux = wih[j] * s.x[t];
      let b = bih[j] + bhh[j];
      let wh = recurrentRow(m, j, s.h, hp);
      if (kind === "gru" && name === "n") {
        out.ghn = wh + bhh[j];
        wh = out.gates!.r.value * out.ghn;
        b = bih[j];
      }
      const sum = ux + b + wh;
      out.gates![name] = { ux, b, wh, sum, value: TANH_GATES.has(name) ? Math.tanh(sum) : sigmoid(sum) };
    });
    if (kind === "lstm") {
      out.cPrev = s.c[hp + i];
      out.c = s.c[hp + H + i];
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------
// The weights in their blocks
// ---------------------------------------------------------------------------------------------------------

export interface Block {
  /** what the block is called in PyTorch's terms: W_hi, b_ii …; the linear RNN's W, U, V, D */
  name: string;
  part: keyof Parts;
  /** the gate it belongs to ("" for the whole cell or the output layer) */
  gate: string;
  rows: number;
  cols: number;
  /** where it starts inside its part */
  offset: number;
}

/** Every block of weights, in the order of the parts; their sizes add up to the model's parameter count. */
export function paramBlocks(kind: Kind, H: number): Block[] {
  if (kind === "linear")
    return [
      { name: "U", part: "wih", gate: "", rows: H, cols: 1, offset: 0 },
      { name: "W", part: "whh", gate: "", rows: H, cols: H, offset: 0 },
      { name: "V", part: "wout", gate: "", rows: 1, cols: H, offset: 0 },
      { name: "D", part: "d", gate: "", rows: 1, cols: 1, offset: 0 },
    ];
  const names = kind === "rnn" ? [""] : GATE_NAMES[kind];
  const blocks: Block[] = [];
  names.forEach((gate, g) => {
    const tag = gate || "h";
    blocks.push({ name: `W_i${tag}`, part: "wih", gate, rows: H, cols: 1, offset: g * H });
    blocks.push({ name: `W_h${tag}`, part: "whh", gate, rows: H, cols: H, offset: g * H * H });
    blocks.push({ name: `b_i${tag}`, part: "bih", gate, rows: H, cols: 1, offset: g * H });
    blocks.push({ name: `b_h${tag}`, part: "bhh", gate, rows: H, cols: 1, offset: g * H });
  });
  blocks.push({ name: "V", part: "wout", gate: "", rows: 1, cols: H, offset: 0 });
  blocks.push({ name: "c", part: "bout", gate: "", rows: 1, cols: 1, offset: 0 });
  return blocks;
}

/** A block's values (rows × cols, row-major) out of a model's weights. */
export function blockValues(m: Model, b: Block): Float64Array {
  return m.p[b.part].slice(b.offset, b.offset + b.rows * b.cols);
}

// ---------------------------------------------------------------------------------------------------------
// Saturation
// ---------------------------------------------------------------------------------------------------------

/** Where an activation is flat: tanh′(2) = 0.07, σ′(4) = 0.018. A gradient through such a neuron fades. */
export const FLAT = { tanh: 2, sigma: 4 };

/** Every input of the cell's tanh and σ functions over a record, and the share that lies where they are flat. */
export function saturation(s: Signals): { tanh: Float64Array; sigma: Float64Array; tanhFlat: number; sigmaFlat: number } {
  const tanhParts: Float64Array[] = [];
  const sigmaParts: Float64Array[] = [];
  for (const [name, v] of Object.entries(s.pre)) (name === "a" || TANH_GATES.has(name) ? tanhParts : sigmaParts).push(v);
  // the LSTM's output goes through tanh(c) too
  if (s.kind === "lstm") tanhParts.push(s.c.subarray(s.H));
  const join = (list: Float64Array[]) => {
    const out = new Float64Array(list.reduce((n, v) => n + v.length, 0));
    let o = 0;
    for (const v of list) {
      out.set(v, o);
      o += v.length;
    }
    return out;
  };
  const tanh = join(tanhParts);
  const sigma = join(sigmaParts);
  const share = (v: Float64Array, limit: number) => (v.length ? v.filter((a) => Math.abs(a) > limit).length / v.length : 0);
  return { tanh, sigma, tanhFlat: share(tanh, FLAT.tanh), sigmaFlat: share(sigma, FLAT.sigma) };
}

// ---------------------------------------------------------------------------------------------------------
// The linear RNN's two neurons are the building's state
// ---------------------------------------------------------------------------------------------------------

/** Solves the n × n system A z = y (Gaussian elimination with partial pivoting; n is 3 here). */
function solve(A: number[][], y: number[]): number[] {
  const n = y.length;
  const a = A.map((row, i) => [...row, y[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j;
    [a[i], a[p]] = [a[p], a[i]];
    for (let j = i + 1; j < n; j++) {
      const f = a[j][i] / a[i][i];
      for (let k = i; k <= n; k++) a[j][k] -= f * a[i][k];
    }
  }
  const z = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = a[i][n];
    for (let k = i + 1; k < n; k++) s -= a[i][k] * z[k];
    z[i] = s / a[i][i];
  }
  return z;
}

/**
 * The matrix M (2 rows, 3 columns) that turns the linear RNN's hidden state into the roof's displacement (cm)
 * and velocity (cm/s): [u, v] ≈ M [h₁, h₂, x], by least squares over some records. The network learned the
 * building's state up to a change of coordinates; M undoes it. The third column takes the step's input: the
 * record is averaged over every 0.02 s step, so the velocity over a step and at its end differ by half a step
 * of acceleration (about 0.98 cm/s per 0.1 g, that is 0.1 g × 0.01 s), and the output has its D for the same reason.
 */
export function stateMap(m: Model, b: Building, records: Pick<Sample, "x" | "motion">[]): number[][] {
  if (m.kind !== "linear" || m.H !== 2) throw new Error("stateMap: the linear RNN with two neurons only");
  const A = [0, 1, 2].map(() => [0, 0, 0]);
  const ru = [0, 0, 0];
  const rv = [0, 0, 0];
  for (const rec of records) {
    const s = signalsOf(m, rec.x);
    const { u, v } = responseState(rec.motion.acc, b);
    for (let t = 0; t < s.steps; t++) {
      const f = [s.h[(t + 1) * 2], s.h[(t + 1) * 2 + 1], s.x[t]];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) A[i][j] += f[i] * f[j];
        ru[i] += f[i] * u[t];
        rv[i] += f[i] * v[t];
      }
    }
  }
  return [solve(A, ru), solve(A, rv)];
}

/** The displacement and velocity the linear RNN carries, step by step: M times [h₁, h₂, x]. */
export function decodeState(M: number[][], s: Signals): { u: Float64Array; v: Float64Array } {
  const u = new Float64Array(s.steps);
  const v = new Float64Array(s.steps);
  for (let t = 0; t < s.steps; t++) {
    const f = [s.h[(t + 1) * 2], s.h[(t + 1) * 2 + 1], s.x[t]];
    u[t] = M[0][0] * f[0] + M[0][1] * f[1] + M[0][2] * f[2];
    v[t] = M[1][0] * f[0] + M[1][1] * f[1] + M[1][2] * f[2];
  }
  return { u, v };
}
