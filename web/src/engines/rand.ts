/**
 * mulberry32: a small 32-bit generator that gives the same numbers in TypeScript and in Python (the Rand classes
 * of RNN_Earthquake.py and Embeddings_Corpus.py): chapter 5's earthquakes, and chapter 6's dropped words, windows,
 * noise words and orders are the same on the page and in Python.
 */
export class Rand {
  private a: number;

  constructor(seed: number) {
    this.a = seed | 0;
  }

  clone(): Rand {
    return new Rand(this.a);
  }

  uniform(): number {
    this.a = (this.a + 0x6d2b79f5) | 0;
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  between(lo: number, hi: number): number {
    return lo + (hi - lo) * this.uniform();
  }

  /** Box–Muller (the cosine half): a standard normal number. */
  gauss(): number {
    const u1 = this.uniform();
    const u2 = this.uniform();
    return Math.sqrt(-2 * Math.log(1 - u1)) * Math.cos(2 * Math.PI * u2);
  }
}

/** 0 … n−1 in a random order: Fisher–Yates from the end, as shuffled() in Embeddings_Corpus.py. */
export function shuffled(n: number, rand: Rand): Int32Array {
  const order = new Int32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand.uniform() * (i + 1));
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  return order;
}
