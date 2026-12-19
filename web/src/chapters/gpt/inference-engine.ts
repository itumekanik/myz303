/**
 * Real Float64 GPT Inference & 2D Embedding-Space Evolution engine for Chapter 9.
 *
 * Uses a real trained 2-layer Pre-LN mini-GPT (d = 16, 2 heads, tied E = W_Uᵀ) built on
 * GptStudio + engines/transformer/gpt.ts. Projects all vocabulary embeddings E into 2D via PCA
 * and traces the last prompt token's residual stream layer by layer:
 *   E+P → Block 1 Attn → Block 1 FFN → Block 2 Attn → Block 2 FFN → Final LN (→ W_U)
 * directly on the same 2D plane, alongside exact logit scaling (z → z/T), Top-k / Top-p filtering,
 * Shannon entropy, autoregressive sampling, and sliding context-window overflow.
 */
import { Rand } from "../../engines/rand.ts";
import { pca2 } from "../../engines/text/space.ts";
import { scoresOf, softmaxInPlace, trace } from "../../engines/transformer/gpt.ts";
import { GptStudio } from "./studio-engine.ts";

export type InferenceLang = "tr" | "en";

export interface InferenceSampling {
  /** 0 = greedy argmax; >0 divides logits by temperature before Softmax. */
  temperature: number;
  /** 0 or >= V disables Top-k; otherwise keeps at most topK highest-logit tokens. */
  topK: number;
  /** Nucleus threshold in (0, 1]; 1 disables Top-p. Always keeps at least top-1. */
  topP: number;
}

export interface VocabPoint2D {
  id: number;
  token: string;
  x: number;
  y: number;
  /** 0 = special ([BAŞLA]/[SON]), 1 = starter subject, 2 = middle/action word. */
  role: "special" | "starter" | "word";
}

export interface VocabSpace2D {
  points: VocabPoint2D[];
  /** Unit-normalized embedding matrix (V × d) for exact 16D cosine alignment checks. */
  unitE: Float64Array;
  mean: Float64Array;
  axes: Float64Array; // d × 2
  varianceShare: number;
  bound: number;
}

export interface LayerStage2D {
  index: number;
  id: string;
  labelTr: string;
  labelEn: string;
  x: number;
  y: number;
  norm: number;
  /** Real d-dimensional (16D) residual vector of the last token at this layer. */
  vec: number[];
  nearestId: number;
  nearestToken: string;
  cosToTop1: number;
}

export interface TokenEmbeddingRow {
  pos: number;
  id: number;
  token: string;
  /** Raw token embedding E[id] (16D). */
  embed: number[];
  /** Positional encoding P[pos] (16D). */
  posVec: number[];
  /** Combined layer-0 input x = E[id] * √d + P[pos] (16D). */
  inputVec: number[];
}

export interface AttnStepDetail {
  block: number;
  headDim: number;
  lnMean: number;
  lnStd: number;
  inNorm: number;
  deltaNorm: number;
  outNorm: number;
  heads: { head: number; weights: { token: string; weight: number }[] }[];
}

export interface FfnStepDetail {
  block: number;
  hiddenDim: number;
  lnMean: number;
  lnStd: number;
  positiveCount: number;
  inNorm: number;
  deltaNorm: number;
  outNorm: number;
  topNeurons: { neuron: number; preGelu: number; postGelu: number }[];
}

export interface SoftmaxStepRow {
  id: number;
  token: string;
  logit: number;
  scaled: number;
  shifted: number;
  expVal: number;
  rawProb: number;
  finalProb: number;
  kept: boolean;
}

export interface StepMathDetails {
  scaleEmbed: number;
  lnFinalMean: number;
  lnFinalStd: number;
  attnBlocks: AttnStepDetail[];
  ffnBlocks: FfnStepDetail[];
  softmaxMaxLogit: number;
  softmaxExpSum: number;
  softmaxRows: SoftmaxStepRow[];
}

export interface ScoredCandidate {
  id: number;
  token: string;
  /** Raw Unembedding dot product z_v = h_final · E_v. */
  logit: number;
  /** Temperature-scaled logit z_v / T (equal to logit when T === 0). */
  scaledLogit: number;
  /** Pre-filter probability under Softmax(z / T). */
  rawProb: number;
  /** Final probability after Top-k & Top-p filtering and renormalization. */
  prob: number;
  /** Whether the token survived Top-k & Top-p filtering. */
  kept: boolean;
  /** Rank sorted descending by raw logit (0 = highest). */
  rank: number;
}

export interface InferenceStepTrace {
  /** Full history of token IDs generated/entered so far. */
  allIds: number[];
  /** Tokens currently inside the model's context window (last <= windowSize tokens). */
  activeIds: number[];
  /** Number of earliest tokens dropped out of the context window. */
  droppedCount: number;
  windowSize: number;
  /** Real 16D embeddings (E, P, E+P) for every active prompt token in the window. */
  tokenEmbeddings: TokenEmbeddingRow[];
  /** The 6 residual-stream stages of the LAST active token (0 = E+P … 5 = Final LN). */
  stages: LayerStage2D[];
  /** All vocabulary candidates sorted descending by logit, with z, z/T, p, kept flags. */
  candidates: ScoredCandidate[];
  /** Probability lookup indexed by token ID (0..V-1) for fast 2D halo rendering. */
  probById: Float64Array;
  keptById: Uint8Array;
  /** Top-1 greedy token ID. */
  top1Id: number;
  /** Shannon entropy H = −Σ p log₂ p (bits) of the final sampling distribution. */
  entropyBits: number;
  /** Effective number of choices 2^H. */
  effectiveChoices: number;
  /** Exact per-layer real Float64 numerical breakdowns for interactive inspection & pop-up modal. */
  details: StepMathDetails;
}

export interface CachedInferenceModel {
  lang: InferenceLang;
  studio: GptStudio;
  space: VocabSpace2D;
  starters: string[];
  windowSize: number;
}

const TRAIN_STEPS = 32;
/** Deliberately compact context window (7 tokens) so learners can actually trigger & witness window overflow! */
export const INFERENCE_WINDOW_SIZE = 7;

const modelCache: Partial<Record<InferenceLang, CachedInferenceModel>> = {};

function unitNormalize(arr: ArrayLike<number>, off: number, d: number): Float64Array {
  let s = 0;
  for (let k = 0; k < d; k++) s += arr[off + k] * arr[off + k];
  const inv = s > 0 ? 1 / Math.sqrt(s) : 0;
  const out = new Float64Array(d);
  for (let k = 0; k < d; k++) out[k] = arr[off + k] * inv;
  return out;
}

function l2NormSlice(arr: ArrayLike<number>, off: number, d: number): number {
  let s = 0;
  for (let k = 0; k < d; k++) s += arr[off + k] * arr[off + k];
  return Math.sqrt(s);
}

/** Build the 2D PCA projection of a trained GptStudio's vocabulary embedding table E (= W_Uᵀ). */
export function buildVocabSpace2D(st: GptStudio): VocabSpace2D {
  const V = st.cfg.V;
  const d = st.cfg.dim;
  const unitE = new Float64Array(V * d);
  for (let v = 0; v < V; v++) {
    const u = unitNormalize(st.w.tokens, v * d, d);
    unitE.set(u, v * d);
  }
  const P = pca2(unitE, V, d);
  const mean = new Float64Array(d);
  for (let v = 0; v < V; v++) {
    for (let k = 0; k < d; k++) mean[k] += unitE[v * d + k] / V;
  }

  const starterSet = new Set(st.trainSeqs.map((seq) => seq[1]));
  let maxAbs = 0.7;
  const points: VocabPoint2D[] = [];
  for (let v = 0; v < V; v++) {
    const x = P.points[v * 2];
    const y = P.points[v * 2 + 1];
    maxAbs = Math.max(maxAbs, Math.abs(x), Math.abs(y));
    points.push({
      id: v,
      token: st.vocab[v],
      x,
      y,
      role: v <= 1 ? "special" : starterSet.has(v) ? "starter" : "word",
    });
  }
  return {
    points,
    unitE,
    mean,
    axes: P.axes,
    varianceShare: P.variance[0] + P.variance[1],
    bound: Math.ceil(maxAbs * 1.2 * 10) / 10,
  };
}

/** Project any d-dimensional residual stream vector onto the vocabulary's 2D PCA plane. */
export function projectToSpace2D(space: VocabSpace2D, vec: ArrayLike<number>, off: number, d: number): [number, number] {
  const u = unitNormalize(vec, off, d);
  let x = 0;
  let y = 0;
  for (let k = 0; k < d; k++) {
    const centered = u[k] - space.mean[k];
    x += centered * space.axes[k * 2];
    y += centered * space.axes[k * 2 + 1];
  }
  return [x, y];
}

/** Return (and cache) the real 32-step trained Float64 GPT + 2D PCA space for TR or EN. */
export function getInferenceModel(lang: InferenceLang): CachedInferenceModel {
  const existing = modelCache[lang];
  if (existing) return existing;

  const studio = new GptStudio({
    preset: "civil",
    lang,
    layers: 2,
    heads: 2,
    dim: 16,
    ffn: 32,
    norm: "pre",
    lr: 0.03,
    maxSteps: 120,
    seed: 7,
  });
  for (let i = 0; i < TRAIN_STEPS; i++) studio.stepOnce();
  const space = buildVocabSpace2D(studio);
  const starters = studio.trainSeqs.map((seq) => studio.vocab[seq[1]]);
  const built: CachedInferenceModel = {
    lang,
    studio,
    space,
    starters,
    windowSize: Math.min(INFERENCE_WINDOW_SIZE, studio.cfg.context),
  };
  modelCache[lang] = built;
  return built;
}

/** Apply temperature scaling (z / T), Softmax, Top-k, and Top-p nucleus filtering to raw logits. */
export function scoreAndFilterLogits(
  logits: ArrayLike<number>,
  vocab: readonly string[],
  sampling: InferenceSampling,
): {
  candidates: ScoredCandidate[];
  probById: Float64Array;
  keptById: Uint8Array;
  top1Id: number;
  entropyBits: number;
  effectiveChoices: number;
} {
  const V = vocab.length;
  const T = Math.max(0, sampling.temperature);
  const order = Array.from({ length: V }, (_, i) => i).sort((a, b) => logits[b] - logits[a]);
  const top1Id = order[0];

  const rawProbs = new Float64Array(V);
  const scaled = new Float64Array(V);
  if (T <= 1e-6) {
    for (let i = 0; i < V; i++) scaled[i] = logits[i];
    rawProbs[top1Id] = 1;
  } else {
    for (let i = 0; i < V; i++) scaled[i] = logits[i] / T;
    rawProbs.set(scaled);
    softmaxInPlace(rawProbs);
  }

  const keptById = new Uint8Array(V);
  const kLimit = sampling.topK > 0 ? Math.min(V, Math.max(1, Math.round(sampling.topK))) : V;
  const pLimit = Math.max(0.05, Math.min(1, sampling.topP));

  if (T <= 1e-6) {
    keptById[top1Id] = 1;
  } else {
    let cum = 0;
    for (let r = 0; r < kLimit; r++) {
      const id = order[r];
      keptById[id] = 1;
      cum += rawProbs[id];
      if (cum >= pLimit && r >= 0) break;
    }
  }

  // Renormalize probabilities across surviving candidates
  let keptSum = 0;
  for (let i = 0; i < V; i++) if (keptById[i]) keptSum += rawProbs[i];
  const probById = new Float64Array(V);
  if (keptSum > 0) {
    for (let i = 0; i < V; i++) if (keptById[i]) probById[i] = rawProbs[i] / keptSum;
  } else {
    probById[top1Id] = 1;
    keptById[top1Id] = 1;
  }

  let entropyBits = 0;
  for (let i = 0; i < V; i++) {
    const p = probById[i];
    if (p > 1e-12) entropyBits -= p * Math.log2(p);
  }

  const candidates: ScoredCandidate[] = order.map((id, rank) => ({
    id,
    token: vocab[id],
    logit: logits[id],
    scaledLogit: scaled[id],
    rawProb: rawProbs[id],
    prob: probById[id],
    kept: keptById[id] === 1,
    rank,
  }));

  return {
    candidates,
    probById,
    keptById,
    top1Id,
    entropyBits,
    effectiveChoices: 2 ** entropyBits,
  };
}

/** Deterministically sample one token from the filtered probability distribution using `seed`. */
export function sampleCandidateToken(candidates: readonly ScoredCandidate[], seed: number): ScoredCandidate {
  const rand = new Rand(9137 + Math.abs(Math.floor(seed)) * 7919);
  const u = rand.uniform();
  let acc = 0;
  for (const c of candidates) {
    if (!c.kept || c.prob <= 0) continue;
    acc += c.prob;
    if (u <= acc) return c;
  }
  return candidates[0];
}

/** Return a copy of token `id`'s raw 16D embedding / tied Unembedding row E[id] (= W_U[id]). */
export function tokenEmbeddingOf(model: CachedInferenceModel, id: number): number[] {
  const d = model.studio.cfg.dim;
  const off = id * d;
  return Array.from({ length: d }, (_, k) => model.studio.w.tokens[off + k]);
}

/** Exact cosine similarity between two equal-length vectors. */
export function cosineVec(a: readonly number[], b: readonly number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let k = 0; k < a.length; k++) {
    dot += a[k] * b[k];
    na += a[k] * a[k];
    nb += b[k] * b[k];
  }
  const denom = Math.sqrt(na * nb);
  return denom > 0 ? dot / denom : 0;
}

/**
 * Trace one complete GPT inference step on `allIds`:
 * - Slices to the context window (`windowSize`)
 * - Runs the real Float64 2-layer GPT forward pass
 * - Extracts the 6 layer-by-layer 2D PCA positions of the LAST token's residual stream
 * - Computes Unembedding logits (W_U = Eᵀ), Temperature/Top-k/Top-p distribution & entropy
 */
export function traceInferenceStep(
  model: CachedInferenceModel,
  allIds: readonly number[],
  sampling: InferenceSampling,
): InferenceStepTrace {
  const { studio, space, windowSize } = model;
  const V = studio.cfg.V;
  const d = studio.cfg.dim;

  const safeAll = allIds.length > 0 ? [...allIds] : [0];
  const droppedCount = Math.max(0, safeAll.length - windowSize);
  const activeIds = safeAll.slice(droppedCount);
  const last = activeIds.length - 1;

  const tr = trace(studio.w, activeIds);
  const rawLogits = new Float64Array(V);
  scoresOf(studio.w, tr.z, last * d, rawLogits);

  const tokenEmbeddings: TokenEmbeddingRow[] = activeIds.map((id, pos) => {
    const eOff = id * d;
    const pOff = pos * d;
    const xOff = pos * d;
    return {
      pos,
      id,
      token: studio.vocab[id],
      embed: Array.from({ length: d }, (_, k) => studio.w.tokens[eOff + k]),
      posVec: Array.from({ length: d }, (_, k) => (studio.w.positions ? studio.w.positions[pOff + k] : 0)),
      inputVec: Array.from({ length: d }, (_, k) => tr.x[xOff + k]),
    };
  });

  const scored = scoreAndFilterLogits(rawLogits, studio.vocab, sampling);
  const top1Id = scored.top1Id;

  // Per-layer real Float64 numerical breakdowns for the last prompt token
  const L = activeIds.length;
  const heads = studio.cfg.heads;
  const headDim = d / heads;
  const ffnDim = studio.cfg.ffn;
  const stdFromR = (r: number): number => Math.sqrt(Math.max(0, 1 / (r * r) - 1e-5));

  const attnBlocks: AttnStepDetail[] = tr.blocks.map((bt, blockIdx) => {
    const headList = Array.from({ length: heads }, (_, hIdx) => {
      const rowOff = (hIdx * L + last) * L;
      return {
        head: hIdx,
        weights: activeIds.map((tokId, j) => ({
          token: studio.vocab[tokId],
          weight: bt.A[rowOff + j],
        })),
      };
    });
    return {
      block: blockIdx,
      headDim,
      lnMean: bt.m1[last],
      lnStd: stdFromR(bt.r1[last]),
      inNorm: l2NormSlice(bt.x0, last * d, d),
      deltaNorm: l2NormSlice(bt.o, last * d, d),
      outNorm: l2NormSlice(bt.x1, last * d, d),
      heads: headList,
    };
  });

  const ffnBlocks: FfnStepDetail[] = tr.blocks.map((bt, blockIdx) => {
    const uOff = last * ffnDim;
    let positiveCount = 0;
    const neurons: { neuron: number; preGelu: number; postGelu: number }[] = [];
    for (let k = 0; k < ffnDim; k++) {
      const pre = bt.u[uOff + k];
      const post = bt.g[uOff + k];
      if (pre > 0) positiveCount++;
      neurons.push({ neuron: k, preGelu: pre, postGelu: post });
    }
    neurons.sort((a, b) => Math.abs(b.postGelu) - Math.abs(a.postGelu));
    return {
      block: blockIdx,
      hiddenDim: ffnDim,
      lnMean: bt.m2[last],
      lnStd: stdFromR(bt.r2[last]),
      positiveCount,
      inNorm: l2NormSlice(bt.x1, last * d, d),
      deltaNorm: l2NormSlice(bt.f, last * d, d),
      outNorm: l2NormSlice(bt.x2, last * d, d),
      topNeurons: neurons.slice(0, 6),
    };
  });

  const Tval = Math.max(0, sampling.temperature);
  const maxScaled = Tval > 1e-6 ? scored.candidates[0].logit / Tval : scored.candidates[0].logit;
  let softmaxExpSum = 0;
  for (const c of scored.candidates) {
    if (Tval > 1e-6) softmaxExpSum += Math.exp(c.logit / Tval - maxScaled);
  }
  const softmaxRows: SoftmaxStepRow[] = scored.candidates.slice(0, 6).map((c) => {
    const scaled = Tval > 1e-6 ? c.logit / Tval : c.logit;
    const shifted = scaled - maxScaled;
    const expVal = Tval > 1e-6 ? Math.exp(shifted) : c.rank === 0 ? 1 : 0;
    return {
      id: c.id,
      token: c.token,
      logit: c.logit,
      scaled,
      shifted,
      expVal,
      rawProb: c.rawProb,
      finalProb: c.prob,
      kept: c.kept,
    };
  });

  const details: StepMathDetails = {
    scaleEmbed: studio.cfg.scale ? Math.sqrt(d) : 1,
    lnFinalMean: tr.mz[last],
    lnFinalStd: stdFromR(tr.rz[last]),
    attnBlocks,
    ffnBlocks,
    softmaxMaxLogit: scored.candidates[0].logit,
    softmaxExpSum: Tval > 1e-6 ? softmaxExpSum : 1,
    softmaxRows,
  };

  const rawStages: { id: string; labelTr: string; labelEn: string; arr: Float64Array }[] = [
    { id: "embed", labelTr: "1. Gömme (E + P)", labelEn: "1. Embed (E + P)", arr: tr.x },
    { id: "b1-attn", labelTr: "2. Blok 1 · Maskeli Dikkat", labelEn: "2. Block 1 · Causal Attn", arr: tr.blocks[0].x1 },
    { id: "b1-ffn", labelTr: "3. Blok 1 · FFN (GELU)", labelEn: "3. Block 1 · FFN (GELU)", arr: tr.blocks[0].x2 },
    { id: "b2-attn", labelTr: "4. Blok 2 · Maskeli Dikkat", labelEn: "4. Block 2 · Causal Attn", arr: tr.blocks[1].x1 },
    { id: "b2-ffn", labelTr: "5. Blok 2 · FFN (GELU)", labelEn: "5. Block 2 · FFN (GELU)", arr: tr.blocks[1].x2 },
    { id: "final-ln", labelTr: "6. Final LN → W_U (Unembed)", labelEn: "6. Final LN → W_U (Unembed)", arr: tr.z },
  ];

  const stages: LayerStage2D[] = rawStages.map((s, index) => {
    const off = last * d;
    const vec = Array.from({ length: d }, (_, k) => s.arr[off + k]);
    const [x, y] = projectToSpace2D(space, s.arr, off, d);
    const u = unitNormalize(s.arr, off, d);
    let nearestId = 0;
    let bestCos = -Infinity;
    let cosToTop1 = 0;
    for (let v = 0; v < V; v++) {
      let c = 0;
      for (let k = 0; k < d; k++) c += u[k] * space.unitE[v * d + k];
      if (v === top1Id) cosToTop1 = c;
      if (c > bestCos) {
        bestCos = c;
        nearestId = v;
      }
    }
    return {
      index,
      id: s.id,
      labelTr: s.labelTr,
      labelEn: s.labelEn,
      x,
      y,
      norm: l2NormSlice(s.arr, off, d),
      vec,
      nearestId,
      nearestToken: studio.vocab[nearestId],
      cosToTop1,
    };
  });

  return {
    allIds: safeAll,
    activeIds,
    droppedCount,
    windowSize,
    tokenEmbeddings,
    stages,
    candidates: scored.candidates,
    probById: scored.probById,
    keptById: scored.keptById,
    top1Id,
    entropyBits: scored.entropyBits,
    effectiveChoices: scored.effectiveChoices,
    details,
  };
}
