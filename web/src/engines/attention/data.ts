/**
 * The data file of chapter 7 (written by tools/export_attention_assets.py): the three models Attention_Corpus.py
 * trained, with their histories and test scores. The corpus and chapter 6's word vectors come from chapter 6's
 * files (engines/text/corpus.ts).
 */
import { fromBase64, loadData, unpack, type Packed } from "../data.ts";
import { dequantize } from "../text/space.ts";
import { sinusoids, type Score, type Settings, type Weights } from "./model.ts";

export type ModelName = "attention" | "uniform" | "nopos";
export const MODEL_ORDER: ModelName[] = ["attention", "uniform", "nopos"];
export const TRAIN_ONLY_ORDER = ["attention", "uniform", "nopos", "uniform_nopos"] as const;
export type TrainOnlyModel = (typeof TRAIN_ONLY_ORDER)[number];

export interface HistoryRow {
  epoch: number;
  train: number;
  valid: Score;
}

export interface PackedModel {
  /** SETTINGS of Attention_Corpus.py, with its names (max_len, lr_words …) */
  settings: Record<string, unknown>;
  /** the epoch kept (lowest validation loss) */
  epoch: number;
  test: Score;
  words: { q: Packed; scale: string };
  special: string;
  Wq: string;
  Wk: string;
  Wv: string;
  Wo: string;
  bias: string;
}

export interface ModelFile extends PackedModel {
  history: HistoryRow[];
}

export interface AttentionFile {
  source: string;
  /** chapter 6's vocabulary: its size and a hash of its words (checked against text-models.js) */
  vocab: { count: number; hash: string };
  models: Record<ModelName, ModelFile>;
  /** word frequency alone, on the same test blanks; the ten most frequent words */
  frequency: { test: Score; top: number[] };
  /** the main model's heads: mean weight at the distances −6 … +6 and beyond (heads × 14), on the test sentences */
  heads: number[][];
  /** the branch classifier of Theory 3: the share right on the test sentences, as Python trained it */
  pool: { average: number; attention: number };
}

export const loadAttention = (): Promise<AttentionFile> => loadData<AttentionFile>("attention-models");

export interface TrainOnlyFile {
  source: string;
  vocab: string[];
  partitions: Record<"train" | "valid" | "test", { documents: number; sha256: string }>;
  testWords: number;
  testUnknown: number;
  frequency: Score;
  sample: { words: string[]; ids: number[]; at: number; predictions: Record<TrainOnlyModel, number[]> };
  models: Record<TrainOnlyModel, PackedModel>;
}

export const loadTrainOnly = (): Promise<TrainOnlyFile> => loadData<TrainOnlyFile>("attention-train-only");

/** Python's settings as the engine names them. */
export function settingsOf(py: Record<string, unknown>): Settings {
  return {
    dim: py.dim as number,
    heads: py.heads as number,
    mix: py.mix as Settings["mix"],
    positions: py.positions as Settings["positions"],
    residual: py.residual as boolean,
    init: py.init as Settings["init"],
    freeze: py.freeze as boolean,
    maxLen: py.max_len as number,
    minWords: py.min_words as number,
    blanks: py.blanks as number,
    epochs: py.epochs as number,
    lr: py.lr as number,
    lrWords: py.lr_words as number,
    batch: py.batch as number,
    seed: py.seed as number,
  };
}

const floats = (text: string): Float64Array => Float64Array.from(new Float32Array(fromBase64(text).buffer));

/** A model of the data file as weights the engine computes with (float64). */
export async function weightsOf(m: PackedModel): Promise<Weights> {
  const s = settingsOf(m.settings);
  const d = s.dim;
  const q = new Int8Array((await unpack(m.words.q)).buffer);
  const scale = new Float32Array(fromBase64(m.words.scale).buffer);
  const words = Float64Array.from(dequantize(q, scale, d));
  return {
    V: words.length / d,
    d,
    heads: s.heads,
    s,
    words,
    special: floats(m.special),
    Wq: floats(m.Wq),
    Wk: floats(m.Wk),
    Wv: floats(m.Wv),
    Wo: floats(m.Wo),
    bias: floats(m.bias),
    P: s.positions === "sin" ? sinusoids(s.maxLen, d) : new Float64Array(s.maxLen * d),
  };
}
