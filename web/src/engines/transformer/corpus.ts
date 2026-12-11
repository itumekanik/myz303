/**
 * The corpus as chapter 8 reads it: corpus_data() of Transformer_Corpus.py. The documents are split as in chapter 7
 * (chapter 6's three test documents per branch, one more per branch for validation), normalised, and turned into
 * streams of token numbers, each document after [DOC].
 */
import { splitDocuments, type Doc } from "../text/text.ts";
import { learnSteps, normalise, streamOf, Tokenizer } from "./tokens.ts";

/** Which training document of each branch validates (VALID_SEED in Python). */
export const VALID_SEED = 1;

export interface Parts {
  train: number[];
  valid: number[];
  test: number[];
}

/** split_documents() in Python: the document numbers of each part; with branches, only those branches. */
export function splitParts(docs: readonly Doc[], branches: readonly string[] = []): Parts {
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
  return {
    train: learn.filter((i) => !valid.has(i)),
    valid: [...valid].sort((a, b) => a - b),
    test: [...held].filter((i) => picked.has(docs[i].branch)).sort((a, b) => a - b),
  };
}

export interface Data {
  tok: Tokenizer;
  train: Int32Array;
  valid: Int32Array;
  test: Int32Array;
  /** characters of each part's normalised text */
  chars: { train: number; valid: number; test: number };
  parts: Parts;
}

/** The streams with a tokenizer of the given number of merges learned on the training documents (yields while BPE runs). */
export function* corpusDataSteps(docs: readonly Doc[], merges: number, branches: readonly string[] = []): Generator<number, Data> {
  const parts = splitParts(docs, branches);
  const text = new Map<number, string>();
  for (const i of [...parts.train, ...parts.valid, ...parts.test]) text.set(i, normalise(docs[i].text));
  const of = (ids: number[]) => ids.map((i) => text.get(i)!);
  const tok = yield* learnSteps(of(parts.train), merges);
  const count = (ids: number[]) => ids.reduce((n, i) => n + [...text.get(i)!].length, 0);
  return {
    tok,
    train: streamOf(tok, of(parts.train)),
    valid: streamOf(tok, of(parts.valid)),
    test: streamOf(tok, of(parts.test)),
    chars: { train: count(parts.train), valid: count(parts.valid), test: count(parts.test) },
    parts,
  };
}

/** The streams with a tokenizer that is known already (the shipped model's); yields after every document. */
export function* streamsWithSteps(docs: readonly Doc[], tok: Tokenizer, branches: readonly string[] = []): Generator<number, Data> {
  const parts = splitParts(docs, branches);
  const chars = { train: 0, valid: 0, test: 0 };
  const out = { train: new Int32Array(0), valid: new Int32Array(0), test: new Int32Array(0) };
  let done = 0;
  const total = parts.train.length + parts.valid.length + parts.test.length;
  for (const part of ["train", "valid", "test"] as const) {
    const pieces: number[][] = [];
    for (const i of parts[part]) {
      const text = normalise(docs[i].text);
      chars[part] += [...text].length;
      pieces.push([0, ...tok.encode(text)]);
      yield ++done / total;
    }
    const s = new Int32Array(pieces.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of pieces) {
      s.set(p, at);
      at += p.length;
    }
    out[part] = s;
  }
  return { tok, ...out, chars, parts };
}

/** The same at once. */
export function streamsWith(docs: readonly Doc[], tok: Tokenizer, branches: readonly string[] = []): Data {
  const gen = streamsWithSteps(docs, tok, branches);
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}

/** Bits per character of a loss per token (bits_per_char() in Python). */
export const bitsPerChar = (loss: number, tokens: number, chars: number): number => (loss * (tokens - 1)) / chars / Math.LN2;
