/**
 * The data file of chapter 8 (written by tools/export_transformer_assets.py): the GPT Transformer_Corpus.py trained
 * (matrices in 8 bits, the rest in float32) with its tokenizer, history and snapshots; the models trained without one
 * part each; the counting models, the heads, pretraining against scratch; the ViT of ViT_MNIST.py and its comparison
 * with chapter 3's CNN. The corpus comes from chapter 6's text-corpus.js, the digits from chapter 3's mnist-test.js.
 */
import { fromBase64, loadData, unpack, type Packed } from "../data.ts";
import { weightsFromState, type Weights } from "./gpt.ts";
import { Tokenizer, type Merge } from "./tokens.ts";
import { configOf, settingsOf, type HistoryRow, type Settings } from "./train.ts";
import { vitFromState, type VitSettings, type VitWeights } from "./vit.ts";

/** A matrix in 8 bits with a scale per row, or a vector in float32 (base64). */
export type PackedArray = { q: Packed; scale: string } | string;

export interface Variant {
  name: string;
  change: Record<string, unknown>;
  parameters: number;
  vocab: number;
  /** the loss on (part of) the training text and on the test documents; bits per character on the test */
  train: number;
  test: number;
  bpc: number;
  /** New exports cover the final partial window and record the actual denominator and window size. */
  targets?: number;
  context?: number;
  best: number;
  tokens_per_word: number;
  sample: string;
}

export interface HeadRow {
  block: number;
  head: number;
  previous: number;
  itself: number;
  first: number;
  distance: number;
}

export interface FinetuneRow {
  per_branch: number | null;
  mode: "probe" | "finetune" | "scratch";
  sentences: number;
  valid: number;
  test: number;
}

export interface GptFile {
  settings: Record<string, unknown>;
  chars: string[];
  merges: Merge[];
  parameters: number;
  history: { step: number; train: number | null; valid: number }[];
  best: number;
  tokens: { train: number; valid: number; test: number };
  chars_count: { train: number; valid: number; test: number };
  /** the page's model (8 bits) on the test documents; "float" is the loss of the model before rounding */
  test: { loss: number; bpc: number; float: number; targets?: number; context?: number };
  weights: Record<string, PackedArray>;
  /** snapshots of the training: the validation loss and what the model wrote then */
  replay: { step: number; valid: number; samples: string[] }[];
  /** the mean loss at every position of a window of the test documents */
  by_position: number[];
}

export interface VitFile {
  settings: VitSettings & Record<string, unknown>;
  parameters: number;
  valid: number;
  test: number;
  test_8bit: number;
  step: number;
  weights: Record<string, PackedArray>;
  sizes: { n: number; vit: number; cnn: number; vit_parameters: number; cnn_parameters: number }[];
  extra: Record<"nopos" | "patch7" | "small", { test: number; parameters: number }>;
  similarity: { neighbour: number; far: number };
}

export interface TransformerFile {
  source: string;
  gpt: GptFile;
  variants: Variant[];
  ngram: { order: number; loss: number; bpc: number; targets?: number; context?: number }[];
  evaluation?: {
    protocol: string;
    test_documents: number;
    test_characters: number;
    main_weights: string;
    variant_weights: string;
  };
  historical_evaluation?: {
    gpt: GptFile["test"];
    ngram: TransformerFile["ngram"];
    variants: Pick<Variant, "name" | "test" | "bpc">[];
  };
  heads: HeadRow[];
  copy: { first: number; second: number };
  facts: { prompt: string; samples: string[] }[];
  facts_in_corpus: Record<string, number>;
  finetune: FinetuneRow[];
  vit: VitFile;
}

export const loadTransformer = (): Promise<TransformerFile> => loadData<TransformerFile>("transformer-models");

const float32 = (text: string): Float64Array => Float64Array.from(new Float32Array(fromBase64(text).buffer));

/** The numbers of a packed array as Python's twin has them: q · scale rounded to float32, then float64. */
export async function numbersOf(p: PackedArray): Promise<Float64Array> {
  if (typeof p === "string") return float32(p);
  const q = new Int8Array((await unpack(p.q)).buffer);
  const scale = new Float32Array(fromBase64(p.scale).buffer);
  const cols = q.length / scale.length;
  const f = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) f[i] = q[i] * scale[Math.floor(i / cols)];
  return Float64Array.from(f);
}

async function stateOf(weights: Record<string, PackedArray>): Promise<Map<string, Float64Array>> {
  const state = new Map<string, Float64Array>();
  for (const [name, p] of Object.entries(weights)) state.set(name, await numbersOf(p));
  return state;
}

export interface Gpt {
  s: Settings;
  tok: Tokenizer;
  w: Weights;
}

/** The GPT of the data file: its settings, tokenizer and weights (float64). */
export async function gptOf(f: GptFile): Promise<Gpt> {
  const s = settingsOf(f.settings);
  const tok = new Tokenizer(f.chars, f.merges);
  const state = await stateOf(f.weights);
  const w = weightsFromState(configOf(s, tok.vocab.length), (name) => state.get(name));
  return { s, tok, w };
}

/** The ViT of the data file. */
export async function vitOf(f: VitFile): Promise<VitWeights> {
  const state = await stateOf(f.weights);
  const s: VitSettings = {
    patch: f.settings.patch,
    dim: f.settings.dim,
    layers: f.settings.layers,
    heads: f.settings.heads,
    ffn: f.settings.ffn,
    positions: f.settings.positions,
  };
  return vitFromState(s, (name) => state.get(name));
}

export type { HistoryRow };
