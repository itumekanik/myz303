/**
 * Reading the GPT: lens(), surprise(), head_roles() and copy_test() of Transformer_Corpus.py, with the same numbers.
 */
import { Rand } from "../rand.ts";
import { finish } from "../run.ts";
import { readStream, scoresOf, sequenceLoss, softmaxInPlace, trace, type Trace, type Weights } from "./gpt.ts";

/** The streams a trace passed through: before the first block, then after every block. */
export const streamsOf = (tr: Trace): Float64Array[] => [tr.x, ...tr.blocks.map((b) => b.x2)];

export interface LensRow {
  /** the most likely next token after the token vectors and after every block, with its probability */
  guesses: { id: number; p: number }[];
}

/** The logit lens of a sequence: at every position, what the model would write if it stopped at each stage. */
export function lens(w: Weights, tr: Trace): LensRow[] {
  const d = w.cfg.dim;
  const stages = streamsOf(tr);
  const rows: LensRow[] = [];
  for (let i = 0; i < tr.L; i++)
    rows.push({
      guesses: stages.map((x) => {
        const p = readStream(w, x, i * d);
        softmaxInPlace(p);
        let best = 0;
        for (let v = 1; v < p.length; v++) if (p[v] > p[best]) best = v;
        return { id: best, p: p[best] };
      }),
    });
  return rows;
}

/** The probability the model gave every token of `ids` after the ones before it (ids[0] is [DOC] and gets none). */
export function surprise(w: Weights, ids: readonly number[]): Float64Array {
  const n = Math.min(ids.length, w.cfg.context + 1);
  if (n < 2) return new Float64Array(0);
  const tr = trace(w, ids.slice(0, n - 1));
  const out = new Float64Array(n - 1);
  for (let t = 0; t < n - 1; t++) {
    const p = scoresOf(w, tr.z, t * w.cfg.dim);
    softmaxInPlace(p);
    out[t] = p[ids[t + 1]];
  }
  return out;
}

export interface HeadRole {
  block: number;
  head: number;
  /** the mean weight on the token just before, on itself, on [DOC] (the document's start); the mean distance */
  previous: number;
  itself: number;
  first: number;
  distance: number;
}

/**
 * What each head does on the first `context` tokens of up to n documents of a stream, each starting with [DOC]
 * (head_roles() in Python): `first` is the weight on [DOC].
 */
export function headRoles(w: Weights, src: ArrayLike<number>, n = 64): HeadRole[] {
  const { context: L, heads: H, layers } = w.cfg;
  const starts: number[] = [];
  for (let i = 0; i + L <= src.length && starts.length < n; i++) if (src[i] === 0) starts.push(i);
  n = starts.length;
  if (!n) return [];
  const sums = Array.from({ length: layers * H }, () => ({ previous: 0, itself: 0, first: 0, distance: 0 }));
  for (const start of starts) {
    const tr = trace(w, Array.prototype.slice.call(src, start, start + L) as number[]);
    tr.blocks.forEach((b, l) => {
      for (let h = 0; h < H; h++) {
        const s = sums[l * H + h];
        for (let i = 0; i < L; i++) {
          const row = (h * L + i) * L;
          if (i > 0) {
            s.previous += b.A[row + i - 1];
            s.first += b.A[row];
          }
          s.itself += b.A[row + i];
          for (let j = 0; j <= i; j++) s.distance += b.A[row + j] * (i - j);
        }
      }
    });
  }
  return sums.map((s, k) => ({
    block: Math.floor(k / H),
    head: k % H,
    previous: s.previous / (n * (L - 1)),
    itself: s.itself / (n * L),
    first: s.first / (n * (L - 1)),
    distance: s.distance / (n * L),
  }));
}

/**
 * Does the model copy? n sequences of `length` random tokens (numbers 100 … min(V, 1500)), each written twice after
 * [DOC]: the mean loss on the first copy and on the second (copy_test() in Python).
 */
export function copyTest(w: Weights, length = 50, n = 32, seed = 0): { first: number; second: number } {
  return finish(copyTestSteps(w, length, n, seed));
}

/** copyTest() a sequence at a time: yields after each one (a sequence is a pass of 2 × length + 1 tokens). */
export function* copyTestSteps(w: Weights, length = 50, n = 32, seed = 0): Generator<number, { first: number; second: number }> {
  const V = w.cfg.V;
  length = Math.min(length, Math.floor((w.cfg.context - 1) / 2));
  const low = V > 200 ? 100 : 2; // not the most frequent tokens; a tiny vocabulary: all but [DOC] and [?]
  const pool = Math.min(V, 1500) - low;
  const rand = new Rand(seed);
  const seqs: number[][] = [];
  for (let s = 0; s < n; s++) {
    const seq: number[] = [];
    for (let t = 0; t < length; t++) seq.push(low + Math.floor(rand.uniform() * pool));
    seqs.push(seq);
  }
  let first = 0;
  let second = 0;
  for (const seq of seqs) {
    const x = [0, ...seq, ...seq];
    const ids = x.slice(0, -1);
    const tr = trace(w, ids);
    for (let t = 1; t < ids.length; t++) {
      if (t === length) continue; // the second copy's first token: nothing before it to copy from
      const z = scoresOf(w, tr.z, t * w.cfg.dim);
      const lse = softmaxLog(z);
      const loss = lse - z[x[t + 1]];
      if (t < length) first += loss;
      else if (t > length) second += loss;
    }
    yield first;
  }
  return { first: first / (n * (length - 1)), second: second / (n * (length - 1)) };
}

/** log Σ exp z, without changing z. */
function softmaxLog(z: Float64Array): number {
  let max = -Infinity;
  for (const v of z) if (v > max) max = v;
  let s = 0;
  for (const v of z) s += Math.exp(v - max);
  return max + Math.log(s);
}

/** The mean loss of a sequence's targets. */
export const meanLoss = (w: Weights, ids: readonly number[], targets: readonly number[]): number =>
  sequenceLoss(w, ids, targets) / ids.length;
