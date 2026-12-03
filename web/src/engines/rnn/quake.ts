/**
 * Synthetic earthquakes and the response of a one-storey building (chapter 5, recurrent networks).
 *
 * The same algorithm as RNN_Earthquake.py, number for number (tests/unit/rnn.test.ts compares them):
 * - a 32-bit generator (mulberry32), so record 17 of the test set is the same record on the page and in Python;
 * - Kanai–Tajimi filtered white noise times an envelope, scaled to a peak ground acceleration (PGA);
 * - one Newmark solver (average acceleration) for the soil layer and for the building, elastic or bilinear;
 * - the network sees 50 Hz: every block of 4 solver samples (200 Hz) is averaged.
 * Only the last digits differ between the two languages (Math.log and Math.cos round a little differently).
 */

/** m/s² */
export const G = 9.81;
/** s, the solver's step (200 Hz) */
export const DT_SIM = 0.005;
export const SUB = 4;
/** s, what the network sees (50 Hz) */
export const DT = DT_SIM * SUB;
/** s, every record */
export const DURATION = 20;
export const N_SIM = 4000;
export const N = 1000;

/** Record i of a set uses the seed BASE + i. */
export const SEEDS = { train: 1000, val: 2000, test: 3000, strong: 4000 } as const;
export type Split = keyof typeof SEEDS;
/** The PGA range of a set, in g: the strong set is stronger than anything in training. */
export const PGA: Record<Split, [number, number]> = { train: [0.05, 0.4], val: [0.05, 0.4], test: [0.05, 0.4], strong: [0.6, 0.8] };

/** mulberry32: a small 32-bit generator that gives the same numbers in TypeScript and Python. */
export class Rand {
  private a: number;

  constructor(seed: number) {
    this.a = seed | 0;
  }

  uniform(): number {
    this.a = (this.a + 0x6d2b79f5) | 0;
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  between(lo: number, hi: number): number {
    return lo + (hi - lo) * this.uniform();
  }

  /** Box–Muller (the cosine half): a standard normal number. */
  gauss(): number {
    const u1 = this.uniform();
    const u2 = this.uniform();
    return Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2);
  }
}

/** A one-storey building. */
export interface Building {
  /** s, natural period of the undamaged building */
  T: number;
  /** damping ratio */
  zeta: number;
  /** yield strength as a fraction of the weight (Infinity: always elastic) */
  cy: number;
  /** stiffness after yielding as a fraction of the initial stiffness */
  alpha: number;
  /** lost fraction of the stiffness (0: undamaged) */
  damage: number;
}

/** The chapter's building: T = 0.6 s, 5 % damping. */
export const ELASTIC: Building = { T: 0.6, zeta: 0.05, cy: Infinity, alpha: 0, damage: 0 };
/** The same building when it can yield: at 20 % of its weight, then 10 % of its stiffness is left. */
export const YIELDING: Building = { T: 0.6, zeta: 0.05, cy: 0.2, alpha: 0.1, damage: 0 };

/** cm, the roof displacement at which a building starts to yield. */
export const yieldDisplacement = (b: Building): number => ((b.cy * G) / ((2 * Math.PI) / b.T) ** 2 / (1 - b.damage)) * 100;

/**
 * u'' + 2ζω u' + f(u) = p per unit mass, from rest, with average-acceleration Newmark and Newton iterations.
 * The spring is bilinear: a linear part αk·u and an elastic–perfectly plastic part (1 − α)k(u − up) that yields
 * at (1 − α)fy, so the whole spring yields at u = fy / k and then stiffens by αk (fy = Infinity: elastic).
 */
export function newmark(
  p: ArrayLike<number>,
  omega: number,
  zeta: number,
  dt: number,
  fy = Infinity,
  alpha = 0,
): { u: Float64Array; v: Float64Array } {
  const k = omega * omega;
  const k2 = (1 - alpha) * k;
  const fy2 = (1 - alpha) * fy;
  const k1 = alpha * k;
  const c = 2 * zeta * omega;
  const a0 = 4 / (dt * dt) + (2 * c) / dt;
  const n = p.length;
  const us = new Float64Array(n);
  const vs = new Float64Array(n);
  let u = 0;
  let v = 0;
  let up = 0;
  let a = p[0];
  for (let i = 1; i < n; i++) {
    const rhs = p[i] + (4 / dt + c) * v + a;
    let du = 0;
    for (let it = 0; it < 20; it++) {
      const trial = k2 * (u + du - up);
      let f: number;
      let kt: number;
      if (trial > fy2) {
        f = fy2;
        kt = 0;
      } else if (trial < -fy2) {
        f = -fy2;
        kt = 0;
      } else {
        f = trial;
        kt = k2;
      }
      f += k1 * (u + du);
      kt += k1;
      const step = (a0 * du + f - rhs) / (a0 + kt);
      du -= step;
      if (Math.abs(step) <= 1e-14) break;
    }
    const trial = k2 * (u + du - up);
    if (trial > fy2) up = u + du - fy2 / k2;
    else if (trial < -fy2) up = u + du + fy2 / k2;
    const vNew = (2 / dt) * du - v;
    a = (4 / (dt * dt)) * du - (4 / dt) * v - a;
    v = vNew;
    u += du;
    us[i] = u;
    vs[i] = v;
  }
  return { u: us, v: vs };
}

/** 200 Hz → 50 Hz: the mean of every block of 4 samples. */
export function downsample(x: ArrayLike<number>): Float64Array {
  const out = new Float64Array(x.length / SUB);
  for (let j = 0, o = 0; j < x.length; j += SUB, o++) out[o] = (x[j] + x[j + 1] + x[j + 2] + x[j + 3]) / 4;
  return out;
}

/** A synthetic record and the numbers drawn for it. */
export interface Motion {
  seed: number;
  /** Hz, the soil layer's frequency */
  fg: number;
  /** the soil layer's damping */
  zg: number;
  /** s, end of the rise */
  t1: number;
  /** s, end of the strong part */
  t2: number;
  /** g, peak ground acceleration (of the 50 Hz record) */
  pga: number;
  /** m/s², 200 Hz: what the building feels */
  acc: Float64Array;
  /** g, 50 Hz: what the network sees */
  x: Float64Array;
}

/** A Kanai–Tajimi record: a soil layer is an oscillator driven by white noise, and the ground moves with it. */
export function groundMotion(seed: number, pgaLo = 0.05, pgaHi = 0.4): Motion {
  const r = new Rand(seed);
  const fg = r.between(1.5, 4.0);
  const zg = r.between(0.4, 0.7);
  const t1 = r.between(1.0, 3.0);
  const t2 = r.between(6.0, 12.0);
  const pga = r.between(pgaLo, pgaHi);
  const w = new Float64Array(N_SIM);
  for (let i = 0; i < N_SIM; i++) w[i] = -r.gauss();
  const wg = 2 * Math.PI * fg;
  const soil = newmark(w, wg, zg, DT_SIM);
  const acc = new Float64Array(N_SIM);
  for (let i = 0; i < N_SIM; i++) {
    const t = i * DT_SIM;
    const s = t / t1;
    const env = t < t1 ? s * s : t < t2 ? 1.0 : Math.exp(-0.4 * (t - t2));
    acc[i] = -(2 * zg * wg * soil.v[i] + wg * wg * soil.u[i]) * env;
  }
  const a50 = downsample(acc);
  let peak = 0;
  for (const v of a50) peak = Math.max(peak, Math.abs(v));
  const scale = (pga * G) / peak;
  for (let i = 0; i < N_SIM; i++) acc[i] *= scale;
  const x = a50.map((v) => (v * scale) / G);
  return { seed, fg, zg, t1, t2, pga, acc, x };
}

/** cm, 50 Hz: the roof displacement (relative to the ground) under a record's ground acceleration. */
export function response(acc: ArrayLike<number>, b: Building): Float64Array {
  const omega = ((2 * Math.PI) / b.T) * Math.sqrt(1 - b.damage);
  const p = new Float64Array(acc.length);
  for (let i = 0; i < acc.length; i++) p[i] = -acc[i];
  const { u } = newmark(p, omega, b.zeta, DT_SIM, b.cy * G, b.alpha);
  return downsample(u).map((v) => v * 100);
}

/** The roof's displacement (cm) and velocity (cm/s) at 50 Hz: the building's whole state, step by step. */
export function responseState(acc: ArrayLike<number>, b: Building): { u: Float64Array; v: Float64Array } {
  const omega = ((2 * Math.PI) / b.T) * Math.sqrt(1 - b.damage);
  const p = new Float64Array(acc.length);
  for (let i = 0; i < acc.length; i++) p[i] = -acc[i];
  const { u, v } = newmark(p, omega, b.zeta, DT_SIM, b.cy * G, b.alpha);
  return { u: downsample(u).map((x) => x * 100), v: downsample(v).map((x) => x * 100) };
}

/** One record of a set: the ground acceleration the network sees (g) and the true roof displacement (cm). */
export interface Sample {
  split: Split;
  index: number;
  motion: Motion;
  x: Float64Array;
  y: Float64Array;
}

export function sample(split: Split, index: number, b: Building): Sample {
  const [lo, hi] = PGA[split];
  const motion = groundMotion(SEEDS[split] + index, lo, hi);
  return { split, index, motion, x: motion.x, y: response(motion.acc, b) };
}

/** The first seed of the records that belong to no set: far above the sets' seeds (1000 … 4049). */
export const FREE_SEEDS = 100_000;

/**
 * A record of no set, from a seed of its own and a chosen PGA. Every other number is drawn from the seed as in
 * the sets, so the same seed with another PGA is the same earthquake, scaled. In RNN_Earthquake.py:
 * ground_motion(seed, pga, pga).
 */
export function freeSample(seed: number, pga: number, b: Building): Pick<Sample, "motion" | "x" | "y"> {
  const motion = groundMotion(seed, pga, pga);
  return { motion, x: motion.x, y: response(motion.acc, b) };
}

/** The first n records of a set. */
export const samples = (split: Split, n: number, b: Building): Sample[] => Array.from({ length: n }, (_, i) => sample(split, i, b));
