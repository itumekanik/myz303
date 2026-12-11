/**
 * Chapter 8's ViT: ViT in ViT_MNIST.py, forward only (the page reads the model Python trained). A 28 × 28 digit is
 * cut into patches of P × P pixels (row by row), every patch becomes a vector (a linear layer), [CLS] goes in front,
 * the learned position vectors are added, and the GPT's blocks run without the causal mask: every patch sees every
 * other one. The digit's scores are read from [CLS]'s vector after the last normalisation.
 */
import { runBlocks, type BlockTrace, type BlockWeights, type Config, type Linear, type Norm } from "./gpt.ts";

export interface VitSettings {
  patch: number;
  dim: number;
  layers: number;
  heads: number;
  ffn: number;
  positions: "learned" | "none";
}

export interface VitWeights {
  s: VitSettings;
  /** patches per side and in all */
  side: number;
  n: number;
  cfg: Config;
  embed: Linear;
  /** 1 × dim */
  cls: Float64Array;
  /** (n + 1) × dim, or null */
  positions: Float64Array | null;
  blocks: BlockWeights[];
  norm: Norm;
  head: Linear;
}

/** The block settings of the ViT (block_settings() in Python): no causal mask, normalisation before. */
export function vitConfig(s: VitSettings): Config {
  return {
    V: 10,
    dim: s.dim,
    heads: s.heads,
    layers: s.layers,
    context: (28 / s.patch) ** 2 + 1,
    ffn: s.ffn,
    positions: "none",
    scale: false,
    norm: "pre",
    residual: true,
    attention: true,
    causal: false,
    tied: true,
    initTokens: 0.02,
    initPositions: 0.02,
  };
}

/** The ViT from PyTorch's state_dict (name → numbers). */
export function vitFromState(s: VitSettings, get: (name: string) => ArrayLike<number> | undefined): VitWeights {
  const cfg = vitConfig(s);
  const d = s.dim;
  const take = (name: string, length: number): Float64Array => {
    const v = get(name);
    if (!v || v.length !== length) throw new Error(`ViT weights: ${name}`);
    return Float64Array.from(v);
  };
  const lin = (name: string, nIn: number, nOut: number): Linear => ({
    W: take(name + ".weight", nIn * nOut),
    b: take(name + ".bias", nOut),
    nIn,
    nOut,
  });
  const nrm = (name: string): Norm => ({ w: take(name + ".weight", d), b: take(name + ".bias", d) });
  const side = 28 / s.patch;
  const n = side * side;
  const blocks: BlockWeights[] = [];
  for (let l = 0; l < s.layers; l++) {
    const p = `blocks.${l}.`;
    blocks.push({
      norm1: nrm(p + "norm1"),
      qkv: lin(p + "qkv", d, 3 * d),
      out: lin(p + "out", d, d),
      norm2: nrm(p + "norm2"),
      up: lin(p + "up", d, s.ffn),
      down: lin(p + "down", s.ffn, d),
    });
  }
  return {
    s,
    side,
    n,
    cfg,
    embed: lin("embed", s.patch * s.patch, d),
    cls: take("cls", d),
    positions: s.positions === "learned" ? take("positions", (n + 1) * d) : null,
    blocks,
    norm: nrm("norm"),
    head: lin("head", d, 10),
  };
}

/** The patches of a digit (784 pixels, 0 … 255 or already 0 … 1): n × P², pixel values 0 … 1. */
export function patchesOf(v: VitWeights, pixels: ArrayLike<number>, scale = 1 / 255): Float64Array {
  const P = v.s.patch;
  const out = new Float64Array(v.n * P * P);
  for (let k = 0; k < v.n; k++) {
    const r = Math.floor(k / v.side);
    const c = k % v.side;
    for (let a = 0; a < P; a++) for (let b = 0; b < P; b++) out[k * P * P + a * P + b] = pixels[(r * P + a) * 28 + c * P + b] * scale;
  }
  return out;
}

/** Exchange two spatial patches while preserving each patch's internal pixel order. */
export function swapPatches(v: VitWeights, pixels: ArrayLike<number>, first: number, second: number): Float64Array {
  const size = v.s.patch;
  const origin = (index: number) => Math.floor(index / v.side) * size * 28 + (index % v.side) * size;
  const a = origin(first);
  const b = origin(second);
  const out = Float64Array.from(pixels);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = y * 28 + x;
      out[a + offset] = pixels[b + offset];
      out[b + offset] = pixels[a + offset];
    }
  }
  return out;
}

export interface VitPass {
  /** the scores of the ten digits and their probabilities */
  scores: Float64Array;
  p: Float64Array;
  /** every block's trace: its attention weights are blocks[l].A (heads × (n+1) × (n+1)) */
  blocks: BlockTrace[];
}

/** A digit through the ViT. pixels: 784 values (0 … 255 with the default scale, as in mnist-test.js). */
export function vitForward(v: VitWeights, pixels: ArrayLike<number>, scale = 1 / 255): VitPass {
  const d = v.s.dim;
  const L = v.n + 1;
  const P2 = v.s.patch * v.s.patch;
  const patches = patchesOf(v, pixels, scale);
  const X = new Float64Array(L * d);
  for (let i = 0; i < d; i++) X[i] = v.cls[i];
  for (let k = 0; k < v.n; k++)
    for (let o = 0; o < d; o++) {
      let s = 0;
      for (let i = 0; i < P2; i++) s += patches[k * P2 + i] * v.embed.W[o * P2 + i];
      X[(k + 1) * d + o] = s + v.embed.b[o];
    }
  if (v.positions) for (let i = 0; i < L * d; i++) X[i] += v.positions[i];
  const blocks = runBlocks(v.cfg, v.blocks, X, L);
  const last = blocks[blocks.length - 1].x2;
  // the last normalisation of [CLS]'s vector, then the head
  let m = 0;
  for (let i = 0; i < d; i++) m += last[i];
  m /= d;
  let q = 0;
  for (let i = 0; i < d; i++) q += (last[i] - m) * (last[i] - m);
  const r = 1 / Math.sqrt(q / d + 1e-5);
  const z = new Float64Array(d);
  for (let i = 0; i < d; i++) z[i] = (last[i] - m) * r * v.norm.w[i] + v.norm.b[i];
  const scores = new Float64Array(10);
  for (let c = 0; c < 10; c++) {
    let s = 0;
    for (let i = 0; i < d; i++) s += z[i] * v.head.W[c * d + i];
    scores[c] = s + v.head.b[c];
  }
  const p = Float64Array.from(scores);
  let max = -Infinity;
  for (const x of p) if (x > max) max = x;
  let sum = 0;
  for (let c = 0; c < 10; c++) sum += p[c] = Math.exp(p[c] - max);
  for (let c = 0; c < 10; c++) p[c] /= sum;
  return { scores, p, blocks };
}

/**
 * Where [CLS] looks: in every block (averaged over the heads), over the n patches; and the rollout, the attention
 * multiplied through the blocks with half of every step kept on the token itself (cls_attention() in Python).
 */
export function clsAttention(v: VitWeights, pass: VitPass): { perBlock: Float64Array[]; rollout: Float64Array } {
  const L = v.n + 1;
  const H = v.s.heads;
  const mean = (A: Float64Array): Float64Array => {
    const M = new Float64Array(L * L);
    for (let h = 0; h < H; h++) for (let i = 0; i < L * L; i++) M[i] += A[h * L * L + i];
    for (let i = 0; i < L * L; i++) M[i] /= H;
    return M;
  };
  const perBlock = pass.blocks.map((b) => mean(b.A).slice(1, L));
  let roll = new Float64Array(L * L);
  for (let i = 0; i < L; i++) roll[i * L + i] = 1;
  for (const b of pass.blocks) {
    const M = mean(b.A);
    const step = new Float64Array(L * L);
    for (let i = 0; i < L * L; i++) step[i] = 0.5 * M[i];
    for (let i = 0; i < L; i++) step[i * L + i] += 0.5;
    const next = new Float64Array(L * L);
    for (let i = 0; i < L; i++)
      for (let k = 0; k < L; k++) {
        const s = step[i * L + k];
        if (s === 0) continue;
        for (let j = 0; j < L; j++) next[i * L + j] += s * roll[k * L + j];
      }
    roll = next;
  }
  return { perBlock, rollout: roll.slice(1, L) };
}

/** The cosine similarity of every patch's position vector with every other's (n × n; position_similarity()). */
export function positionSimilarity(v: VitWeights): Float64Array {
  if (!v.positions) return new Float64Array(0);
  const d = v.s.dim;
  const n = v.n;
  const unit = new Float64Array(n * d);
  for (let k = 0; k < n; k++) {
    let s = 0;
    for (let i = 0; i < d; i++) s += v.positions[(k + 1) * d + i] ** 2;
    const r = 1 / Math.max(Math.sqrt(s), 1e-12);
    for (let i = 0; i < d; i++) unit[k * d + i] = v.positions[(k + 1) * d + i] * r;
  }
  const S = new Float64Array(n * n);
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) {
      let s = 0;
      for (let i = 0; i < d; i++) s += unit[a * d + i] * unit[b * d + i];
      S[a * n + b] = s;
    }
  return S;
}
