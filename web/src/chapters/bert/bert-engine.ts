/**
 * Live Float64 Bidirectional BERT Masked Language Modeling (MLM) engine built directly on
 * engines/transformer/gpt.ts with `causal: false` and masked-position-only loss (`lossMask`).
 *
 * Every forward activation, full T × T bidirectional attention map, left-vs-right context share,
 * masked cross-entropy loss, per-layer gradient norm, AdamW update delta, and live [MASK] probe
 * is computed in exact float64 at each training step.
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
  softmaxInPlace,
  trace,
  zeroGrads,
  type Config,
  type Trace,
  type Weights,
} from "../../engines/transformer/gpt.ts";

export type BertPresetId = "civil" | "rightctx" | "custom";
export type MaskPolicy = "80-10-10" | "100-mask";

export interface BertStudioOptions {
  preset: BertPresetId;
  lang: "tr" | "en";
  customText?: string;
  layers: number;
  heads: number;
  dim: number;
  ffn: number;
  maskPolicy: MaskPolicy;
  lr: number;
  maxSteps: number;
  seed: number;
}

export interface BertModuleTelemetry {
  id: string;
  kind: "embed" | "pos" | "attn" | "ffn" | "norm" | "head";
  layer: number;
  paramCount: number;
  weightNorm: number;
  weightRms: number;
  gradNorm: number;
  deltaNorm: number;
  actNorm: number;
  /** Attn: share of [MASK] attention looking RIGHT (j > maskPos); FFN: active GELU ratio. */
  extraMetric: number;
  sample: { rows: number; cols: number; values: number[]; maxAbs: number };
}

export interface MaskedCaseResult {
  sentenceIdx: number;
  maskPos: number;
  leftTokens: string[];
  rightTokens: string[];
  shownToken: string; // [MASK], random token, or original (under 80/10/10)
  corruptionKind: "mask" | "random" | "keep";
  targetId: number;
  targetToken: string;
  targetProb: number;
  loss: number;
  rank: number;
  top3: { id: number; token: string; prob: number }[];
}

export interface BertHeadAttention {
  layer: number;
  head: number;
  size: number;
  maskPos: number;
  /** Full size × size bidirectional attention matrix (row-major). */
  weights: number[];
  /** For the [MASK] row: total weight assigned to left (j < maskPos), self, and right (j > maskPos). */
  leftShare: number;
  selfShare: number;
  rightShare: number;
}

export interface BertHistoryPoint {
  step: number;
  trainLoss: number;
  valLoss: number;
  perplexity: number;
  accuracy: number;
  gradNorm: number;
  rightAttnShare: number;
  lr: number;
}

export interface BertSnapshot {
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
  inspectedIdx: number;
  inspectedMaskPos: number;
  inspectedTokens: string[];
  cases: MaskedCaseResult[];
  modules: BertModuleTelemetry[];
  attentions: BertHeadAttention[];
  streamNorms: { label: string; value: number }[];
  leftAttnShare: number;
  rightAttnShare: number;
}

export interface MaskProbeResult {
  tokens: string[];
  maskPos: number;
  targetToken: string;
  targetProb: number;
  loss: number;
  top4: { id: number; token: string; prob: number }[];
}

export const CLS_TOK = "[CLS]";
export const SEP_TOK = "[SEP]";
export const MASK_TOK = "[MASK]";

const BERT_CORPORA: Record<
  "civil" | "rightctx",
  Record<"tr" | "en", { train: { line: string; focus: number }[]; val: { line: string; focus: number }[] }>
> = {
  civil: {
    tr: {
      train: [
        { line: "yapı deprem yüküne güvenle dayanır", focus: 2 },
        { line: "yapı yeraltı suyuna güvenle dayanır", focus: 2 },
        { line: "donatı çekme gerilmesini güvenle karşılar", focus: 2 },
        { line: "beton basınç gerilmesini güvenle taşır", focus: 2 },
        { line: "kolon düşey yükü zemine aktarır", focus: 2 },
        { line: "perde yatay yükü temele aktarır", focus: 2 },
      ],
      val: [{ line: "yapı deprem yükünü güvenle karşılar", focus: 2 }],
    },
    en: {
      train: [
        { line: "frame resists seismic load safely here", focus: 3 },
        { line: "frame resists ground water safely here", focus: 3 },
        { line: "rebar resists tension stress safely here", focus: 3 },
        { line: "concrete carries compression stress safely here", focus: 3 },
        { line: "column transfers vertical load to soil", focus: 3 },
        { line: "wall transfers lateral load to footing", focus: 3 },
      ],
      val: [{ line: "frame resists seismic load safely soil", focus: 3 }],
    },
  },
  rightctx: {
    tr: {
      train: [
        { line: "test c30 beton dayanımı verdi", focus: 2 },
        { line: "test s420 çelik dayanımı verdi", focus: 2 },
        { line: "kayıt 18 mm yer değiştirme gösterdi", focus: 2 },
        { line: "kayıt 28 gün kür süresi gösterdi", focus: 2 },
        { line: "numune ikinci okumada çatlak verdi", focus: 2 },
        { line: "numune birinci dökümde priz aldı", focus: 2 },
      ],
      val: [{ line: "test c30 beton sonucu verdi", focus: 2 }],
    },
    en: {
      train: [
        { line: "test c30 concrete strength passed", focus: 2 },
        { line: "test s420 steel strength passed", focus: 2 },
        { line: "record 18 mm drift measured", focus: 2 },
        { line: "record 28 day cure measured", focus: 2 },
        { line: "sample second reading cracked here", focus: 2 },
        { line: "sample first pour hardened here", focus: 2 },
      ],
      val: [{ line: "test c30 concrete measured passed", focus: 2 }],
    },
  },
};

export const DEFAULT_BERT_CUSTOM: Record<"tr" | "en", string> = {
  tr: "yapı deprem yüküne dayanır\nyapı yeraltı suyuna dayanır\ndonatı çekme gerilmesini karşılar\nbeton basınç gerilmesini taşır",
  en: "frame resists seismic load safely\nframe resists ground water safely\nrebar resists tension stress safely\nconcrete carries compression stress safely",
};

function splitWords(line: string): string[] {
  return line
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/^[.,;:!?]+|[.,;:!?]+$/g, ""))
    .filter(Boolean);
}

export function buildBertDataset(preset: BertPresetId, lang: "tr" | "en", customText?: string) {
  let rawTrain: { line: string; focus: number }[];
  let rawVal: { line: string; focus: number }[];
  if (preset === "custom") {
    const lines = (customText ?? DEFAULT_BERT_CUSTOM[lang])
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => splitWords(l).length >= 3);
    const usable = lines.length >= 2 ? lines.slice(0, 8) : DEFAULT_BERT_CUSTOM[lang].split("\n");
    rawTrain = usable.map((line) => ({ line, focus: 2 }));
    rawVal = [{ line: usable[0], focus: 2 }];
  } else {
    rawTrain = BERT_CORPORA[preset][lang].train;
    rawVal = BERT_CORPORA[preset][lang].val;
  }

  const vocab: string[] = [CLS_TOK, SEP_TOK, MASK_TOK];
  const idOf = new Map<string, number>([
    [CLS_TOK, 0],
    [SEP_TOK, 1],
    [MASK_TOK, 2],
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
  const encode = (line: string): number[] => [0, ...splitWords(line).slice(0, 8).map(add), 1];
  const trainSeqs = rawTrain.map((r) => encode(r.line));
  const valSeqs = rawVal.map((r) => encode(r.line));
  const trainFocus = rawTrain.map((r, i) => Math.max(1, Math.min(trainSeqs[i].length - 2, r.focus)));
  const valFocus = rawVal.map((r, i) => Math.max(1, Math.min(valSeqs[i].length - 2, r.focus)));
  return {
    vocab,
    idOf,
    trainSeqs,
    valSeqs,
    trainFocus,
    valFocus,
    trainLines: rawTrain.map((r) => r.line),
  };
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

function sampleMatrix(arr: Float64Array, totalRows: number, totalCols: number, maxRows = 8, maxCols = 8) {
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
 * Live Float64 Bidirectional BERT MLM Studio.
 * Uses `causal: false` so every token sees ALL left and right context simultaneously,
 * and computes cross-entropy loss ONLY on masked positions via `sequenceGrad(..., lossMask)`.
 */
export class BertStudio {
  readonly opts: BertStudioOptions;
  readonly vocab: string[];
  readonly idOf: Map<string, number>;
  readonly trainSeqs: number[][];
  readonly valSeqs: number[][];
  readonly trainFocus: number[];
  readonly valFocus: number[];
  readonly trainLines: string[];
  readonly cfg: Config;
  readonly w: Weights;
  readonly totalParams: number;
  readonly history: BertHistoryPoint[] = [];

  private readonly adam: AdamW;
  private readonly maskRand: Rand;
  private lastGrads: Weights;
  private prevWeights: Weights;
  private lastRawGradNorm = 0;
  private lastClippedGradNorm = 0;
  private lastLr = 0;
  step = 0;
  inspectedIdx = 0;

  constructor(partial: Partial<BertStudioOptions> = {}) {
    const opts: BertStudioOptions = {
      preset: partial.preset ?? "civil",
      lang: partial.lang ?? "tr",
      customText: partial.customText,
      layers: partial.layers ?? 2,
      heads: partial.heads ?? 2,
      dim: partial.dim ?? 16,
      ffn: partial.ffn ?? 32,
      maskPolicy: partial.maskPolicy ?? "80-10-10",
      lr: partial.lr ?? 0.035,
      maxSteps: partial.maxSteps ?? 180,
      seed: partial.seed ?? 11,
    };
    this.opts = opts;
    const ds = buildBertDataset(opts.preset, opts.lang, opts.customText);
    this.vocab = ds.vocab;
    this.idOf = ds.idOf;
    this.trainSeqs = ds.trainSeqs;
    this.valSeqs = ds.valSeqs;
    this.trainFocus = ds.trainFocus;
    this.valFocus = ds.valFocus;
    this.trainLines = ds.trainLines;

    const maxLen = Math.max(...this.trainSeqs.map((s) => s.length), ...this.valSeqs.map((s) => s.length), 10);
    this.cfg = {
      V: this.vocab.length,
      dim: opts.dim,
      heads: opts.heads,
      layers: opts.layers,
      context: maxLen,
      ffn: opts.ffn,
      positions: "learned",
      scale: false,
      norm: "pre",
      residual: true,
      attention: true,
      causal: false, // <-- FULL BIDIRECTIONAL ENCODER!
      tied: true,
      initTokens: 0.25,
      initPositions: 0.08,
    };

    const rand = new Rand(opts.seed);
    this.maskRand = new Rand(opts.seed + 99);
    this.w = initWeights(this.cfg, rand);
    this.prevWeights = copyWeights(this.w);
    this.lastGrads = zeroGrads(this.w);
    this.totalParams = params(this.w).reduce((sum, p) => sum + p.data.length, 0);
    this.adam = new AdamW({ lr: opts.lr, betas: [0.9, 0.98], weightDecay: 0.01 });
    this.lastLr = lrAt(0, opts.lr, 10, opts.maxSteps);

    const snap0 = this.snapshot(0);
    this.history.push({
      step: 0,
      trainLoss: snap0.trainLoss,
      valLoss: snap0.valLoss,
      perplexity: snap0.perplexity,
      accuracy: snap0.accuracy,
      gradNorm: 0,
      rightAttnShare: snap0.rightAttnShare,
      lr: this.lastLr,
    });
  }

  /** Builds a corrupted MLM input for sequence `seq` at `maskPos` using the configured masking rule. */
  private corruptAt(seq: number[], maskPos: number, rand: Rand): { input: number[]; kind: "mask" | "random" | "keep" } {
    const input = seq.slice();
    if (this.opts.maskPolicy === "100-mask") {
      input[maskPos] = 2; // [MASK]
      return { input, kind: "mask" };
    }
    const u = rand.uniform();
    if (u < 0.8) {
      input[maskPos] = 2;
      return { input, kind: "mask" };
    }
    if (u < 0.9) {
      // Pick a random non-special token different from the original
      const contentCount = Math.max(1, this.vocab.length - 3);
      let pick = 3 + Math.floor(rand.uniform() * contentCount);
      if (pick === seq[maskPos] && contentCount > 1) pick = 3 + ((pick - 3 + 1) % contentCount);
      input[maskPos] = pick;
      return { input, kind: "random" };
    }
    return { input, kind: "keep" };
  }

  /** Executes one complete MLM training step across all content positions with masked-only loss! */
  stepOnce(): BertSnapshot {
    this.prevWeights = copyWeights(this.w);
    const g = zeroGrads(this.w);

    // For fast, crystal-clear convergence on every word (including the focus disambiguation slots),
    // sample 2 masked slots per sentence per step (always including the focus slot + 1 rotating slot).
    const examples: { input: number[]; targets: number[]; mask: Uint8Array }[] = [];
    this.trainSeqs.forEach((seq, si) => {
      const contentLen = seq.length - 2; // positions 1 .. seq.length-2
      const focusPos = this.trainFocus[si];
      const altPos = 1 + ((this.step + si) % Math.max(1, contentLen));
      const positions = altPos === focusPos ? [focusPos] : [focusPos, altPos];
      for (const pos of positions) {
        const { input } = this.corruptAt(seq, pos, this.maskRand);
        const mask = new Uint8Array(seq.length);
        mask[pos] = 1;
        examples.push({ input, targets: seq, mask });
      }
    });

    const weight = 1 / Math.max(1, examples.length);
    for (const ex of examples) {
      sequenceGrad(this.w, ex.input, ex.targets, weight, g, undefined, undefined, ex.mask);
    }

    const rawNorm = clipGradients(g, 1.0);
    const clippedNorm = Math.min(rawNorm, 1.0);
    const lr = lrAt(this.step, this.opts.lr, 10, Math.max(this.opts.maxSteps, this.step + 20));
    this.adam.step(this.w, g, lr);

    this.lastGrads = g;
    this.lastRawGradNorm = rawNorm;
    this.lastClippedGradNorm = clippedNorm;
    this.lastLr = lr;
    this.step++;

    const snap = this.snapshot(this.inspectedIdx);
    this.history.push({
      step: this.step,
      trainLoss: snap.trainLoss,
      valLoss: snap.valLoss,
      perplexity: snap.perplexity,
      accuracy: snap.accuracy,
      gradNorm: rawNorm,
      rightAttnShare: snap.rightAttnShare,
      lr,
    });
    return snap;
  }

  /** Evaluates [MASK] prediction for every sentence's focus position + captures full collective network state. */
  snapshot(inspectedIdx = this.inspectedIdx): BertSnapshot {
    const idx = Math.max(0, Math.min(this.trainSeqs.length - 1, inspectedIdx));
    this.inspectedIdx = idx;
    const { dim: d, V, heads } = this.cfg;
    const scores = new Float64Array(V);

    // 1. Evaluate every training sentence's focus slot.
    // Under 80/10/10 policy, showcase real corrupted inputs honestly: mostly [MASK], plus 1 random-replaced
    // and 1 unchanged case when >= 6 sentences exist (so Table 2 matches the active training policy!).
    const cases: MaskedCaseResult[] = [];
    let trainLossSum = 0;
    let trainHits = 0;
    const totalCases = this.trainSeqs.length;
    const contentCount = Math.max(1, V - 3);
    this.trainSeqs.forEach((seq, si) => {
      const mPos = this.trainFocus[si];
      const targetId = seq[mPos];
      const masked = seq.slice();
      let corruptionKind: "mask" | "random" | "keep" = "mask";
      let shownToken = MASK_TOK;
      if (this.opts.maskPolicy === "80-10-10" && totalCases >= 6 && si === totalCases - 2) {
        let pick = 3 + ((si * 7 + 5) % contentCount);
        if (pick === targetId && contentCount > 1) pick = 3 + ((pick - 3 + 1) % contentCount);
        masked[mPos] = pick;
        corruptionKind = "random";
        shownToken = this.vocab[pick];
      } else if (this.opts.maskPolicy === "80-10-10" && totalCases >= 6 && si === totalCases - 1) {
        masked[mPos] = targetId;
        corruptionKind = "keep";
        shownToken = this.vocab[targetId];
      } else {
        masked[mPos] = 2; // [MASK]
      }
      const tr = trace(this.w, masked);
      scoresOf(this.w, tr.z, mPos * d, scores);
      const probs = Float64Array.from(scores);
      softmaxInPlace(probs);
      const targetProb = Math.max(1e-9, probs[targetId]);
      const loss = -Math.log(targetProb);
      const ranked = Array.from({ length: V }, (_, id) => ({ id, token: this.vocab[id], prob: probs[id] })).sort((a, b) => b.prob - a.prob);
      const rank = ranked.findIndex((r) => r.id === targetId) + 1;
      trainLossSum += loss;
      if (rank === 1) trainHits++;
      cases.push({
        sentenceIdx: si,
        maskPos: mPos,
        leftTokens: seq.slice(0, mPos).map((id) => this.vocab[id]),
        rightTokens: seq.slice(mPos + 1).map((id) => this.vocab[id]),
        shownToken,
        corruptionKind,
        targetId,
        targetToken: this.vocab[targetId],
        targetProb,
        loss,
        rank,
        top3: ranked.slice(0, 3),
      });
    });

    // Validation MLM loss
    let valLossSum = 0;
    this.valSeqs.forEach((seq, vi) => {
      const mPos = this.valFocus[vi];
      const masked = seq.slice();
      masked[mPos] = 2;
      const tr = trace(this.w, masked);
      scoresOf(this.w, tr.z, mPos * d, scores);
      const probs = Float64Array.from(scores);
      softmaxInPlace(probs);
      valLossSum += -Math.log(Math.max(1e-9, probs[seq[mPos]]));
    });

    const trainLoss = trainLossSum / Math.max(1, cases.length);
    const valLoss = valLossSum / Math.max(1, this.valSeqs.length);
    const accuracy = trainHits / Math.max(1, cases.length);

    // 2. Full bidirectional trace on inspected sentence
    const inspSeq = this.trainSeqs[idx];
    const inspMaskPos = this.trainFocus[idx];
    const inspMasked = inspSeq.slice();
    inspMasked[inspMaskPos] = 2;
    const L = inspMasked.length;
    const tr: Trace = trace(this.w, inspMasked);

    // 3. Full T × T bidirectional attention maps + left/self/right context shares for [MASK]
    const attentions: BertHeadAttention[] = [];
    let leftTotal = 0;
    let rightTotal = 0;
    tr.blocks.forEach((bt, l) => {
      for (let h = 0; h < heads; h++) {
        const start = h * L * L;
        const mat = Array.from(bt.A.subarray(start, start + L * L));
        let leftS = 0;
        let selfS = 0;
        let rightS = 0;
        for (let c = 0; c < L; c++) {
          const v = mat[inspMaskPos * L + c];
          if (c < inspMaskPos) leftS += v;
          else if (c === inspMaskPos) selfS += v;
          else rightS += v;
        }
        leftTotal += leftS;
        rightTotal += rightS;
        attentions.push({
          layer: l,
          head: h,
          size: L,
          maskPos: inspMaskPos,
          weights: mat,
          leftShare: leftS,
          selfShare: selfS,
          rightShare: rightS,
        });
      }
    });
    const totalHeads = Math.max(1, attentions.length);

    // 4. Whole-network per-module telemetry
    const modules: BertModuleTelemetry[] = [];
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

    this.w.blocks.forEach((b, l) => {
      const gb = this.lastGrads.blocks[l];
      const pb = this.prevWeights.blocks[l];
      const bt = tr.blocks[l];

      const aW = combineNorm(b.norm1?.w, b.norm1?.b, b.qkv?.W, b.qkv?.b, b.out?.W, b.out?.b);
      const aG = combineNorm(gb.norm1?.w, gb.norm1?.b, gb.qkv?.W, gb.qkv?.b, gb.out?.W, gb.out?.b);
      const aD = combineDiff([
        [b.norm1?.w, pb.norm1?.w],
        [b.qkv?.W, pb.qkv?.W],
        [b.out?.W, pb.out?.W],
      ]);
      const layerHeads = attentions.filter((a) => a.layer === l);
      const rightAvg = layerHeads.reduce((acc, a) => acc + a.rightShare, 0) / Math.max(1, layerHeads.length);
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
        extraMetric: rightAvg,
        sample: sampleMatrix(b.qkv!.W, 3 * d, d),
      });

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

    modules.push({
      id: "mlm-head",
      kind: "head",
      layer: -1,
      paramCount: 0,
      weightNorm: embW.norm,
      weightRms: embW.rms,
      gradNorm: embG.norm,
      deltaNorm: diffNorm(this.w.tokens, this.prevWeights.tokens),
      actNorm: l2Norm(tr.z) / Math.sqrt(L),
      extraMetric: V,
      sample: sampleMatrix(this.w.tokens, V, d),
    });

    const streamNorms: { label: string; value: number }[] = [{ label: "E + P", value: l2Norm(tr.x) / Math.sqrt(L) }];
    tr.blocks.forEach((bt, l) => {
      streamNorms.push({ label: `B${l + 1} · Bi-Attn`, value: l2Norm(bt.x1) / Math.sqrt(L) });
      streamNorms.push({ label: `B${l + 1} · FFN`, value: l2Norm(bt.x2) / Math.sqrt(L) });
    });
    streamNorms.push({ label: "MLM", value: l2Norm(tr.z) / Math.sqrt(L) });

    return {
      step: this.step,
      lr: this.lastLr,
      trainLoss,
      valLoss,
      perplexity: Math.exp(Math.min(12, trainLoss)),
      accuracy,
      rawGradNorm: this.lastRawGradNorm,
      clippedGradNorm: this.lastClippedGradNorm,
      clipped: this.lastRawGradNorm > 1.0,
      totalParams: this.totalParams,
      inspectedIdx: idx,
      inspectedMaskPos: inspMaskPos,
      inspectedTokens: inspMasked.map((id) => this.vocab[id]),
      cases,
      modules,
      attentions,
      streamNorms,
      leftAttnShare: leftTotal / totalHeads,
      rightAttnShare: rightTotal / totalHeads,
    };
  }

  /**
   * Probes ANY token position in ANY training sentence with [MASK].
   * When `hideRight` is true, truncates tokens after `maskPos` so students directly compare
   * full bidirectional context vs left-only context on the exact same live weights!
   */
  probeMask(sentenceIdx: number, maskPos: number, hideRight = false): MaskProbeResult {
    const seq = this.trainSeqs[Math.max(0, Math.min(this.trainSeqs.length - 1, sentenceIdx))];
    const pos = Math.max(1, Math.min(seq.length - 2, maskPos));
    const input = hideRight ? [...seq.slice(0, pos), 2] : seq.map((id, i) => (i === pos ? 2 : id));
    const tr = trace(this.w, input);
    const scores = new Float64Array(this.cfg.V);
    scoresOf(this.w, tr.z, pos * this.cfg.dim, scores);
    const probs = Float64Array.from(scores);
    softmaxInPlace(probs);
    const targetId = seq[pos];
    const targetProb = Math.max(1e-9, probs[targetId]);
    const top4 = Array.from({ length: this.cfg.V }, (_, id) => ({ id, token: this.vocab[id], prob: probs[id] }))
      .sort((a, b) => b.prob - a.prob)
      .slice(0, 4);
    return {
      tokens: input.map((id) => this.vocab[id]),
      maskPos: pos,
      targetToken: this.vocab[targetId],
      targetProb,
      loss: -Math.log(targetProb),
      top4,
    };
  }
}

/** Parameter count formula for a BERT Encoder-only model (Token E + Segment 2×d + Pos T×d + L blocks). */
export function bertFormulaParams(layers: number, dim: number, vocab: number, context: number, ffn = 4 * dim): number {
  const emb = vocab * dim + context * dim + 2 * dim; // token + position + 2 segment embeddings (A, B)
  const perBlock =
    2 * (2 * dim) + // 2 LayerNorms
    (dim * 3 * dim + 3 * dim) + // Q, K, V
    (dim * dim + dim) + // W_O
    (dim * ffn + ffn) + // FFN up
    (ffn * dim + dim); // FFN down
  return emb + layers * perBlock;
}
