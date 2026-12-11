/**
 * Is a written text copied from the training text? The training stream's every run of K tokens is hashed (33 bits)
 * and kept with its place in one sorted Float64Array (hash · 2²⁰ + place: exact in a double); a run of the written
 * text is looked up by its hash and checked token by token, so a collision never counts as a copy. Only the page
 * measures this share (the chapter's spike checked the same with a set of the runs in Python).
 */

/** How many tokens in a row count as a copy (an 8-token run is rare in a new text: 1.4% of a test document's). */
export const K = 8;
const PLACE = 2 ** 20;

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
   * The runs of a text that stand in the training stream: for every token, whether it lies in a copied run of K
   * tokens; the share of the text's runs found; and where the first copied run starts in the training stream.
   */
  copies(ids: ArrayLike<number>): { copied: Uint8Array; share: number; places: { at: number; place: number }[] } {
    const copied = new Uint8Array(ids.length);
    const places: { at: number; place: number }[] = [];
    let runs = 0;
    let found = 0;
    for (let at = 0; at + K <= ids.length; at++) {
      runs++;
      const place = this.find(ids, at);
      if (place < 0) continue;
      found++;
      if (!places.length || at >= places[places.length - 1].at + K) places.push({ at, place });
      for (let k = 0; k < K; k++) copied[at + k] = 1;
    }
    return { copied, share: runs ? found / runs : 0, places };
  }
}

function fill(src: ArrayLike<number>, keys: Float64Array, from: number, to: number): void {
  for (let i = from; i < to; i++) keys[i] = hash(src, i) * PLACE + i;
}
