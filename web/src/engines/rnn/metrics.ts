/**
 * How good a prediction is, in the engineer's terms, and what a linear network's recurrent matrix says
 * about the building: its eigenvalues give the period and the damping ratio.
 */
import { DT } from "./quake.ts";

/** Root-mean-square error divided by the root-mean-square of the truth: 0 is perfect, 1 is as bad as predicting 0. */
export function nrmse(pred: ArrayLike<number>, truth: ArrayLike<number>): number {
  let e = 0;
  let s = 0;
  for (let i = 0; i < truth.length; i++) {
    e += (pred[i] - truth[i]) ** 2;
    s += truth[i] ** 2;
  }
  return Math.sqrt(e / truth.length) / Math.sqrt(s / truth.length);
}

const peakOf = (v: ArrayLike<number>): number => {
  let p = 0;
  for (let i = 0; i < v.length; i++) p = Math.max(p, Math.abs(v[i]));
  return p;
};

/** |peak of the prediction − peak of the truth| / peak of the truth (peaks of the absolute value). */
export const peakError = (pred: ArrayLike<number>, truth: ArrayLike<number>): number =>
  Math.abs(peakOf(pred) - peakOf(truth)) / peakOf(truth);

/** cm: the displacement left at the end of a record (the mean of the last second): a yielding building's permanent drift. */
export function residual(y: ArrayLike<number>): number {
  let s = 0;
  for (let i = y.length - 50; i < y.length; i++) s += y[i];
  return s / 50;
}

export const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;

/** numpy's default percentile: linear between the two closest ranks. */
export function percentile(values: number[], q: number): number {
  const s = [...values].sort((a, b) => a - b);
  const pos = (q / 100) * (s.length - 1);
  const lo = Math.floor(pos);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (pos - lo);
}

export interface Complex {
  re: number;
  im: number;
}

/** Roots of a real quadratic x² + bx + c. */
function quadratic(b: number, c: number): Complex[] {
  const disc = (b * b) / 4 - c;
  if (disc >= 0) {
    const s = Math.sqrt(disc);
    return [
      { re: -b / 2 + s, im: 0 },
      { re: -b / 2 - s, im: 0 },
    ];
  }
  const s = Math.sqrt(-disc);
  return [
    { re: -b / 2, im: s },
    { re: -b / 2, im: -s },
  ];
}

/** Eigenvalues of a 1 × 1, 2 × 2 or 3 × 3 matrix (row-major): the roots of its characteristic polynomial. */
export function eigenvalues(W: ArrayLike<number>, n: number): Complex[] {
  if (n === 1) return [{ re: W[0], im: 0 }];
  if (n === 2) return quadratic(-(W[0] + W[3]), W[0] * W[3] - W[1] * W[2]);
  if (n !== 3) throw new Error("eigenvalues: only up to 3 × 3");
  const [a, b, c, d, e, f, g, h, i] = Array.from(W);
  // λ³ − tr λ² + m λ − det = 0
  const tr = a + e + i;
  const m = a * e - b * d + a * i - c * g + e * i - f * h;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const p = (x: number) => ((x - tr) * x + m) * x - det;
  // one real root by bisection inside Cauchy's bound, then the quadratic that is left
  let lo = -(1 + Math.max(Math.abs(tr), Math.abs(m), Math.abs(det)));
  let hi = -lo;
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    if (p(lo) * p(mid) <= 0) hi = mid;
    else lo = mid;
  }
  const r = (lo + hi) / 2;
  // (λ − r)(λ² + Bλ + C): B = r − tr, C = m + rB
  const B = r - tr;
  const C = m + r * B;
  return [{ re: r, im: 0 }, ...quadratic(B, C)];
}

/**
 * The period (s) and damping ratio that an eigenvalue λ of the recurrent matrix stands for: λ = e^{sΔt} with
 * s = −ζω ± iω√(1 − ζ²). Null for a real eigenvalue (no oscillation).
 */
export function periodDamping(l: Complex, dt = DT): { T: number; zeta: number } | null {
  if (Math.abs(l.im) < 1e-12) return null;
  const lnr = Math.log(Math.hypot(l.re, l.im));
  const theta = Math.abs(Math.atan2(l.im, l.re));
  const w = Math.hypot(lnr, theta) / dt;
  return { T: (2 * Math.PI) / w, zeta: -lnr / Math.hypot(lnr, theta) };
}

/** The eigenvalue a building with period T and damping ratio ζ has in steps of dt. */
export function eigenvalueOf(T: number, zeta: number, dt = DT): Complex {
  const w = (2 * Math.PI) / T;
  const r = Math.exp(-zeta * w * dt);
  const th = w * Math.sqrt(1 - zeta * zeta) * dt;
  return { re: r * Math.cos(th), im: r * Math.sin(th) };
}
