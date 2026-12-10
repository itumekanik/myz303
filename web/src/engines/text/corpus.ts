/**
 * The data files of chapter 6 (written by tools/export_text_assets.py): the corpus, and the word vectors
 * Embeddings_Corpus.py trained (8 bits per number).
 */
import { fromBase64, loadData, unpack, type Packed } from "../data.ts";
import { dequantize, type Space } from "./space.ts";
import { words, type Doc, type Lang } from "./text.ts";

/** The corpus as the data file stores it. */
export interface CorpusFile {
  branches: string[];
  docs: { b: string; f: string; k: string; t: string; l: Lang; s: string; x: string }[];
}

export interface Corpus {
  branches: string[];
  /** the Turkish documents */
  docs: Doc[];
  /** the English translations */
  english: Doc[];
}

/** Documents from the data file, their words split here (as Embeddings_Corpus.words() does). */
export function corpusOf(file: CorpusFile): Corpus {
  const all: Doc[] = file.docs.map((d) => ({
    branch: d.b,
    file: d.f,
    kind: d.k,
    title: d.t,
    lang: d.l,
    text: d.x,
    source: d.s || undefined,
    words: words(d.x, d.l),
  }));
  return { branches: file.branches, docs: all.filter((d) => d.lang === "tr"), english: all.filter((d) => d.lang === "en") };
}

/** The corpus as the data file stores it: what corpus.zip is rebuilt from. */
export async function loadCorpusFile(): Promise<CorpusFile> {
  const data = await loadData<{ json: Packed }>("text-corpus");
  return JSON.parse(new TextDecoder().decode(await unpack(data.json))) as CorpusFile;
}

export async function loadCorpus(): Promise<Corpus> {
  return corpusOf(await loadCorpusFile());
}

export interface ModelFile {
  settings: Record<string, number | string>;
  history: number[];
  q: Packed;
  scale: string;
  singular?: number[];
  /** the context vectors u (word2vec, the main model only), in 8 bits like the word vectors */
  contexts?: { q: Packed; scale: string };
}

export interface AnalogyRow {
  /** a, b, c and the expected d of "a is to b as c is to d" */
  words: [string, string, string, string];
  kind: string;
  /** model → rank of d among the answers (1 = first) */
  rank: Record<string, number>;
  /** model → the three best answers (word numbers) */
  top: Record<string, number[]>;
  /** model → the nearest word when a, b and c are not left out */
  kept: Record<string, number>;
}

export interface ModelsFile {
  words: string[];
  counts: number[];
  models: Record<string, ModelFile>;
  analogies: AnalogyRow[];
}

export interface Model extends Space {
  name: string;
  settings: Record<string, number | string>;
  history: number[];
  singular?: number[];
  /** word2vec's context vectors u, n × dim (the main model only) */
  contexts?: Float32Array;
}

/** One trained model of the data file, as vectors. */
export async function modelOf(file: ModelsFile, name: string): Promise<Model> {
  const m = file.models[name];
  const q = new Int8Array((await unpack(m.q)).buffer);
  const scale = new Float32Array(fromBase64(m.scale).buffer);
  const dim = q.length / file.words.length;
  let contexts: Float32Array | undefined;
  if (m.contexts)
    contexts = dequantize(new Int8Array((await unpack(m.contexts.q)).buffer), new Float32Array(fromBase64(m.contexts.scale).buffer), dim);
  return {
    name,
    words: file.words,
    index: new Map(file.words.map((w, i) => [w, i])),
    dim,
    vectors: dequantize(q, scale, dim),
    settings: m.settings,
    history: m.history,
    singular: m.singular,
    contexts,
  };
}

export const loadModels = (): Promise<ModelsFile> => loadData<ModelsFile>("text-models");
