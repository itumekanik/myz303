/**
 * Pure Float64 transparent 2D Self-Attention matrix engine (5 words × 2 dimensions, Q = K = V = X).
 *
 * Designed so every single intermediate number — raw dot product, scaled score QKᵀ/√2, causal mask (−∞),
 * exp(s), row sum Σ, Softmax weight A, and contextual output Y = A·V — can be verified by hand on a
 * calculator, with direct side-by-side toggling between unmasked (bidirectional) and causal-masked attention.
 */

export type ToyAttnPresetId = "concrete" | "hydraulics";

export interface ToyAttnWord {
  tr: string;
  en: string;
  vec: readonly [number, number];
}

export interface ToyAttnPreset {
  id: ToyAttnPresetId;
  label: { tr: string; en: string };
  words: readonly ToyAttnWord[];
}

export interface ToyAttnResult {
  /** Input vectors X (n × 2), after safe clamping to [-3, 3]. */
  X: [number, number][];
  /** Raw dot products q_i · k_j (n × n). */
  dots: number[][];
  /** Scaled scores (q_i · k_j) / √2, or -Infinity when causally masked (j > i). */
  scores: number[][];
  /** Whether cell (i, j) is masked out by the causal triangle (j > i). */
  masked: boolean[][];
  /** Unshifted exp(score), exact 0 for masked cells (safe & calculator-exact for |X| <= 3). */
  exps: number[][];
  /** Row sums Σ_j exp(score_ij) for each query word i. */
  rowSums: number[];
  /** Softmax attention weight matrix A (n × n), each row sums to 1. */
  weights: number[][];
  /** Contextualized output vectors Y = A · V (n × 2). */
  outputs: [number, number][];
  /** Euclidean movement ||Y_i − X_i|| for each word i. */
  shifts: number[];
}

export const TOY_ATTN_MIN = -3;
export const TOY_ATTN_MAX = 3;

export const TOY_ATTN_PRESETS: readonly ToyAttnPreset[] = [
  {
    id: "concrete",
    label: { tr: "Betonarme: basınç beton kolonda çekmeyi dengeler", en: "Concrete: stress in concrete column balances tension" },
    words: [
      { tr: "basınç", en: "stress", vec: [0.3, 0.4] },
      { tr: "beton", en: "concrete", vec: [1.2, 0.2] },
      { tr: "kolonda", en: "column", vec: [1.0, 0.3] },
      { tr: "çekmeyi", en: "tension", vec: [0.8, -0.3] },
      { tr: "dengeler", en: "balances", vec: [-0.2, -0.4] },
    ],
  },
  {
    id: "hydraulics",
    label: { tr: "Hidrolik: basınç su borusunda debiyi artırır", en: "Hydraulics: pressure in water pipe raises flow" },
    words: [
      { tr: "basınç", en: "pressure", vec: [0.3, 0.4] },
      { tr: "su", en: "water", vec: [-0.2, 1.2] },
      { tr: "borusunda", en: "pipe", vec: [-0.1, 1.0] },
      { tr: "debiyi", en: "flow", vec: [-0.3, 0.8] },
      { tr: "artırır", en: "raises", vec: [-0.4, -0.2] },
    ],
  },
];

export function clampCoord(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(TOY_ATTN_MIN, Math.min(TOY_ATTN_MAX, Math.round(v * 100) / 100));
}

export function presetById(id: ToyAttnPresetId): ToyAttnPreset {
  return TOY_ATTN_PRESETS.find((p) => p.id === id) ?? TOY_ATTN_PRESETS[0];
}

export function clonePresetVectors(id: ToyAttnPresetId): [number, number][] {
  return presetById(id).words.map((w) => [w.vec[0], w.vec[1]] as [number, number]);
}

/**
 * Run exact 2D self-attention (Q = K = V = X, d = 2, scale = √2) with optional causal mask (j > i → −∞).
 */
export function computeToyAttention(rawX: readonly (readonly [number, number])[], causal: boolean): ToyAttnResult {
  const n = rawX.length;
  const X: [number, number][] = rawX.map(([a, b]) => [clampCoord(a), clampCoord(b)]);
  const invSqrt2 = 1 / Math.SQRT2;

  const dots: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  const scores: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  const masked: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n));
  const exps: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  const rowSums = new Array<number>(n);
  const weights: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  const outputs: [number, number][] = Array.from({ length: n }, () => [0, 0]);
  const shifts = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) {
      const dot = X[i][0] * X[j][0] + X[i][1] * X[j][1];
      const isMasked = causal && j > i;
      dots[i][j] = dot;
      masked[i][j] = isMasked;
      const sc = isMasked ? -Infinity : dot * invSqrt2;
      scores[i][j] = sc;
      const ex = isMasked ? 0 : Math.exp(sc);
      exps[i][j] = ex;
      sum += ex;
    }
    rowSums[i] = sum;
    let y0 = 0;
    let y1 = 0;
    for (let j = 0; j < n; j++) {
      const a = sum > 0 ? exps[i][j] / sum : 0;
      weights[i][j] = a;
      y0 += a * X[j][0];
      y1 += a * X[j][1];
    }
    outputs[i] = [y0, y1];
    shifts[i] = Math.hypot(y0 - X[i][0], y1 - X[i][1]);
  }

  return { X, dots, scores, masked, exps, rowSums, weights, outputs, shifts };
}
