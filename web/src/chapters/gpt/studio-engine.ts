/**
 * Live Float64 mini-GPT training studio engine built directly on engines/transformer/gpt.ts.
 *
 * Unlike a canned animation, every forward activation, causal attention map, residual norm,
 * per-layer gradient norm, AdamW update delta, token probability distribution and generated
 * sample is computed live in float64 at each training step.
 */
import { Rand } from "../../engines/rand.ts";
import {
  AdamW,
  clipGradients,
  copyWeights,
  initWeights,
  lrAt,
  params,
  scoresOf,
  sequenceGrad,
  sequenceLoss,
  softmaxInPlace,
  trace,
  zeroGrads,
  type Config,
  type Trace,
  type Weights,
} from "../../engines/transformer/gpt.ts";

export type PresetId = "civil" | "pattern" | "custom";

export interface StudioOptions {
  preset: PresetId;
  lang: "tr" | "en";
  customText?: string;
  layers: number;
  heads: number;
  dim: number;
  ffn: number;
  norm: "pre" | "post";
  lr: number;
  maxSteps: number;
  seed: number;
}

export interface ModuleTelemetry {
  id: string;
  kind: "embed" | "pos" | "attn" | "ffn" | "norm" | "head";
  layer: number; // -1 for embed/pos/final norm/head
  paramCount: number;
  weightNorm: number;
  weightRms: number;
  gradNorm: number;
  deltaNorm: number;
  actNorm: number;
  /** Fraction of positive/active entries (e.g. GELU > 0 for FFN, attention concentration for Attn). */
  extraMetric: number;
  /** Small 2D weight slice (rows × cols) for live heatmap inspection. */
  sample: { rows: number; cols: number; values: number[]; maxAbs: number };
}

export interface PositionPrediction {
  pos: number;
  inputId: number;
  inputToken: string;
  targetId: number;
  targetToken: string;
  prefix: string[];
  targetProb: number;
  loss: number;
  rank: number;
  top3: { id: number; token: string; prob: number }[];
}

export interface HeadAttention {
  layer: number;
  head: number;
  size: number;
  weights: number[]; // size × size row-major
}

export interface HistoryPoint {
  step: number;
  trainLoss: number;
  valLoss: number;
  perplexity: number;
  accuracy: number;
  gradNorm: number;
  lr: number;
}

export interface NetworkSnapshot {
  step: number;
  lr: number;
  trainLoss: number;
  valLoss: number;
  perplexity: number;
  accuracy: number;
  rawGradNorm: number;
  clippedGradNorm: number;
  clipped: boolean;
  totalParams: number;
  sentenceIndex: number;
  tokens: string[];
  predictions: PositionPrediction[];
  modules: ModuleTelemetry[];
  attentions: HeadAttention[];
  /** Residual stream L2 norm at each stage (after embed, after each block, after final LN). */
  streamNorms: { label: string; value: number }[];
}

const BOS_TR = "[BAŞLA]";
const EOS_TR = "[SON]";
const BOS_EN = "[START]";
const EOS_EN = "[END]";

const CORPORA: Record<"civil" | "pattern", Record<"tr" | "en", { train: string[]; val: string[] }>> = {
  civil: {
    tr: {
      train: [
        "kolon düşey yükü zemine aktarır",
        "kiriş eğilme yükünü kolona aktarır",
        "donatı çekme gerilmesini güvenle karşılar",
        "beton basınç gerilmesini güvenle taşır",
        "temel yapı yükünü zemine aktarır",
        "perde yatay deprem yükünü taşır",
      ],
      val: ["kolon basınç yükünü zemine aktarır"],
    },
    en: {
      train: [
        "column transfers vertical load to soil",
        "beam transfers bending load to column",
        "rebar resists tension stress safely here",
        "concrete carries compression stress safely here",
        "footing transfers structural load to soil",
        "wall carries lateral seismic load safely",
      ],
      val: ["column carries compression load to soil"],
    },
  },
  pattern: {
    tr: {
      train: [
        "kolon basınç kiriş eğilme kolon basınç",
        "donatı çekme beton basınç donatı çekme",
        "temel zemin perde deprem temel zemin",
        "kiriş eğilme donatı çekme kiriş eğilme",
        "beton basınç temel zemin beton basınç",
        "perde deprem kolon basınç perde deprem",
      ],
      val: ["kolon basınç donatı çekme kolon basınç"],
    },
    en: {
      train: [
        "column crush beam bend column crush",
        "rebar pull concrete crush rebar pull",
        "footing soil wall quake footing soil",
        "beam bend rebar pull beam bend",
        "concrete crush footing soil concrete crush",
        "wall quake column crush wall quake",
      ],
      val: ["column crush rebar pull column crush"],
    },
  },
};

export const DEFAULT_CUSTOM: Record<"tr" | "en", string> = {
  tr: "kolon yükü taşır\nkiriş yükü kolona aktarır\ndonatı çekme yükünü karşılar\nbeton basınç yükünü taşır",
  en: "column carries the load\nbeam transfers load to column\nrebar resists tension load\nconcrete carries compression load",
};

function tokenizeLine(line: string): string[] {
  return line
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/^[.,;:!?]+|[.,;:!?]+$/g, ""))
    .filter(Boolean);
}

export function buildDataset(
  preset: PresetId,
  lang: "tr" | "en",
  customText?: string,
): {
  bos: string;
  eos: string;
  vocab: string[];
  idOf: Map<string, number>;
  trainSeqs: number[][];
  valSeqs: number[][];
  trainLines: string[];
} {
  const bos = lang === "tr" ? BOS_TR : BOS_EN;
  const eos = lang === "tr" ? EOS_TR : EOS_EN;
  let rawTrain: string[];
  let rawVal: string[];
  if (preset === "custom") {
    const lines = (customText ?? DEFAULT_CUSTOM[lang])
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => tokenizeLine(l).length >= 2);
    const usable = lines.length >= 2 ? lines.slice(0, 10) : DEFAULT_CUSTOM[lang].split("\n");
    rawTrain = usable;
    rawVal = [usable[0]];
  } else {
    rawTrain = CORPORA[preset][lang].train;
    rawVal = CORPORA[preset][lang].val;
  }

  const vocab: string[] = [bos, eos];
  const idOf = new Map<string, number>([
    [bos, 0],
    [eos, 1],
  ]);
  const add = (tok: string): number => {
    let id = idOf.get(tok);
    if (id === undefined) {
      id = vocab.length;
      vocab.push(tok);
      idOf.set(tok, id);
    }
    return id;
  };
  const encode = (line: string): number[] => {
    const words = tokenizeLine(line).slice(0, 10);
    return [0, ...words.map(add), 1];
  };
  const trainSeqs = rawTrain.map(encode);
  const valSeqs = rawVal.map(encode);
  return { bos, eos, vocab, idOf, trainSeqs, valSeqs, trainLines: rawTrain };
}

function l2Norm(arr: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < arr.length; i++) s += arr[i] * arr[i];
  return Math.sqrt(s);
}

function diffNorm(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

function sampleMatrix(arr: Float64Array, totalRows: number, totalCols: number, maxRows = 8, maxCols = 8): ModuleTelemetry["sample"] {
  const rows = Math.min(totalRows, maxRows);
  const cols = Math.min(totalCols, maxCols);
  const values: number[] = [];
  let maxAbs = 1e-6;
  for (let r = 0; r < rows; r++) {
    const srcR = Math.floor((r * totalRows) / rows);
    for (let c = 0; c < cols; c++) {
      const srcC = Math.floor((c * totalCols) / cols);
      const v = arr[srcR * totalCols + srcC] ?? 0;
      values.push(v);
      if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
    }
  }
  return { rows, cols, values, maxAbs };
}

/**
 * Interactive real Float64 mini-GPT trainer that captures full collective network state
 * (all blocks' weights, gradients, AdamW deltas, activations, causal attention maps,
 * and parallel next-token probabilities) at every single step.
 */
export class GptStudio {
  readonly opts: StudioOptions;
  readonly bos: string;
  readonly eos: string;
  readonly vocab: string[];
  readonly idOf: Map<string, number>;
  readonly trainSeqs: number[][];
  readonly valSeqs: number[][];
  readonly trainLines: string[];
  readonly cfg: Config;
  readonly w: Weights;
  readonly totalParams: number;
  readonly history: HistoryPoint[] = [];

  private readonly adam: AdamW;
  private lastGrads: Weights;
  private prevWeights: Weights;
  private lastRawGradNorm = 0;
  private lastClippedGradNorm = 0;
  private lastLr = 0;
  step = 0;
  inspectedSentence = 0;

  constructor(partial: Partial<StudioOptions> = {}) {
    const opts: StudioOptions = {
      preset: partial.preset ?? "civil",
      lang: partial.lang ?? "tr",
      customText: partial.customText,
      layers: partial.layers ?? 2,
      heads: partial.heads ?? 2,
      dim: partial.dim ?? 16,
      ffn: partial.ffn ?? 32,
      norm: partial.norm ?? "pre",
      lr: partial.lr ?? 0.035,
      maxSteps: partial.maxSteps ?? 180,
      seed: partial.seed ?? 7,
    };
    this.opts = opts;
    const ds = buildDataset(opts.preset, opts.lang, opts.customText);
    this.bos = ds.bos;
    this.eos = ds.eos;
    this.vocab = ds.vocab;
    this.idOf = ds.idOf;
    this.trainSeqs = ds.trainSeqs;
    this.valSeqs = ds.valSeqs;
    this.trainLines = ds.trainLines;

    const maxLen = Math.max(...this.trainSeqs.map((s) => s.length), ...this.valSeqs.map((s) => s.length), 12);
    this.cfg = {
      V: this.vocab.length,
      dim: opts.dim,
      heads: opts.heads,
      layers: opts.layers,
      context: maxLen,
      ffn: opts.ffn,
      positions: "learned",
      scale: false,
      norm: opts.norm,
      residual: true,
      attention: true,
      causal: true,
      tied: true,
      initTokens: 0.25,
      initPositions: 0.08,
    };

    const rand = new Rand(opts.seed);
    this.w = initWeights(this.cfg, rand);
    this.prevWeights = copyWeights(this.w);
    this.lastGrads = zeroGrads(this.w);
    this.totalParams = params(this.w).reduce((sum, p) => sum + p.data.length, 0);
    this.adam = new AdamW({ lr: opts.lr, betas: [0.9, 0.98], weightDecay: 0.01 });
    this.lastLr = lrAt(0, opts.lr, 12, opts.maxSteps);

    // Record step-0 baseline snapshot (untrained random weights)
    const snap0 = this.snapshot();
    this.history.push({
      step: 0,
      trainLoss: snap0.trainLoss,
      valLoss: snap0.valLoss,
      perplexity: snap0.perplexity,
      accuracy: snap0.accuracy,
      gradNorm: 0,
      lr: this.lastLr,
    });
  }

  /** Evaluates mean cross-entropy loss and top-1 accuracy across a list of token sequences. */
  private evaluateAll(seqs: number[][]): { loss: number; accuracy: number } {
    let totalLoss = 0;
    let totalTokens = 0;
    let correct = 0;
    const z = new Float64Array(this.cfg.V);
    for (const seq of seqs) {
      const L = seq.length - 1;
      const ids = seq.slice(0, L);
      const targets = seq.slice(1);
      const tr = trace(this.w, ids);
      for (let t = 0; t < L; t++) {
        scoresOf(this.w, tr.z, t * this.cfg.dim, z);
        let best = 0;
        let max = -Infinity;
        for (let v = 0; v < this.cfg.V; v++) {
          if (z[v] > max) {
            max = z[v];
            best = v;
          }
        }
        if (best === targets[t]) correct++;
        let sum = 0;
        for (let v = 0; v < this.cfg.V; v++) sum += Math.exp(z[v] - max);
        totalLoss += max + Math.log(sum) - z[targets[t]];
        totalTokens++;
      }
    }
    return { loss: totalLoss / Math.max(1, totalTokens), accuracy: correct / Math.max(1, totalTokens) };
  }

  /** Runs one complete next-token training step (forward + backward + clip + AdamW) over all training sentences. */
  stepOnce(): NetworkSnapshot {
    this.prevWeights = copyWeights(this.w);
    const g = zeroGrads(this.w);
    let totalTargets = 0;
    for (const seq of this.trainSeqs) totalTargets += seq.length - 1;
    const weight = 1 / Math.max(1, totalTargets);

    for (const seq of this.trainSeqs) {
      const L = seq.length - 1;
      sequenceGrad(this.w, seq.slice(0, L), seq.slice(1), weight, g);
    }

    const rawNorm = clipGradients(g, 1.0);
    const clippedNorm = Math.min(rawNorm, 1.0);
    const lr = lrAt(this.step, this.opts.lr, 12, Math.max(this.opts.maxSteps, this.step + 20));
    this.adam.step(this.w, g, lr);

    this.lastGrads = g;
    this.lastRawGradNorm = rawNorm;
    this.lastClippedGradNorm = clippedNorm;
    this.lastLr = lr;
    this.step++;

    const snap = this.snapshot();
    this.history.push({
      step: this.step,
      trainLoss: snap.trainLoss,
      valLoss: snap.valLoss,
      perplexity: snap.perplexity,
      accuracy: snap.accuracy,
      gradNorm: rawNorm,
      lr,
    });
    return snap;
  }

  /** Computes the complete collective state of the network right now. */
  snapshot(sentenceIdx = this.inspectedSentence): NetworkSnapshot {
    const idx = Math.max(0, Math.min(this.trainSeqs.length - 1, sentenceIdx));
    this.inspectedSentence = idx;
    const seq = this.trainSeqs[idx];
    const L = seq.length - 1;
    const ids = seq.slice(0, L);
    const targets = seq.slice(1);
    const tr: Trace = trace(this.w, ids);
    const { dim: d, V, heads } = this.cfg;

    // 1. Parallel next-token predictions for every position t = 0 .. L-1
    const predictions: PositionPrediction[] = [];
    const scores = new Float64Array(V);
    for (let t = 0; t < L; t++) {
      scoresOf(this.w, tr.z, t * d, scores);
      const probs = Float64Array.from(scores);
      softmaxInPlace(probs);
      const targetId = targets[t];
      const targetProb = Math.max(1e-9, probs[targetId]);
      const loss = -Math.log(targetProb);
      const ranked = Array.from({ length: V }, (_, id) => ({ id, token: this.vocab[id], prob: probs[id] })).sort((a, b) => b.prob - a.prob);
      const rank = ranked.findIndex((r) => r.id === targetId) + 1;
      predictions.push({
        pos: t,
        inputId: ids[t],
        inputToken: this.vocab[ids[t]],
        targetId,
        targetToken: this.vocab[targetId],
        prefix: ids.slice(0, t + 1).map((id) => this.vocab[id]),
        targetProb,
        loss,
        rank,
        top3: ranked.slice(0, 3),
      });
    }

    // 2. All layers × all heads causal attention matrices
    const attentions: HeadAttention[] = [];
    tr.blocks.forEach((bt, l) => {
      for (let h = 0; h < heads; h++) {
        const start = h * L * L;
        attentions.push({
          layer: l,
          head: h,
          size: L,
          weights: Array.from(bt.A.subarray(start, start + L * L)),
        });
      }
    });

    // 3. Per-module telemetry across the whole network
    const modules: ModuleTelemetry[] = [];
    const combineNorm = (...arrs: (Float64Array | null | undefined)[]) => {
      let s = 0;
      let count = 0;
      for (const a of arrs) {
        if (!a) continue;
        count += a.length;
        for (let i = 0; i < a.length; i++) s += a[i] * a[i];
      }
      return { norm: Math.sqrt(s), rms: Math.sqrt(s / Math.max(1, count)), count };
    };
    const combineDiff = (pairs: [Float64Array | null | undefined, Float64Array | null | undefined][]) => {
      let s = 0;
      for (const [a, b] of pairs) {
        if (!a || !b) continue;
        const dn = diffNorm(a, b);
        s += dn * dn;
      }
      return Math.sqrt(s);
    };

    // Token Embedding E
    const embW = combineNorm(this.w.tokens);
    const embG = combineNorm(this.lastGrads.tokens);
    modules.push({
      id: "embed",
      kind: "embed",
      layer: -1,
      paramCount: embW.count,
      weightNorm: embW.norm,
      weightRms: embW.rms,
      gradNorm: embG.norm,
      deltaNorm: diffNorm(this.w.tokens, this.prevWeights.tokens),
      actNorm: l2Norm(tr.x) / Math.sqrt(L),
      extraMetric: V,
      sample: sampleMatrix(this.w.tokens, V, d),
    });

    // Positional Embedding P
    if (this.w.positions && this.prevWeights.positions && this.lastGrads.positions) {
      const posW = combineNorm(this.w.positions);
      const posG = combineNorm(this.lastGrads.positions);
      modules.push({
        id: "pos",
        kind: "pos",
        layer: -1,
        paramCount: posW.count,
        weightNorm: posW.norm,
        weightRms: posW.rms,
        gradNorm: posG.norm,
        deltaNorm: diffNorm(this.w.positions, this.prevWeights.positions),
        actNorm: l2Norm(this.w.positions.subarray(0, L * d)) / Math.sqrt(L),
        extraMetric: this.cfg.context,
        sample: sampleMatrix(this.w.positions, Math.min(this.cfg.context, L), d),
      });
    }

    // Transformer Decoder Blocks
    this.w.blocks.forEach((b, l) => {
      const gb = this.lastGrads.blocks[l];
      const pb = this.prevWeights.blocks[l];
      const bt = tr.blocks[l];

      // Attention sub-layer
      const aW = combineNorm(b.norm1?.w, b.norm1?.b, b.qkv?.W, b.qkv?.b, b.out?.W, b.out?.b);
      const aG = combineNorm(gb.norm1?.w, gb.norm1?.b, gb.qkv?.W, gb.qkv?.b, gb.out?.W, gb.out?.b);
      const aD = combineDiff([
        [b.norm1?.w, pb.norm1?.w],
        [b.qkv?.W, pb.qkv?.W],
        [b.out?.W, pb.out?.W],
      ]);
      // Peakiness = mean max attention weight across rows & heads (1.0 = laser focused, 1/k = uniform)
      let maxSum = 0;
      for (let h = 0; h < heads; h++) {
        for (let r = 0; r < L; r++) {
          let m = 0;
          const off = (h * L + r) * L;
          for (let c = 0; c <= r; c++) if (bt.A[off + c] > m) m = bt.A[off + c];
          maxSum += m;
        }
      }
      modules.push({
        id: `b${l}-attn`,
        kind: "attn",
        layer: l,
        paramCount: aW.count,
        weightNorm: aW.norm,
        weightRms: aW.rms,
        gradNorm: aG.norm,
        deltaNorm: aD,
        actNorm: l2Norm(bt.o) / Math.sqrt(L),
        extraMetric: maxSum / Math.max(1, heads * L),
        sample: sampleMatrix(b.qkv!.W, 3 * d, d),
      });

      // FFN sub-layer
      const fW = combineNorm(b.norm2?.w, b.norm2?.b, b.up?.W, b.up?.b, b.down?.W, b.down?.b);
      const fG = combineNorm(gb.norm2?.w, gb.norm2?.b, gb.up?.W, gb.up?.b, gb.down?.W, gb.down?.b);
      const fD = combineDiff([
        [b.norm2?.w, pb.norm2?.w],
        [b.up?.W, pb.up?.W],
        [b.down?.W, pb.down?.W],
      ]);
      let posAct = 0;
      for (let i = 0; i < bt.g.length; i++) if (bt.g[i] > 0.05) posAct++;
      modules.push({
        id: `b${l}-ffn`,
        kind: "ffn",
        layer: l,
        paramCount: fW.count,
        weightNorm: fW.norm,
        weightRms: fW.rms,
        gradNorm: fG.norm,
        deltaNorm: fD,
        actNorm: l2Norm(bt.f) / Math.sqrt(L),
        extraMetric: posAct / Math.max(1, bt.g.length),
        sample: sampleMatrix(b.up!.W, this.cfg.ffn, d),
      });
    });

    // Final LayerNorm (Pre-LN) or Tied Output Head
    if (this.w.norm && this.prevWeights.norm && this.lastGrads.norm) {
      const nW = combineNorm(this.w.norm.w, this.w.norm.b);
      const nG = combineNorm(this.lastGrads.norm.w, this.lastGrads.norm.b);
      modules.push({
        id: "final-norm",
        kind: "norm",
        layer: -1,
        paramCount: nW.count,
        weightNorm: nW.norm,
        weightRms: nW.rms,
        gradNorm: nG.norm,
        deltaNorm: combineDiff([
          [this.w.norm.w, this.prevWeights.norm.w],
          [this.w.norm.b, this.prevWeights.norm.b],
        ]),
        actNorm: l2Norm(tr.z) / Math.sqrt(L),
        extraMetric: 1,
        sample: sampleMatrix(this.w.norm.w, 1, d, 1, 8),
      });
    }

    // LM Head (tied to Eᵀ)
    modules.push({
      id: "lm-head",
      kind: "head",
      layer: -1,
      paramCount: 0, // weight-tied to Eᵀ
      weightNorm: embW.norm,
      weightRms: embW.rms,
      gradNorm: embG.norm,
      deltaNorm: diffNorm(this.w.tokens, this.prevWeights.tokens),
      actNorm: l2Norm(tr.z) / Math.sqrt(L),
      extraMetric: V,
      sample: sampleMatrix(this.w.tokens, V, d),
    });

    // 4. Residual stream norms across depth
    const streamNorms: { label: string; value: number }[] = [{ label: "E + P", value: l2Norm(tr.x) / Math.sqrt(L) }];
    tr.blocks.forEach((bt, l) => {
      streamNorms.push({ label: `B${l + 1} · Attn`, value: l2Norm(bt.x1) / Math.sqrt(L) });
      streamNorms.push({ label: `B${l + 1} · FFN`, value: l2Norm(bt.x2) / Math.sqrt(L) });
    });
    streamNorms.push({ label: "Out", value: l2Norm(tr.z) / Math.sqrt(L) });

    // 5. Global train & val loss
    const trEval = this.evaluateAll(this.trainSeqs);
    let valTotal = 0;
    let valCount = 0;
    for (const seq of this.valSeqs) {
      const len = seq.length - 1;
      valTotal += sequenceLoss(this.w, seq.slice(0, len), seq.slice(1));
      valCount += len;
    }
    const valLoss = valTotal / Math.max(1, valCount);

    return {
      step: this.step,
      lr: this.lastLr,
      trainLoss: trEval.loss,
      valLoss,
      perplexity: Math.exp(Math.min(12, trEval.loss)),
      accuracy: trEval.accuracy,
      rawGradNorm: this.lastRawGradNorm,
      clippedGradNorm: this.lastClippedGradNorm,
      clipped: this.lastRawGradNorm > 1.0,
      totalParams: this.totalParams,
      sentenceIndex: idx,
      tokens: seq.map((id) => this.vocab[id]),
      predictions,
      modules,
      attentions,
      streamNorms,
    };
  }

  /** Generates a continuation autoregressively using the current weights. */
  generate(startWord: string, maxNewTokens = 7, temperature = 0, sampleSeed = 0): { tokens: string[]; probs: number[] } {
    const startId = this.idOf.get(startWord.toLowerCase());
    const ids: number[] = startId !== undefined ? [0, startId] : [0];
    const probs: number[] = startId !== undefined ? [1, 1] : [1];
    const rand = new Rand(101 + this.step + sampleSeed * 37);
    const z = new Float64Array(this.cfg.V);

    for (let k = 0; k < maxNewTokens && ids.length < this.cfg.context; k++) {
      const tr = trace(this.w, ids);
      scoresOf(this.w, tr.z, (ids.length - 1) * this.cfg.dim, z);
      const p = Float64Array.from(z);
      if (temperature > 0) for (let i = 0; i < p.length; i++) p[i] /= temperature;
      softmaxInPlace(p);

      let chosen = 0;
      if (temperature <= 0) {
        for (let v = 1; v < p.length; v++) if (p[v] > p[chosen]) chosen = v;
      } else {
        const u = rand.uniform();
        let acc = 0;
        chosen = p.length - 1;
        for (let v = 0; v < p.length; v++) {
          acc += p[v];
          if (u <= acc) {
            chosen = v;
            break;
          }
        }
      }
      ids.push(chosen);
      probs.push(p[chosen]);
      if (chosen === 1) break; // [SON] / [END]
    }
    return { tokens: ids.map((id) => this.vocab[id]), probs };
  }
}

/** Parameter count formula for a Pre-LN GPT with tied embeddings and learned positions. */
export function gptFormulaParams(layers: number, dim: number, vocab: number, context: number, ffn = 4 * dim): number {
  const emb = vocab * dim + context * dim;
  const perBlock =
    2 * (2 * dim) + // norm1 + norm2
    (dim * 3 * dim + 3 * dim) + // qkv
    (dim * dim + dim) + // out
    (dim * ffn + ffn) + // up
    (ffn * dim + dim); // down
  const finalNorm = 2 * dim;
  return emb + layers * perBlock + finalNorm;
}
