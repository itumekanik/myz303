/**
 * Chapter 7's sentences, with the rules of Attention_Corpus.py: a document cut into sentences, every sentence as
 * word numbers (a word outside the vocabulary is [UNK]), the three sets (training, validation, test) and the
 * blanks. tests/unit/attention.test.ts checks them against Python on the whole corpus.
 */
import { Rand, shuffled } from "../rand.ts";
import { finish } from "../run.ts";
import { splitDocuments, words, type Doc, type Lang } from "../text/text.ts";

/** After . ! ? or … followed by white space, and at every line break (no look-behind: old Safari cannot read one). */
export const SENTENCE_END = /[.!?…]\s+|\n+/;

/** The sentences of a text, each as its words; pieces without a word are left out. sentences() in Python. */
export function sentencesOf(text: string, lang: Lang = "tr"): string[][] {
  const out: string[][] = [];
  for (const piece of text.split(SENTENCE_END)) {
    const w = words(piece, lang);
    if (w.length) out.push(w);
  }
  return out;
}

export interface Sentence {
  /** its words, as text */
  words: string[];
  /** their numbers in the vocabulary; a word without a vector is V ([UNK]) */
  ids: Int32Array;
  /** the document's number */
  doc: number;
  branch: string;
}

export interface SentenceOptions {
  /** a longer sentence is cut into pieces of this many words */
  maxLen: number;
  /** shorter pieces (headings, table rows) are left out */
  minWords: number;
}

export const SENTENCE_DEFAULTS: SentenceOptions = { maxLen: 32, minWords: 4 };

export const idsOf = (ws: readonly string[], index: Map<string, number>, V: number): Int32Array =>
  Int32Array.from(ws, (w) => index.get(w) ?? V);

/** Every sentence of the documents as word numbers: sentence_rows() in Python. */
export const sentenceRows = (docs: readonly Doc[], vocab: readonly string[], o: SentenceOptions = SENTENCE_DEFAULTS): Sentence[] =>
  finish(sentenceRowsSteps(docs, vocab, o));

/** The same, yielding after every few documents (the whole corpus takes about a tenth of a second). */
export function* sentenceRowsSteps(
  docs: readonly Doc[],
  vocab: readonly string[],
  o: SentenceOptions = SENTENCE_DEFAULTS,
): Generator<number, Sentence[]> {
  const index = new Map(vocab.map((w, i) => [w, i]));
  const rows: Sentence[] = [];
  for (let i = 0; i < docs.length; i++) {
    const d = docs[i];
    for (const s of sentencesOf(d.text, d.lang))
      for (let a = 0; a < s.length; a += o.maxLen) {
        const piece = s.slice(a, a + o.maxLen);
        if (piece.length >= o.minWords) rows.push({ words: piece, ids: idsOf(piece, index, vocab.length), doc: i, branch: d.branch });
      }
    if (i % 8 === 7) yield i / docs.length;
  }
  return rows;
}

export interface Data {
  /** the words a blank can be: chapter 6's vocabulary, or its words in the chosen branches */
  vocab: string[];
  index: Map<string, number>;
  train: Sentence[];
  /** one training document of each branch, kept to choose the epoch */
  valid: Sentence[];
  /** the 45 documents chapter 6 keeps apart */
  test: Sentence[];
  /** how often each word occurs in the training sentences */
  counts: Int32Array;
}

/** A scoreable validation example. Unknown tokens have no output logit.
 * Prefer readable lengths and never take a demonstration from the test set. */
export function validationExample(data: Pick<Data, "valid" | "vocab">): (Sentence & { at: number }) | null {
  const preferred = (s: Sentence) => s.words.length >= 8 && s.words.length <= 14;
  for (const compact of [true, false]) {
    for (const row of data.valid) {
      if (preferred(row) !== compact) continue;
      let at = -1;
      for (let i = 1; i < row.words.length - 1; i++) {
        const id = row.ids[i];
        if (id >= 0 && id < data.vocab.length && (at < 0 || row.words[i].length > row.words[at].length)) at = i;
      }
      if (at >= 0) return { ...row, at };
    }
  }
  return null;
}

/** Which training document of each branch is kept for validation (VALID_SEED in Python). */
export const VALID_SEED = 1;

/**
 * The vocabulary and the three sets of sentences: corpus_data() in Python. `vocab` is chapter 6's (the data file's
 * words); with `branches`, only those branches, and only the words that occur at least twice in their training
 * sentences. `rows` are the corpus's sentences with chapter 6's word numbers, if they were cut already (they are
 * not changed).
 */
export function corpusData(
  docs: readonly Doc[],
  vocab: readonly string[],
  branches: readonly string[] = [],
  o = SENTENCE_DEFAULTS,
  rows: readonly Sentence[] = sentenceRows(docs, vocab, o),
): Data {
  const held = splitDocuments(docs);
  const picked = new Set(branches.length ? branches : docs.map((d) => d.branch));
  const learn: number[] = [];
  docs.forEach((d, i) => {
    if (!held.has(i) && picked.has(d.branch)) learn.push(i);
  });
  const valid = new Set(
    [
      ...splitDocuments(
        learn.map((i) => docs[i]),
        1,
        VALID_SEED,
      ),
    ].map((j) => learn[j]),
  );
  let mine = rows.filter((r) => picked.has(docs[r.doc].branch));
  let words = [...vocab];
  if (branches.length) {
    const c = new Map<string, number>();
    for (const r of mine) if (!held.has(r.doc) && !valid.has(r.doc)) for (const w of r.words) c.set(w, (c.get(w) ?? 0) + 1);
    words = vocab.filter((w) => (c.get(w) ?? 0) >= 2);
    const index = new Map(words.map((w, i) => [w, i]));
    mine = mine.map((r) => ({ ...r, ids: idsOf(r.words, index, words.length) }));
  }
  const train = mine.filter((r) => !held.has(r.doc) && !valid.has(r.doc));
  const counts = new Int32Array(words.length);
  for (const r of train) for (const id of r.ids) if (id < words.length) counts[id]++;
  return {
    vocab: words,
    index: new Map(words.map((w, i) => [w, i])),
    train,
    valid: mine.filter((r) => valid.has(r.doc)),
    test: mine.filter((r) => held.has(r.doc)),
    counts,
  };
}

/**
 * A sentence typed by hand as words and word numbers: [MASK] (or _) marks a blank, number V + 1; a word outside the
 * vocabulary is V. At most maxLen words (the model was trained on pieces of that length); `cut` counts the words
 * left out after them. encode() in Python.
 */
export function encodeText(
  text: string,
  index: Map<string, number>,
  V: number,
  maxLen = 32,
): { words: string[]; ids: Int32Array; cut: number } {
  const all = text.split(/(\[mask\]|_+)/gi).flatMap((part, i) => (i % 2 === 0 ? words(part) : ["[MASK]"]));
  const ws = all.slice(0, maxLen);
  return {
    words: ws,
    ids: Int32Array.from(ws, (w) => (w === "[MASK]" ? V + 1 : (index.get(w) ?? V))),
    cut: all.length - ws.length,
  };
}

/**
 * The blanks of a sentence: `share` of its known words (at least one), chosen at random; their positions in order.
 * A word without a vector ([UNK]) is never a blank. choose_blanks() in Python.
 */
export function chooseBlanks(ids: ArrayLike<number>, V: number, rand: Rand, share: number): number[] {
  const known: number[] = [];
  for (let i = 0; i < ids.length; i++) if (ids[i] < V) known.push(i);
  if (!known.length) return known;
  const k = Math.max(1, Math.floor(share * known.length + 0.5));
  const order = shuffled(known.length, rand);
  const out: number[] = [];
  for (let j = 0; j < k; j++) out.push(known[order[j]]);
  return out.sort((a, b) => a - b);
}
