/**
 * Reading a trained model, as Attention_Corpus.py reads it: how far each head looks, a word's vectors in the
 * sentences it occurs in, and whether those vectors keep the branches apart.
 */
import { Rand } from "../rand.ts";
import { finish } from "../run.ts";
import { EVAL_SEED, forward, outputRows, SETTINGS, type Score, type Weights } from "./model.ts";
import { chooseBlanks, type Sentence } from "./sentences.ts";

/**
 * Word frequency alone, on the same blanks as the models (the bias the models start from): every blank gets the
 * same guess, the most frequent words first. `counts` are the training sentences' (add-one probabilities).
 */
export function frequencyScore(counts: ArrayLike<number>, rows: readonly Sentence[], share = SETTINGS.blanks, seed = EVAL_SEED): Score {
  const V = counts.length;
  const order = Array.from({ length: V }, (_, u) => u).sort((a, b) => counts[b] - counts[a] || a - b);
  const rank = new Int32Array(V);
  order.forEach((u, r) => (rank[u] = r));
  let total = 0;
  for (let u = 0; u < V; u++) total += counts[u];
  const rand = new Rand(seed);
  let loss = 0;
  let top1 = 0;
  let top5 = 0;
  let n = 0;
  for (const r of rows)
    for (const i of chooseBlanks(r.ids, V, rand, share)) {
      const u = r.ids[i];
      loss -= Math.log((counts[u] + 1) / (total + V));
      if (rank[u] === 0) top1++;
      if (rank[u] < 5) top5++;
      n++;
    }
  return { loss: loss / n, top1: top1 / n, top5: top5 / n, blanks: n };
}

/**
 * How far each head looks: the mean weight a word gives to the word d places away (d = −reach … reach; d < 0:
 * before it), and to everything farther (the last column). heads × (2·reach + 2); head_distances() in Python.
 */
export function headDistances(w: Weights, rows: readonly Sentence[], reach = 6): Float64Array {
  const cols = 2 * reach + 2;
  const out = new Float64Array(w.heads * cols);
  let n = 0;
  for (const r of rows) {
    const { A, L } = forward(w, r.ids);
    for (let h = 0; h < w.heads; h++)
      for (let i = 0; i < L; i++)
        for (let j = 0; j < L; j++) {
          const off = j - i;
          out[h * cols + (Math.abs(off) > reach ? cols - 1 : off + reach)] += A[(h * L + i) * L + j];
        }
    n += L;
  }
  for (let k = 0; k < out.length; k++) out[k] /= n;
  return out;
}

/** Every sentence a word occurs in, and where (a sentence twice if the word is in it twice). */
export function occurrences(rows: readonly Sentence[], word: string): { row: Sentence; at: number }[] {
  const out: { row: Sentence; at: number }[] = [];
  for (const row of rows) row.words.forEach((w, at) => (w === word ? out.push({ row, at }) : null));
  return out;
}

/**
 * The word's vector h in each of its sentences (n × d): with the word in place, or hidden behind [MASK] (then h
 * holds only what the context says).
 */
export function contextVectors(w: Weights, found: readonly { row: Sentence; at: number }[], hidden: boolean): Float64Array {
  const out = new Float64Array(found.length * w.d);
  found.forEach(({ row, at }, k) => {
    const ids = Int32Array.from(row.ids);
    if (hidden) ids[at] = w.V + 1;
    out.set(outputRows(w, ids, [at]), k * w.d);
  });
  return out;
}

/** The plain average of the other words' vectors (chapter 6's answer to "what does the context say?"), n × d. */
export function averageOfOthers(vectors: ArrayLike<number>, d: number, found: readonly { row: Sentence; at: number }[]): Float64Array {
  const V = vectors.length / d;
  const out = new Float64Array(found.length * d);
  found.forEach(({ row, at }, k) => {
    let n = 0;
    row.ids.forEach((id, i) => {
      if (i === at || id >= V) return;
      for (let j = 0; j < d; j++) out[k * d + j] += vectors[id * d + j];
      n++;
    });
    if (n) for (let j = 0; j < d; j++) out[k * d + j] /= n;
  });
  return out;
}

/** The nearest vector (cosine) of another sentence for rows r0 … r1 − 1 (−1: there is none). A plain loop, kept out of the generator. */
function nearestRows(
  X: ArrayLike<number>,
  n: number,
  d: number,
  norms: Float64Array,
  sentences: ArrayLike<unknown> | undefined,
  r0: number,
  r1: number,
  nearest: Int32Array,
): void {
  for (let r = r0; r < r1; r++) {
    let best = -Infinity;
    let at = -1;
    for (let t = 0; t < n; t++) {
      if (t === r || (sentences && sentences[t] === sentences[r])) continue;
      let s = 0;
      for (let j = 0; j < d; j++) s += X[r * d + j] * X[t * d + j];
      s /= norms[r] * norms[t];
      if (s > best) {
        best = s;
        at = t;
      }
    }
    nearest[r] = at;
  }
}

/**
 * For every vector, the nearest one (cosine) of another sentence; the share whose nearest one is of the same group.
 * `sentences` says which sentence every vector comes from (a word can occur twice in one sentence); without it,
 * every vector is its own sentence. nearest_same_branch() in Python. Yields after every `chunk` rows (n² work: a
 * frequent word has thousands of occurrences).
 */
export function* nearestSameGroupSteps(
  X: ArrayLike<number>,
  n: number,
  d: number,
  groups: ArrayLike<number | string>,
  sentences?: ArrayLike<unknown>,
  chunk = 64,
): Generator<number, { share: number; nearest: Int32Array }> {
  const norms = new Float64Array(n);
  for (let r = 0; r < n; r++) {
    let s = 0;
    for (let j = 0; j < d; j++) s += X[r * d + j] ** 2;
    norms[r] = Math.max(Math.sqrt(s), 1e-12);
  }
  const nearest = new Int32Array(n);
  for (let r0 = 0; r0 < n; r0 += chunk) {
    nearestRows(X, n, d, norms, sentences, r0, Math.min(n, r0 + chunk), nearest);
    if (r0 + chunk < n) yield (r0 + chunk) / n;
  }
  let same = 0;
  for (let r = 0; r < n; r++) if (nearest[r] >= 0 && groups[nearest[r]] === groups[r]) same++;
  return { share: n > 1 ? same / n : 0, nearest };
}

export const nearestSameGroup = (
  X: ArrayLike<number>,
  n: number,
  d: number,
  groups: ArrayLike<number | string>,
  sentences?: ArrayLike<unknown>,
): { share: number; nearest: Int32Array } => finish(nearestSameGroupSteps(X, n, d, groups, sentences));
