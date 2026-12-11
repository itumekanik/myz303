/**
 * Which spans of a continuation occur in the training text? The training stream's every run of K tokens is hashed (33 bits)
 * and kept with its place in one sorted Float64Array (hash · 2²⁰ + place: exact in a double); a run of the written
 * text is looked up by its hash and checked token by token, so a collision never counts as a match.
 */

/** How many consecutive tokens make a measured span. */
export const K = 8;
const PLACE = 2 ** 20;

export interface CopyMatches {
  copied: Uint8Array;
  total: number;
  found: number;
  places: { at: number; place: number }[];
}

/** Two FNV-1a hashes of the K tokens at `at`: 33 bits. */
function hash(src: ArrayLike<number>, at: number): number {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let k = 0; k < K; k++) {
    a = Math.imul(a ^ src[at + k], 0x01000193);
    b = Math.imul(b ^ (src[at + k] + 0x9e3779b9), 0x85ebca6b);
  }
  return (a >>> 0) * 2 + ((b >>> 31) & 1);
}

export class CopyIndex {
  readonly src: ArrayLike<number>;
  private readonly keys: Float64Array;

  private constructor(src: ArrayLike<number>, keys: Float64Array) {
    this.src = src;
    this.keys = keys;
  }

  /** Builds the index, yielding every 50,000 runs (and once for the sort). */
  static *build(src: ArrayLike<number>): Generator<number, CopyIndex> {
    if (src.length >= PLACE) throw new Error("the training stream is too long for the index");
    const n = Math.max(0, src.length - K + 1);
    const keys = new Float64Array(n);
    for (let a = 0; a < n; a += 50000) {
      fill(src, keys, a, Math.min(n, a + 50000));
      yield a / n;
    }
    keys.sort();
    yield 1;
    return new CopyIndex(src, keys);
  }

  /** Where the K tokens of `ids` starting at `at` stand in the training stream (-1: nowhere). */
  find(ids: ArrayLike<number>, at: number): number {
    if (at + K > ids.length) return -1;
    const lo = hash(ids, at) * PLACE;
    let a = 0;
    let b = this.keys.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (this.keys[m] < lo) a = m + 1;
      else b = m;
    }
    for (let i = a; i < this.keys.length && this.keys[i] < lo + PLACE; i++) {
      const place = this.keys[i] - lo;
      let same = true;
      for (let k = 0; k < K && same; k++) same = this.src[place + k] === ids[at + k];
      if (same) return place;
    }
    return -1;
  }

  /**
   * Overlaps within generated tokens only. Token 0 marks a document boundary, so spans containing one cannot
   * be attributed to any single document. A total of zero means there is no span to measure.
   */
  copies(ids: readonly number[]): CopyMatches {
    const copied = new Uint8Array(ids.length);
    const places: { at: number; place: number }[] = [];
    let total = 0;
    let found = 0;
    for (let at = 0; at + K <= ids.length; at++) {
      if (ids.slice(at, at + K).includes(0)) continue;
      total++;
      const place = this.find(ids, at);
      if (place < 0) continue;
      found++;
      if (!places.length || at >= places[places.length - 1].at + K) places.push({ at, place });
      for (let k = 0; k < K; k++) copied[at + k] = 1;
    }
    return { copied, total, found, places };
  }
}

function fill(src: ArrayLike<number>, keys: Float64Array, from: number, to: number): void {
  for (let i = from; i < to; i++) keys[i] = hash(src, i) * PLACE + i;
}
