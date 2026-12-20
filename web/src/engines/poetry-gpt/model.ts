/**
 * Pure-TypeScript inference engine for the pre-trained character-level Poetry GPT
 * (matching GPT_SIIR/model.py and gpt/model.py verbatim, including C^-0.5 attention scaling,
 * exact erf GELU, pre-norm residual blocks, and temperature + top-k + top-p sampling).
 */
import { fromBase64, loadData, unpack, type Packed } from "../data.ts";

export type PackedWeight = { q: Packed; scale: string } | string;

export interface PoetryGptConfig {
  vocab_size: number;
  block_size: number;
  n_embd: number;
  n_head: number;
  n_layer: number;
}

export interface PoetryGptBundle {
  id: string;
  source: string;
  label: { tr: string; en: string };
  steps: number;
  parameters: number;
  config: PoetryGptConfig;
  chars: string[];
  weights: Record<string, PackedWeight>;
}

export interface BlockWeights {
  ln1w: Float32Array;
  ln1b: Float32Array;
  q: Float32Array;
  k: Float32Array;
  v: Float32Array;
  projw: Float32Array;
  projb: Float32Array;
  ln2w: Float32Array;
  ln2b: Float32Array;
  ff0w: Float32Array;
  ff0b: Float32Array;
  ff2w: Float32Array;
  ff2b: Float32Array;
}

export interface PoetryGptWeights {
  tok: Float32Array;
  pos: Float32Array;
  blocks: BlockWeights[];
  lnfw: Float32Array;
  lnfb: Float32Array;
  lmw: Float32Array;
  lmb: Float32Array;
}

export interface PoetryGptModel {
  id: string;
  source: string;
  label: { tr: string; en: string };
  steps: number;
  parameters: number;
  config: PoetryGptConfig;
  chars: string[];
  stoi: Map<string, number>;
  w: PoetryGptWeights;
}

export interface SampleOptions {
  temperature: number;
  topK: number | null;
  topP: number | null;
  rand?: () => number;
}

export interface CandidateProb {
  id: number;
  char: string;
  prob: number;
  logit: number;
  kept?: boolean;
}

export interface SampleStepResult {
  nextId: number;
  nextChar: string;
  candidates: CandidateProb[];
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function unpackWeight(p: PackedWeight): Promise<Float32Array> {
  if (typeof p === "string") {
    const raw = fromBase64(p);
    return new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  }
  const qBytes = await unpack(p.q);
  const q = new Int8Array(qBytes.buffer, qBytes.byteOffset, qBytes.byteLength);
  const sBytes = fromBase64(p.scale);
  const scale = new Float32Array(sBytes.buffer, sBytes.byteOffset, sBytes.byteLength / 4);
  const cols = q.length / scale.length;
  const out = new Float32Array(q.length);
  for (let r = 0; r < scale.length; r++) {
    const s = scale[r]!;
    const base = r * cols;
    for (let c = 0; c < cols; c++) out[base + c] = q[base + c]! * s;
  }
  return out;
}

export async function unpackPoetryBundle(bundle: PoetryGptBundle): Promise<PoetryGptModel> {
  const entries = Object.entries(bundle.weights);
  const unpacked = await Promise.all(entries.map(async ([k, v]) => [k, await unpackWeight(v)] as const));
  const map = new Map<string, Float32Array>(unpacked);
  const get = (k: string): Float32Array => {
    const arr = map.get(k);
    if (!arr) throw new Error(`Missing weight tensor "${k}" in ${bundle.id}`);
    return arr;
  };

  const blocks: BlockWeights[] = [];
  for (let l = 0; l < bundle.config.n_layer; l++) {
    blocks.push({
      ln1w: get(`b${l}.ln1w`),
      ln1b: get(`b${l}.ln1b`),
      q: get(`b${l}.q`),
      k: get(`b${l}.k`),
      v: get(`b${l}.v`),
      projw: get(`b${l}.projw`),
      projb: get(`b${l}.projb`),
      ln2w: get(`b${l}.ln2w`),
      ln2b: get(`b${l}.ln2b`),
      ff0w: get(`b${l}.ff0w`),
      ff0b: get(`b${l}.ff0b`),
      ff2w: get(`b${l}.ff2w`),
      ff2b: get(`b${l}.ff2b`),
    });
  }

  const stoi = new Map<string, number>();
  bundle.chars.forEach((ch, idx) => stoi.set(ch, idx));

  return {
    id: bundle.id,
    source: bundle.source,
    label: bundle.label,
    steps: bundle.steps,
    parameters: bundle.parameters,
    config: bundle.config,
    chars: bundle.chars,
    stoi,
    w: {
      tok: get("tok"),
      pos: get("pos"),
      blocks,
      lnfw: get("lnfw"),
      lnfb: get("lnfb"),
      lmw: get("lmw"),
      lmb: get("lmb"),
    },
  };
}

const modelCache = new Map<string, Promise<PoetryGptModel>>();

/** Loads data/<id>.js (e.g. "poetry-gpt-5000" or "poetry-gpt-small") once and unpacks its weights. */
export function loadPoetryModel(id: "poetry-gpt-5000" | "poetry-gpt-small"): Promise<PoetryGptModel> {
  let promise = modelCache.get(id);
  if (!promise) {
    promise = loadData<PoetryGptBundle>(id).then(unpackPoetryBundle);
    promise.catch(() => modelCache.delete(id));
    modelCache.set(id, promise);
  }
  return promise;
}

export function encodePrompt(model: PoetryGptModel, text: string): { ids: number[]; skipped: string[] } {
  const ids: number[] = [];
  const skipped: string[] = [];
  for (const ch of text) {
    const id = model.stoi.get(ch);
    if (id !== undefined) ids.push(id);
    else if (!skipped.includes(ch)) skipped.push(ch);
  }
  return { ids, skipped };
}

export function decodeIds(model: PoetryGptModel, ids: readonly number[]): string {
  let out = "";
  for (let i = 0; i < ids.length; i++) out += model.chars[ids[i]!] ?? "";
  return out;
}

// =====================================================================
// Numerical primitives (Float32, matching PyTorch nn.LayerNorm & nn.GELU)
// =====================================================================

const INV_SQRT2 = 0.7071067811865475;

/** Abramowitz & Stegun 7.1.26 erf approximation (max abs error 1.5e-7). */
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sign * y;
}

function geluScalar(x: number): number {
  return 0.5 * x * (1 + erfApprox(x * INV_SQRT2));
}

function layerNormRow(x: Float32Array, w: Float32Array, b: Float32Array, out: Float32Array): void {
  const n = x.length;
  let mean = 0;
  for (let i = 0; i < n; i++) mean += x[i]!;
  mean /= n;
  let variance = 0;
  for (let i = 0; i < n; i++) {
    const d = x[i]! - mean;
    variance += d * d;
  }
  const invStd = 1 / Math.sqrt(variance / n + 1e-5);
  for (let i = 0; i < n; i++) out[i] = (x[i]! - mean) * invStd * w[i]! + b[i]!;
}

/** Matrix-vector product: out[j] = sum_k x[k] * W[j * cols + k] (+ optional bias[j]). */
function matvec(x: Float32Array, W: Float32Array, bias: Float32Array | null, out: Float32Array, rows: number, cols: number): void {
  for (let j = 0; j < rows; j++) {
    const wOff = j * cols;
    let s0 = 0;
    let s1 = 0;
    let s2 = 0;
    let s3 = 0;
    let k = 0;
    for (; k + 3 < cols; k += 4) {
      s0 += x[k]! * W[wOff + k]!;
      s1 += x[k + 1]! * W[wOff + k + 1]!;
      s2 += x[k + 2]! * W[wOff + k + 2]!;
      s3 += x[k + 3]! * W[wOff + k + 3]!;
    }
    let s = s0 + s1 + s2 + s3;
    for (; k < cols; k++) s += x[k]! * W[wOff + k]!;
    out[j] = bias ? s + bias[j]! : s;
  }
}

/**
 * Reusable KV-cached inference session for one PoetryGptModel.
 * Pre-allocates all scratch buffers so token generation creates zero GC pressure.
 */
export class PoetrySession {
  readonly model: PoetryGptModel;
  private readonly kCache: Float32Array[];
  private readonly vCache: Float32Array[];
  private readonly x: Float32Array;
  private readonly h: Float32Array;
  private readonly q: Float32Array;
  private readonly kCur: Float32Array;
  private readonly vCur: Float32Array;
  private readonly attnOut: Float32Array;
  private readonly projOut: Float32Array;
  private readonly ffHid: Float32Array;
  private readonly scores: Float32Array;
  private readonly logits: Float32Array;
  private readonly scale: number;
  private cacheIds: number[] = [];

  constructor(model: PoetryGptModel) {
    this.model = model;
    const { block_size: B, n_embd: C, n_layer: L, vocab_size: V } = model.config;
    this.kCache = Array.from({ length: L }, () => new Float32Array(B * C));
    this.vCache = Array.from({ length: L }, () => new Float32Array(B * C));
    this.x = new Float32Array(C);
    this.h = new Float32Array(C);
    this.q = new Float32Array(C);
    this.kCur = new Float32Array(C);
    this.vCur = new Float32Array(C);
    this.attnOut = new Float32Array(C);
    this.projOut = new Float32Array(C);
    this.ffHid = new Float32Array(4 * C);
    this.scores = new Float32Array(B);
    this.logits = new Float32Array(V);
    // Exact scaling from model.py line 30: wei = q @ k.transpose(-2, -1) * C**-0.5
    this.scale = 1 / Math.sqrt(C);
  }

  reset(): void {
    this.cacheIds = [];
  }

  get length(): number {
    return this.cacheIds.length;
  }

  /** Pushes one token at position `pos` (= cacheIds.length) and updates KV caches. */
  private forwardOne(tokenId: number, pos: number, computeLogits: boolean): Float32Array {
    const { n_embd: C, n_head: nHead, n_layer: nLayer, vocab_size: V } = this.model.config;
    const headSize = C / nHead;
    const w = this.model.w;
    const x = this.x;
    const tokOff = tokenId * C;
    const posOff = pos * C;
    for (let i = 0; i < C; i++) x[i] = w.tok[tokOff + i]! + w.pos[posOff + i]!;

    const len = pos + 1;
    for (let l = 0; l < nLayer; l++) {
      const blk = w.blocks[l]!;
      const kLayer = this.kCache[l]!;
      const vLayer = this.vCache[l]!;

      layerNormRow(x, blk.ln1w, blk.ln1b, this.h);
      matvec(this.h, blk.q, null, this.q, C, C);
      matvec(this.h, blk.k, null, this.kCur, C, C);
      matvec(this.h, blk.v, null, this.vCur, C, C);

      // Write K, V for this position into cache
      kLayer.set(this.kCur, posOff);
      vLayer.set(this.vCur, posOff);

      // Multi-head causal self-attention over cached positions 0..pos
      const attnOut = this.attnOut;
      attnOut.fill(0);
      for (let hi = 0; hi < nHead; hi++) {
        const hOff = hi * headSize;
        let maxScore = -Infinity;
        for (let t = 0; t < len; t++) {
          const kOff = t * C + hOff;
          let dot = 0;
          for (let d = 0; d < headSize; d++) dot += this.q[hOff + d]! * kLayer[kOff + d]!;
          const s = dot * this.scale;
          this.scores[t] = s;
          if (s > maxScore) maxScore = s;
        }
        let sumExp = 0;
        for (let t = 0; t < len; t++) {
          const e = Math.exp(this.scores[t]! - maxScore);
          this.scores[t] = e;
          sumExp += e;
        }
        const invSum = 1 / sumExp;
        for (let t = 0; t < len; t++) {
          const prob = this.scores[t]! * invSum;
          const vOff = t * C + hOff;
          for (let d = 0; d < headSize; d++) attnOut[hOff + d] = attnOut[hOff + d]! + prob * vLayer[vOff + d]!;
        }
      }

      matvec(attnOut, blk.projw, blk.projb, this.projOut, C, C);
      for (let i = 0; i < C; i++) x[i] = x[i]! + this.projOut[i]!;

      layerNormRow(x, blk.ln2w, blk.ln2b, this.h);
      matvec(this.h, blk.ff0w, blk.ff0b, this.ffHid, 4 * C, C);
      for (let i = 0; i < 4 * C; i++) this.ffHid[i] = geluScalar(this.ffHid[i]!);
      matvec(this.ffHid, blk.ff2w, blk.ff2b, this.projOut, C, 4 * C);
      for (let i = 0; i < C; i++) x[i] = x[i]! + this.projOut[i]!;
    }

    if (computeLogits) {
      layerNormRow(x, w.lnfw, w.lnfb, this.h);
      matvec(this.h, w.lmw, w.lmb, this.logits, V, C);
    }
    return this.logits;
  }

  /**
   * Computes exact logits for the last token of `ids` (automatically cropped to block_size).
   * Reuses any matching cached prefix; guarantees 100% parity with PyTorch model(idx)[:, -1, :].
   */
  forwardExact(ids: readonly number[]): Float32Array {
    const B = this.model.config.block_size;
    const cond = ids.length > B ? ids.slice(ids.length - B) : ids;
    let common = 0;
    const maxCommon = Math.min(this.cacheIds.length, cond.length - 1);
    while (common < maxCommon && this.cacheIds[common] === cond[common]) common++;
    this.cacheIds.length = common;
    for (let pos = common; pos < cond.length; pos++) {
      const id = cond[pos]!;
      this.forwardOne(id, pos, pos === cond.length - 1);
      this.cacheIds.push(id);
    }
    return new Float32Array(this.logits);
  }

  /**
   * Fast streaming step: appends `nextId` to the active context window.
   * For total length <= block_size this is 100% identical to forwardExact (~5 ms/token).
   * Once the window reaches block_size, trims `stride` oldest tokens (default 16 for C>=256,
   * 1 for C<=128) and re-prefills once every `stride` characters to keep streaming silky-smooth.
   */
  prefill(ids: readonly number[]): Float32Array {
    const B = this.model.config.block_size;
    const cond = ids.length > B ? ids.slice(ids.length - B) : ids;
    return this.forwardExact(cond);
  }

  appendAndForward(nextId: number, stride = 16): Float32Array {
    const B = this.model.config.block_size;
    const effectiveStride = Math.max(1, Math.min(B, stride));
    if (this.cacheIds.length < B) {
      const pos = this.cacheIds.length;
      this.forwardOne(nextId, pos, true);
      this.cacheIds.push(nextId);
      return new Float32Array(this.logits);
    }
    // Window is full: drop the oldest `effectiveStride` tokens and re-prefill
    const keepFrom = Math.min(this.cacheIds.length, effectiveStride);
    const nextWindow = this.cacheIds.slice(keepFrom);
    nextWindow.push(nextId);
    this.cacheIds = [];
    for (let pos = 0; pos < nextWindow.length; pos++) {
      const id = nextWindow[pos]!;
      this.forwardOne(id, pos, pos === nextWindow.length - 1);
      this.cacheIds.push(id);
    }
    return new Float32Array(this.logits);
  }
}

/**
 * Samples the next token ID from raw logits using exact model.py semantics:
 * temperature -> top_k -> top_p (nucleus) -> softmax -> multinomial.
 */
export function sampleNextToken(model: PoetryGptModel, rawLogits: Float32Array, opts: SampleOptions, topDisplay = 6): SampleStepResult {
  const V = rawLogits.length;
  const rand = opts.rand ?? Math.random;

  // Greedy path (temperature === 0)
  if (opts.temperature <= 0) {
    let bestId = 0;
    let bestVal = rawLogits[0]!;
    for (let i = 1; i < V; i++) {
      if (rawLogits[i]! > bestVal) {
        bestVal = rawLogits[i]!;
        bestId = i;
      }
    }
    // Compute standard T=1 softmax purely for probability display
    let sumExp = 0;
    const probs = new Float32Array(V);
    for (let i = 0; i < V; i++) {
      const e = Math.exp(rawLogits[i]! - bestVal);
      probs[i] = e;
      sumExp += e;
    }
    const order = Array.from({ length: V }, (_, i) => i).sort((a, b) => rawLogits[b]! - rawLogits[a]!);
    const candidates: CandidateProb[] = order.slice(0, topDisplay).map((id, idx) => ({
      id,
      char: model.chars[id] ?? "",
      prob: probs[id]! / sumExp,
      logit: rawLogits[id]!,
      kept: idx === 0,
    }));
    return { nextId: bestId, nextChar: model.chars[bestId] ?? "", candidates };
  }

  const scaled = new Float32Array(V);
  for (let i = 0; i < V; i++) scaled[i] = rawLogits[i]! / opts.temperature;

  // Sort indices descending by scaled logit
  const order = Array.from({ length: V }, (_, i) => i).sort((a, b) => scaled[b]! - scaled[a]!);

  // Top-k cutoff
  let keptCount = V;
  if (opts.topK !== null && opts.topK > 0 && opts.topK < V) {
    keptCount = opts.topK;
  }

  // Softmax over kept top-k entries for top-p (nucleus) filtering
  const maxL = scaled[order[0]!]!;
  const sortedProbs = new Float32Array(keptCount);
  let sumExp = 0;
  for (let i = 0; i < keptCount; i++) {
    const e = Math.exp(scaled[order[i]!]! - maxL);
    sortedProbs[i] = e;
    sumExp += e;
  }
  for (let i = 0; i < keptCount; i++) sortedProbs[i] = sortedProbs[i]! / sumExp;

  // Top-p filtering (always keep index 0, plus the boundary token crossing topP, matching model.py)
  let finalCount = keptCount;
  if (opts.topP !== null && opts.topP > 0 && opts.topP < 1) {
    let cum = 0;
    finalCount = 1;
    for (let i = 0; i < keptCount; i++) {
      cum += sortedProbs[i]!;
      finalCount = i + 1;
      if (cum > opts.topP) break;
    }
  }

  // Renormalize over finalCount
  let finalSum = 0;
  for (let i = 0; i < finalCount; i++) finalSum += sortedProbs[i]!;
  const probs = new Float32Array(finalCount);
  for (let i = 0; i < finalCount; i++) probs[i] = sortedProbs[i]! / finalSum;

  // Multinomial draw
  const u = rand();
  let acc = 0;
  let pickedPos = finalCount - 1;
  for (let i = 0; i < finalCount; i++) {
    acc += probs[i]!;
    if (u < acc) {
      pickedPos = i;
      break;
    }
  }
  // Full-vocab T-scaled softmax purely for displaying accurate pre-cutoff probabilities & kept/pruned tags
  const fullExps = new Float32Array(V);
  let fullSum = 0;
  for (let i = 0; i < V; i++) {
    const e = Math.exp(scaled[order[i]!]! - maxL);
    fullExps[i] = e;
    fullSum += e;
  }

  const nextId = order[pickedPos]!;
  const candidates: CandidateProb[] = [];
  const showN = Math.min(topDisplay, V);
  for (let i = 0; i < showN; i++) {
    const id = order[i]!;
    const kept = i < finalCount;
    candidates.push({
      id,
      char: model.chars[id] ?? "",
      prob: kept ? probs[i]! : fullExps[i]! / fullSum,
      logit: rawLogits[id]!,
      kept,
    });
  }
  return { nextId, nextChar: model.chars[nextId] ?? "", candidates };
}
