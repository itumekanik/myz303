/**
 * Byte pair encoding (Sennrich, Haddow and Birch 2016), as train_bpe() and BPE in Embeddings_Corpus.py: every word
 * starts as letters, the last one marked with </w>; then the two neighbouring pieces seen together most often
 * become one piece, again and again. On equal counts the pair that sorts first wins, so the page and Python learn
 * the same merges (tests/unit/text.test.ts). The counts are only updated for the words a merge touches, and a heap
 * finds the next pair.
 */
import { branchesOf, byCodePoint, countWords, type Doc } from "./text.ts";

/** Marks the last piece of a word: "lar</w>" ends a word, "lar" does not. */
export const END = "</w>";

/** A learned merge: the left piece, the right piece and how often they stood together when it was learned. */
export type Merge = [string, string, number];

interface Entry {
  count: number;
  a: string;
  b: string;
}

const SEP = "\u0001";

/** Python's heap order of (-count, (a, b)): the largest count first, then the pair that sorts first. */
const before = (x: Entry, y: Entry): boolean =>
  x.count > y.count || (x.count === y.count && (byCodePoint(x.a, y.a) < 0 || (x.a === y.a && byCodePoint(x.b, y.b) < 0)));

class Heap {
  private items: Entry[] = [];

  get size(): number {
    return this.items.length;
  }

  push(e: Entry): void {
    const h = this.items;
    h.push(e);
    let i = h.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!before(h[i], h[p])) break;
      [h[i], h[p]] = [h[p], h[i]];
      i = p;
    }
  }

  pop(): Entry {
    const h = this.items;
    const top = h[0];
    const last = h.pop()!;
    if (h.length) {
      h[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < h.length && before(h[l], h[m])) m = l;
        if (r < h.length && before(h[r], h[m])) m = r;
        if (m === i) break;
        [h[i], h[m]] = [h[m], h[i]];
        i = m;
      }
    }
    return top;
  }
}

/**
 * The pieces a word starts as: its characters, the last one marked with </w>. Without the mark (end = false) for
 * chapter 8's GPT tokens, where a ▁ at the start marks the word instead.
 */
export const letters = (w: string, end = true): string[] => {
  const s = [...w];
  if (end) s[s.length - 1] += END;
  return s;
};

/**
 * Learns up to `merges` merges from a list of words (or their counts); yields the number of merges so far after
 * every `every` merges, so that a page can draw in between. end = false: no </w> (chapter 8's pre-tokens).
 */
export function* bpeSteps(
  input: Iterable<string> | Map<string, number>,
  merges: number,
  every = 50,
  end = true,
): Generator<number, Merge[]> {
  const freq = input instanceof Map ? input : countWords([[...input]]);
  const vocab = [...freq.keys()].sort(byCodePoint);
  const syms = vocab.map((w) => letters(w, end));
  const fr = vocab.map((w) => freq.get(w)!);
  const count = new Map<string, number>();
  const where = new Map<string, Set<number>>();
  const pieces = new Map<string, [string, string]>();
  const add = (a: string, b: string, i: number, f: number, changed?: Set<string>): void => {
    const k = a + SEP + b;
    count.set(k, (count.get(k) ?? 0) + f);
    let s = where.get(k);
    if (!s) {
      where.set(k, (s = new Set()));
      pieces.set(k, [a, b]);
    }
    s.add(i);
    changed?.add(k);
  };
  syms.forEach((s, i) => {
    for (let j = 0; j < s.length - 1; j++) add(s[j], s[j + 1], i, fr[i]);
  });
  const heap = new Heap();
  for (const [k, c] of count) {
    const [a, b] = pieces.get(k)!;
    heap.push({ count: c, a, b });
  }
  const out: Merge[] = [];
  while (heap.size && out.length < merges) {
    const e = heap.pop();
    const key = e.a + SEP + e.b;
    if (count.get(key) !== e.count) continue; // an old entry: the pair's count has changed since
    if (e.count < 2) break;
    const { a, b } = e;
    out.push([a, b, e.count]);
    const changed = new Set<string>();
    for (const i of [...where.get(key)!]) {
      const s = syms[i];
      const f = fr[i];
      for (let j = 0; j < s.length - 1; j++) {
        const k = s[j] + SEP + s[j + 1];
        count.set(k, count.get(k)! - f);
        where.get(k)!.delete(i);
        changed.add(k);
      }
      const n: string[] = [];
      for (let j = 0; j < s.length; j++) {
        if (j < s.length - 1 && s[j] === a && s[j + 1] === b) {
          n.push(a + b);
          j++;
        } else n.push(s[j]);
      }
      syms[i] = n;
      for (let j = 0; j < n.length - 1; j++) add(n[j], n[j + 1], i, f, changed);
    }
    for (const k of changed) {
      const c = count.get(k)!;
      if (c > 0) {
        const [pa, pb] = pieces.get(k)!;
        heap.push({ count: c, a: pa, b: pb });
      } else {
        count.delete(k);
        where.delete(k);
        pieces.delete(k);
      }
    }
    if (out.length % every === 0) yield out.length;
  }
  return out;
}

/** Learns the merges at once. */
export function trainBPE(input: Iterable<string> | Map<string, number>, merges: number): Merge[] {
  const gen = bpeSteps(input, merges, Infinity);
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value;
  }
}

/** Splits words with learned merges: among neighbouring pieces, the merge learned first goes first. */
export class BPE {
  readonly merges: readonly Merge[];
  private readonly rank = new Map<string, number>();
  private readonly cache = new Map<string, string[]>();

  constructor(merges: readonly Merge[]) {
    this.merges = merges;
    merges.forEach(([a, b], i) => this.rank.set(a + SEP + b, i));
  }

  /** The pieces of a word, and (if asked) the number of the merge that made each step. */
  split(word: string): string[] {
    let hit = this.cache.get(word);
    if (!hit) {
      hit = this.steps(word).at(-1)!.pieces;
      this.cache.set(word, hit);
    }
    return hit;
  }

  /** The word after every merge that touches it: what the Inside tab shows. */
  steps(word: string): { pieces: string[]; merge: number }[] {
    let s = letters(word);
    const out = [{ pieces: s, merge: -1 }];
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
      out.push({ pieces: s, merge: best });
    }
    return out;
  }

  tokens(words: readonly string[]): number {
    let n = 0;
    for (const w of words) n += this.split(w).length;
    return n;
  }
}

/**
 * The pieces BPE puts at the end of words after another piece, most frequent first; only those that almost always
 * come after another piece (almost never words of their own): Turkish suffixes.
 */
export function suffixPieces(words: readonly string[], bpe: BPE, top = 30): string[] {
  const tail = new Map<string, number>();
  const every = new Map<string, number>();
  for (const w of words) {
    const s = bpe.split(w);
    const last = s[s.length - 1];
    every.set(last, (every.get(last) ?? 0) + 1);
    if (s.length > 1) tail.set(last, (tail.get(last) ?? 0) + 1);
  }
  // Counter.most_common(): the largest count first; equal counts keep the order in which the pieces were first seen
  const firstSeen = [...tail.keys()];
  const rows = firstSeen
    .map((p, i) => ({ p, c: tail.get(p)!, i }))
    .sort((x, y) => y.c - x.c || x.i - y.i)
    .filter(({ p, c }) => c / every.get(p)! > 0.8 && p.length > END.length);
  return rows.slice(0, top).map(({ p }) => p.slice(0, -END.length));
}

/** Tokens of the same documents in Turkish and English (token_cost() in Embeddings_Corpus.py). */
export interface Cost {
  "tr words": number;
  "en words": number;
  /** Turkish text, Turkish BPE */
  "tr/tr": number;
  /** English text, English BPE */
  "en/en": number;
  /** Turkish text, English BPE */
  "tr/en": number;
  /** Turkish text, a Turkish BPE trained on all the documents that were not translated */
  "tr/big": number;
}

/** What tokenCostSteps() learned, for a page that wants to show it. */
export interface CostRun {
  cost: Cost;
  /** the translated documents, (Turkish, English), and the half each fell in */
  pairs: [Doc, Doc][];
  half: number[];
  /** the two languages' BPEs learned on half 0 and on half 1, and the Turkish BPE of the untranslated documents */
  learned: { tr: BPE; en: BPE }[];
  big: BPE;
}

/**
 * The translated documents are split in two halves (by branch, one translation to each half); each language's
 * BPE learns from one half, the same content in both languages, and is measured on the other; then the halves
 * swap. Also a Turkish BPE trained on all the documents that were not translated, measured on the translated ones.
 * Yields while it learns (five BPEs), so a page can draw in between.
 */
export function* tokenCostSteps(tr: readonly Doc[], en: readonly Doc[], merges = 2000): Generator<number, CostRun> {
  const byName = new Map(tr.map((d) => [`${d.branch}/${d.file}`, d]));
  const pairs: [Doc, Doc][] = [];
  for (const e of en) {
    const t = byName.get(`${e.branch}/${e.source}`);
    if (t) pairs.push([t, e]);
  }
  const half = new Array<number>(pairs.length).fill(0);
  for (const b of branchesOf(pairs.map((p) => p[0])))
    pairs.forEach((p, i) => {
      if (p[0].branch === b) half[i] = pairs.slice(0, i).filter((q) => q[0].branch === b).length % 2;
    });
  const cost: Cost = { "tr words": 0, "en words": 0, "tr/tr": 0, "en/en": 0, "tr/en": 0, "tr/big": 0 };
  const learned: { tr: BPE; en: BPE }[] = [];
  for (const h of [0, 1]) {
    const train = pairs.filter((_, i) => half[i] === h);
    learned.push({
      tr: new BPE(yield* bpeSteps(countWords(train.map(([t]) => t.words)), merges)),
      en: new BPE(yield* bpeSteps(countWords(train.map(([, e]) => e.words)), merges)),
    });
  }
  for (const h of [0, 1]) {
    const { tr: trBpe, en: enBpe } = learned[h];
    pairs.forEach(([t, e], i) => {
      if (half[i] === h) return; // measured on the other half
      cost["tr words"] += t.words.length;
      cost["en words"] += e.words.length;
      cost["tr/tr"] += trBpe.tokens(t.words);
      cost["en/en"] += enBpe.tokens(e.words);
      cost["tr/en"] += enBpe.tokens(t.words);
    });
  }
  const translated = new Set(pairs.map(([t]) => `${t.branch}/${t.file}`));
  const big = new BPE(yield* bpeSteps(countWords(tr.filter((d) => !translated.has(`${d.branch}/${d.file}`)).map((d) => d.words)), merges));
  for (const [t] of pairs) cost["tr/big"] += big.tokens(t.words);
  return { cost, pairs, half, learned, big };
}

/** The same at once. */
export function tokenCost(tr: readonly Doc[], en: readonly Doc[], merges = 2000): Cost {
  const gen = tokenCostSteps(tr, en, merges);
  for (;;) {
    const r = gen.next();
    if (r.done) return r.value.cost;
  }
}
