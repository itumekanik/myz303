/**
 * Chapter 6, tokenization and embeddings: what its tabs share. The tabs; the corpus (data/text-corpus.js) and the
 * word vectors Embeddings_Corpus.py trained (data/text-models.js), each loaded once; the page's two BPEs; token
 * chips. The plots, maps and controls come from shared/plots.ts and are passed on from here.
 */
import { TABS } from "../../shared/page.ts";
import { h } from "../../shared/core.js";
import { loadCorpus, loadModels as loadModelsFile, modelOf, type Corpus, type Model, type ModelsFile } from "../../engines/text/corpus.ts";
import { unitRows, wordBranches } from "../../engines/text/space.ts";
import { BPE, bpeSteps, END, letters, type Merge } from "../../engines/text/bpe.ts";
import { runSliced } from "../../engines/run.ts";
import { countWords } from "../../engines/text/text.ts";
import type { Text } from "../../shared/chapters.ts";
import { T } from "../../shared/plots.ts";

// the drawings and controls live in shared/plots.ts (chapter 7 uses them too); the tabs import them from here
export * from "../../shared/plots.ts";

Object.assign(TABS, {
  theory: { tab: "#tab-theory", panel: "#panel-theory", hash: "#teori" },
  tokenizer: { tab: "#tab-tokenizer", panel: "#panel-tokenizer", hash: "#tokenizer" },
  space: { tab: "#tab-space", panel: "#panel-space", hash: "#gomme-uzayi" },
  train: { tab: "#tab-train", panel: "#panel-train", hash: "#egitim" },
  inside: { tab: "#tab-inside", panel: "#panel-inside", hash: "#ic-yapi" },
  math: { tab: "#tab-math", panel: "#panel-math", hash: "#matematik" },
  code: { tab: "#tab-code", panel: "#panel-code", hash: "#kodlama" },
  practice: { tab: "#tab-practice", panel: "#panel-practice", hash: "#alistirma" },
});

// =====================================================================
// The data files, loaded once
// =====================================================================
let corpusPromise: Promise<Corpus> | null = null;

/** The corpus: 210 Turkish documents and 30 English translations, their words split on the page (about 1 MB). */
export function corpus(): Promise<Corpus> {
  corpusPromise ??= loadCorpus();
  corpusPromise.catch(() => (corpusPromise = null)); // a file that failed to load is tried again next time
  return corpusPromise;
}

export type ModelName = "sgns-0" | "sgns-1" | "ppmi";
export const MODEL_ORDER: ModelName[] = ["sgns-0", "sgns-1", "ppmi"];
export const MODEL_NAMES: Record<ModelName, Text> = {
  "sgns-0": { tr: "word2vec (tohum 0)", en: "word2vec (seed 0)" },
  "sgns-1": { tr: "word2vec (tohum 1)", en: "word2vec (seed 1)" },
  ppmi: { tr: "sayım (PPMI + SVD)", en: "counting (PPMI + SVD)" },
};

export interface Vectors extends Model {
  /** every vector scaled to length 1 */
  unit: Float64Array;
}

export interface Spaces {
  file: ModelsFile;
  models: Record<ModelName, Vectors>;
  /** the branch of every word (its index in `names`, −1: shared), and how often it occurs in each branch */
  label: Int32Array;
  names: string[];
  count: Int32Array;
}

let spacesPromise: Promise<Spaces> | null = null;

/** The three trained models (about 1.5 MB) with their unit vectors, and the branch of every word. */
export function spaces(): Promise<Spaces> {
  spacesPromise ??= (async () => {
    const [file, c] = await Promise.all([loadModelsFile(), corpus()]);
    const models = {} as Record<ModelName, Vectors>;
    for (const name of MODEL_ORDER) {
      const m = await modelOf(file, name);
      models[name] = { ...m, unit: unitRows(m.vectors, m.words.length, m.dim) };
    }
    const { label, names, count } = wordBranches(c.docs, file.words);
    return { file, models, label, names, count };
  })();
  spacesPromise.catch(() => (spacesPromise = null));
  return spacesPromise;
}

// =====================================================================
// The two BPEs of the page, learned from the corpus once
// =====================================================================
export const MERGES = 2000;

/** A tokenizer learned on the page, with its token numbers: the base symbols first (sorted), then one per merge. */
export interface Tok {
  bpe: BPE;
  merges: Merge[];
  ids: Map<string, number>;
  base: number;
}

export function tokOf(merges: Merge[], trainingWords: Iterable<string>): Tok {
  const base = new Set<string>();
  for (const w of trainingWords) for (const s of letters(w)) base.add(s);
  const sorted = [...base].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const ids = new Map(sorted.map((s, i) => [s, i]));
  merges.forEach(([a, b], i) => ids.set(a + b, sorted.length + i));
  return { bpe: new BPE(merges), merges, ids, base: sorted.length };
}

export interface Tokenizers {
  /** the Turkish BPE (the 210 documents) and the English one (the 30 translations), 2,000 merges each */
  tr: Tok;
  en: Tok;
  /** the Turkish corpus: every word and its count, the number of words and of letters */
  counts: Map<string, number>;
  words: number;
  letters: number;
}

let bpePromise: Promise<Tokenizers> | null = null;
const bpeListeners = new Set<(merges: number) => void>();

/** The page's two BPEs, learned in slices the first time a tab asks (about a second); `progress` hears the merges. */
export function tokenizers(progress?: (merges: number) => void): Promise<Tokenizers> {
  if (progress) bpeListeners.add(progress);
  bpePromise ??= (async () => {
    const c = await corpus();
    const trWords = countWords(c.docs.map((d) => d.words));
    const enWords = countWords(c.english.map((d) => d.words));
    const tr = await runSliced(
      (function* () {
        const gen = bpeSteps(trWords, MERGES, 50);
        for (;;) {
          const r = gen.next();
          if (r.done) return r.value;
          for (const f of bpeListeners) f(r.value);
          yield;
        }
      })(),
    );
    const en = await runSliced(bpeSteps(enWords, MERGES, 50));
    let lettersTotal = 0;
    let wordsTotal = 0;
    for (const [w, n] of trWords) {
      lettersTotal += [...w].length * n;
      wordsTotal += n;
    }
    bpeListeners.clear();
    return { tr: tokOf(tr!, trWords.keys()), en: tokOf(en!, enWords.keys()), counts: trWords, words: wordsTotal, letters: lettersTotal };
  })();
  bpePromise.catch(() => (bpePromise = null));
  return bpePromise;
}

// =====================================================================
// Tokens as chips
// =====================================================================
/** A piece of a word as the reader sees it: the end-of-word mark </w> left out. */
export const pieceText = (p: string): string => (p.endsWith(END) ? p.slice(0, -END.length) : p);

/**
 * The tokens of a text as chips: neighbouring tokens alternate in shade so their borders show; a wider gap
 * separates words. `ids` adds each token's number under it.
 */
export function chips(words: { pieces: string[]; ids?: number[] }[], o: { ids?: boolean; markEnd?: boolean; label: string }): HTMLElement {
  const box = h("div", { class: "eb-tokens", role: "list", "aria-label": o.label });
  const missingId = T({ tr: "Bu sözlükte kimliği yok", en: "No ID in this vocabulary" });
  let k = 0;
  for (const w of words) {
    const word = h("span", { class: "eb-word", role: "listitem" });
    w.pieces.forEach((p, j) => {
      const id = w.ids?.[j];
      word.append(
        h(
          "span",
          {
            class: `eb-tok t${k++ % 3}${id !== undefined && id < 0 ? " unknown" : ""}`,
            title: id !== undefined ? `${p} · ${id < 0 ? missingId : `#${id}`}` : p,
          },
          h("span", { class: "eb-tok-text", text: (pieceText(p) || "·") + (o.markEnd && p.endsWith(END) ? "_" : "") }),
          o.ids && id !== undefined
            ? h("span", { class: "eb-tok-id" }, id < 0 ? h("abbr", { title: missingId, text: "?" }) : String(id))
            : null,
        ),
      );
    });
    box.append(word);
  }
  return box;
}

/** A paragraph as plain text: Markdown's marks (**, #, table bars) left out, spaces collapsed. */
export const plain = (text: string): string =>
  text
    .replace(/\*\*|__/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Words worth naming on a map: three letters at least (no unit symbols such as m, kn, mm). */
export const nameable = (w: string): boolean => [...w].length >= 3;
