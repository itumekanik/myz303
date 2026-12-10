/**
 * Counting words: Zipf's and Heaps' laws, the vocabulary branch by branch, and the words a model would not know.
 * The same numbers as `python Embeddings_Corpus.py stats`.
 */
import { Rand, shuffled } from "../rand.ts";
import { branchesOf, countWords, splitDocuments, type Doc } from "./text.ts";

/** Slope and intercept of the least-squares line through the points (x, y). */
export function lineFit(x: ArrayLike<number>, y: ArrayLike<number>): { slope: number; intercept: number } {
  const n = x.length;
  let xm = 0;
  let ym = 0;
  for (let i = 0; i < n; i++) {
    xm += x[i];
    ym += y[i];
  }
  xm /= n;
  ym /= n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (x[i] - xm) * (y[i] - ym);
    sxx += (x[i] - xm) ** 2;
  }
  const slope = sxy / sxx;
  return { slope, intercept: ym - slope * xm };
}

/** The counts, most frequent first (ties alphabetically, as Python's sorted order). */
export function ranked(counts: Map<string, number>): [string, number][] {
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

/** s in f(r) ∝ r^−s, fitted on the log–log plot of the `top` most frequent words. */
export function zipf(counts: Map<string, number>, top = 1000): number {
  const f = [...counts.values()].sort((a, b) => b - a).slice(0, top);
  return -lineFit(
    f.map((_, i) => Math.log(i + 1)),
    f.map((v) => Math.log(v)),
  ).slope;
}

export const HEAPS_MARKS = [1000, 2000, 5000, 10_000, 20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000];

/** V(N) = K·N^β: different words after N words, the documents in a random order. */
export function heaps(docs: readonly Doc[], seed = 0): { beta: number; K: number; points: [number, number][] } {
  const marks = new Set(HEAPS_MARKS);
  const seen = new Set<string>();
  const points: [number, number][] = [];
  let n = 0;
  for (const i of shuffled(docs.length, new Rand(seed))) {
    for (const w of docs[i].words) {
      seen.add(w);
      n++;
      if (marks.has(n)) points.push([n, seen.size]);
    }
  }
  if (!points.length || points[points.length - 1][0] !== n) points.push([n, seen.size]);
  const fit = lineFit(
    points.map((p) => Math.log(p[0])),
    points.map((p) => Math.log(p[1])),
  );
  return { beta: fit.slope, K: Math.exp(fit.intercept), points };
}

export interface BranchGrowth {
  branch: string;
  /** words of text */
  size: number;
  /** different words in the branch */
  distinct: number;
  /** different words no earlier branch had */
  added: number;
  /** the vocabulary after this branch */
  total: number;
}

/** The vocabulary as the branches are added one after the other (in the order of the plan). */
export function growth(docs: readonly Doc[], order = branchesOf(docs)): BranchGrowth[] {
  const seen = new Set<string>();
  return order.map((branch) => {
    const mine = new Set<string>();
    let size = 0;
    for (const d of docs)
      if (d.branch === branch) {
        size += d.words.length;
        for (const w of d.words) mine.add(w);
      }
    let added = 0;
    for (const w of mine)
      if (!seen.has(w)) {
        seen.add(w);
        added++;
      }
    return { branch, size, distinct: mine.size, added, total: seen.size };
  });
}

/** The words of the test documents that never occur in the others: what a word-level model has never seen. */
export function unseenShare(docs: readonly Doc[], seed = 0): { tokens: number; unseen: number; examples: string[] } {
  const held = splitDocuments(docs, 3, seed);
  const known = new Set<string>();
  docs.forEach((d, i) => {
    if (!held.has(i)) for (const w of d.words) known.add(w);
  });
  let tokens = 0;
  const unseen = new Map<string, number>();
  for (const i of [...held].sort((a, b) => a - b))
    for (const w of docs[i].words) {
      tokens++;
      if (!known.has(w)) unseen.set(w, (unseen.get(w) ?? 0) + 1);
    }
  let n = 0;
  for (const c of unseen.values()) n += c;
  return { tokens, unseen: n, examples: [...unseen.keys()].sort() };
}

export { countWords };
