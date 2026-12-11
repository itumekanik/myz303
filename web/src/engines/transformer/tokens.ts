/**
 * Chapter 8's tokens, as Transformer_Corpus.py makes them: much like GPT-2 on the raw text. The text is normalised, cut
 * into pre-tokens (a run of letters, one number character, a run of other characters or a run of line breaks; a
 * single space in front goes with the next one as ▁), and chapter 6's BPE (engines/text/bpe.ts, without </w>)
 * merges inside the pre-tokens. Token 0 is [DOC] (a document starts), token 1 [?] (a character never seen in
 * training), then the characters and the merged pieces. The page and Python cut every text into the same tokens
 * (tests/unit/transformer.test.ts).
 */
import { bpeSteps, type Merge } from "../text/bpe.ts";
import { byCodePoint } from "../text/text.ts";

export type { Merge } from "../text/bpe.ts";

/** ▁ stands for the space a piece starts with: "▁kiriş" is " kiriş". */
export const SPACE = "▁";
export const DOC = "[DOC]";
export const UNK = "[?]";

/**
 * The text as the model reads it: one code point per letter (NFC), a tab is a space, runs of spaces are one space,
 * no space at the start or end of a line, at most one empty line in a row.
 */
/** A tab or another space character (a no-break space from a word processor, a thin space …): Python's SPACES. */
const SPACES = /[ \t\v\f\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+/g;

export function normalise(text: string): string {
  const t = text.normalize("NFC").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = t.split("\n").map((line) => line.replace(SPACES, " ").replace(/^ +| +$/g, ""));
  return lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\n+|\n+$/g, "");
}

export type Kind = "L" | "N" | "S" | "B" | "O";
const LETTER = /^\p{L}$/u;
const NUMBER = /^\p{N}$/u;
const kinds = new Map<string, Kind>();

/** L a letter, N a number character (digits, ², ½), S the space, B a line break, O anything else. */
export function kind(ch: string): Kind {
  let k = kinds.get(ch);
  if (!k) {
    k = ch === " " ? "S" : ch === "\n" ? "B" : LETTER.test(ch) ? "L" : NUMBER.test(ch) ? "N" : "O";
    kinds.set(ch, k);
  }
  return k;
}

/** The first cut before BPE, much like GPT-2's (pretokens() in Python): merges never cross these borders. Unlike GPT-2, every digit stays alone. */
export function pretokens(text: string): string[] {
  const cs = [...text];
  const n = cs.length;
  const out: string[] = [];
  let i = 0;
  while (i < n) {
    let lead = "";
    if (cs[i] === " " && i + 1 < n && kind(cs[i + 1]) !== "S" && kind(cs[i + 1]) !== "B") {
      lead = SPACE;
      i++;
    }
    const k = kind(cs[i]);
    let j = i + 1;
    if (k === "L" || k === "O" || k === "B") while (j < n && kind(cs[j]) === k) j++;
    out.push(lead + cs.slice(i, j).join(""));
    i = j;
  }
  return out;
}

const SEP = "\u0001";
/** A character never seen in training while a text is split (UNSEEN in Python): not a text character, so never a
 * learned piece. A text may well say "[?]", and BPE may learn that as a piece. */
const UNSEEN = "\uffff";

export class Tokenizer {
  readonly chars: readonly string[];
  readonly merges: readonly Merge[];
  /** [DOC], [?], the characters, then one piece per merge */
  readonly vocab: readonly string[];
  readonly index = new Map<string, number>();
  private readonly rank = new Map<string, number>();
  private readonly cache = new Map<string, string[]>();

  constructor(chars: readonly string[], merges: readonly Merge[]) {
    this.chars = chars;
    this.merges = merges;
    merges.forEach(([a, b], i) => this.rank.set(a + SEP + b, i));
    this.vocab = [DOC, UNK, ...chars, ...merges.map(([a, b]) => a + b)];
    this.vocab.forEach((t, i) => this.index.set(t, i));
  }

  /** The pieces of a pre-token: among neighbouring pieces, the merge learned first goes first. */
  split(pre: string): string[] {
    let hit = this.cache.get(pre);
    if (!hit) {
      let s = [...pre].map((ch) => (this.index.has(ch) ? ch : UNSEEN));
      while (s.length > 1) {
        let best = Infinity;
        let at = -1;
        for (let j = 0; j < s.length - 1; j++) {
          const r = this.rank.get(s[j] + SEP + s[j + 1]);
          if (r !== undefined && r < best) {
            best = r;
            at = j;
          }
        }
        if (at < 0) break;
        s = [...s.slice(0, at), s[at] + s[at + 1], ...s.slice(at + 2)];
      }
      hit = s;
      this.cache.set(pre, hit);
    }
    return hit;
  }

  /** A text as pieces (normalised first). */
  pieces(text: string): string[] {
    const out: string[] = [];
    for (const pre of pretokens(normalise(text))) for (const p of this.split(pre)) out.push(p === UNSEEN ? UNK : p);
    return out;
  }

  encode(text: string): number[] {
    const out: number[] = [];
    for (const pre of pretokens(normalise(text))) for (const p of this.split(pre)) out.push(p === UNSEEN ? 1 : this.index.get(p)!);
    return out;
  }

  /** Token numbers back to text: [DOC] is nothing, [?] is �, ▁ a space. */
  decode(ids: ArrayLike<number>): string {
    let out = "";
    for (let i = 0; i < ids.length; i++) out += ids[i] === 0 ? "" : ids[i] === 1 ? "�" : this.vocab[ids[i]];
    return out.replaceAll(SPACE, " ");
  }

  /** A piece as the page shows it: ▁ as a visible space mark, a line break as ↵. */
  show(id: number): string {
    const t = this.vocab[id];
    return id < 2 ? t : t.replaceAll("\n", "↵");
  }
}

/** The pre-tokens of some texts with their counts, and every character in them (Tokenizer.learn in Python). */
export function countPretokens(texts: readonly string[]): { counts: Map<string, number>; chars: string[] } {
  const counts = new Map<string, number>();
  const chars = new Set<string>();
  for (const t of texts) {
    for (const p of pretokens(t)) counts.set(p, (counts.get(p) ?? 0) + 1);
    for (const ch of t) chars.add(ch);
  }
  chars.delete(" ");
  chars.delete("\n");
  chars.add(SPACE);
  chars.add("\n");
  return { counts, chars: [...chars].sort(byCodePoint) };
}

/** Learns a tokenizer from some (normalised) texts, yielding while BPE runs (Tokenizer.learn in Python). */
export function* learnSteps(texts: readonly string[], merges: number, every = 50): Generator<number, Tokenizer> {
  const { counts, chars } = countPretokens(texts);
  const learned = merges > 0 ? yield* bpeSteps(counts, merges, every, false) : [];
  return new Tokenizer(chars, learned);
}

/** The documents as one stream of token numbers, each document after [DOC] (stream() in Python). */
export function streamOf(tok: Tokenizer, texts: readonly string[]): Int32Array {
  const parts = texts.map((t) => tok.encode(t));
  const out = new Int32Array(parts.reduce((n, p) => n + p.length + 1, 0));
  let at = 0;
  for (const p of parts) {
    out[at++] = 0;
    out.set(p, at);
    at += p.length;
  }
  return out;
}
