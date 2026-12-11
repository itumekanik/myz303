/**
 * Counting models on the GPT's tokens: NGram in Transformer_Corpus.py. Interpolated Kneser–Ney (discount 0.75) of
 * order 1, 2 or 3. The trigram's probability takes what its counts say minus the discount and gives the rest to a
 * bigram that counts in how many contexts a pair was seen; that one gives in turn to the unigram of "before how many
 * different tokens" (add-one). Order 1 is the plain frequency (add-one). Pairs and triples are keys a·V² + b·V + c.
 */
interface Counts {
  c1: Float64Array;
  c2: Map<number, number>;
  c3: Map<number, number>;
}

/** Counts singles, pairs and triples of a stream, yielding every `chunk` tokens. */
function* countSteps(src: ArrayLike<number>, V: number, chunk = 20000): Generator<number, Counts> {
  const c1 = new Float64Array(V);
  const c2 = new Map<number, number>();
  const c3 = new Map<number, number>();
  for (let a = 0; a < src.length; a += chunk) {
    countPart(src, V, a, Math.min(src.length, a + chunk), c1, c2, c3);
    yield (a + chunk) / src.length;
  }
  return { c1, c2, c3 };
}

function countPart(
  src: ArrayLike<number>,
  V: number,
  from: number,
  to: number,
  c1: Float64Array,
  c2: Map<number, number>,
  c3: Map<number, number>,
): void {
  for (let i = from; i < to; i++) {
    c1[src[i]]++;
    if (i + 1 < src.length) {
      const k = src[i] * V + src[i + 1];
      c2.set(k, (c2.get(k) ?? 0) + 1);
    }
    if (i + 2 < src.length) {
      const k = (src[i] * V + src[i + 1]) * V + src[i + 2];
      c3.set(k, (c3.get(k) ?? 0) + 1);
    }
  }
}

export class NGram {
  static readonly D = 0.75;
  readonly V: number;
  readonly order: number;
  readonly N: number;
  private readonly c1: Float64Array;
  private readonly c2: Map<number, number>;
  private readonly c3: Map<number, number>;
  /** N1+(b •) and c(b •) */
  private readonly types1: Float64Array;
  private readonly after1: Float64Array;
  /** N1+(• c) */
  private readonly cont1: Float64Array;
  /** N1+(• b c), and its sum and number of keys per b */
  private readonly cont2 = new Map<number, number>();
  private readonly cont2Total: Float64Array;
  private readonly cont2Types: Float64Array;
  /** c(a b •) and N1+(a b •) */
  private readonly after2 = new Map<number, number>();
  private readonly types2 = new Map<number, number>();
  private readonly typesTotal: number;

  /** Counts a stream in slices, then builds the model (for the page: counting the training text takes a while). */
  static *build(src: ArrayLike<number>, V: number, order = 3): Generator<number, NGram> {
    const counts = yield* countSteps(src, V);
    yield 1;
    return new NGram(src, V, order, counts);
  }

  constructor(src: ArrayLike<number>, V: number, order = 3, counts?: Counts) {
    this.V = V;
    this.order = order;
    this.N = src.length;
    let c = counts;
    if (!c) {
      c = { c1: new Float64Array(V), c2: new Map(), c3: new Map() };
      countPart(src, V, 0, src.length, c.c1, c.c2, c.c3);
    }
    this.c1 = c.c1;
    this.c2 = c.c2;
    this.c3 = c.c3;
    const add = (m: Map<number, number>, k: number, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
    this.types1 = new Float64Array(V);
    this.after1 = new Float64Array(V);
    this.cont1 = new Float64Array(V);
    for (const [k, n] of this.c2) {
      const a = Math.floor(k / V);
      const b = k - a * V;
      this.types1[a]++;
      this.after1[a] += n;
      this.cont1[b]++;
    }
    this.typesTotal = this.c2.size;
    this.cont2Total = new Float64Array(V);
    this.cont2Types = new Float64Array(V);
    for (const [k, n] of this.c3) {
      const bc = k % (V * V);
      const ab = Math.floor(k / V);
      if (!this.cont2.has(bc)) {
        const b = Math.floor(bc / V);
        this.cont2Types[b]++;
      }
      add(this.cont2, bc);
      this.cont2Total[Math.floor(bc / V)]++;
      add(this.after2, ab, n);
      add(this.types2, ab);
    }
  }

  pUnigram(c: number): number {
    return (this.cont1[c] + 1) / (this.typesTotal + this.V);
  }

  /** The bigram under the trigram: continuation counts. */
  pMiddle(b: number, c: number): number {
    const n = this.cont2Total[b];
    if (n === 0) return this.pUnigram(c);
    return (Math.max((this.cont2.get(b * this.V + c) ?? 0) - NGram.D, 0) + NGram.D * this.cont2Types[b] * this.pUnigram(c)) / n;
  }

  /** The bigram at the top: raw counts. */
  pBigram(b: number, c: number): number {
    const n = this.after1[b];
    if (n === 0) return this.pUnigram(c);
    return (Math.max((this.c2.get(b * this.V + c) ?? 0) - NGram.D, 0) + NGram.D * this.types1[b] * this.pUnigram(c)) / n;
  }

  /** The probability of token c after `context` (only its last order − 1 tokens count). */
  p(context: ArrayLike<number>, c: number): number {
    const k = context.length;
    if (this.order === 1 || k === 0) return this.order === 1 ? (this.c1[c] + 1) / (this.N + this.V) : this.pUnigram(c);
    if (this.order === 2 || k === 1) return this.pBigram(context[k - 1], c);
    const a = context[k - 2];
    const b = context[k - 1];
    const ab = a * this.V + b;
    const n = this.after2.get(ab) ?? 0;
    if (n === 0) return this.pMiddle(b, c);
    return (Math.max((this.c3.get(ab * this.V + c) ?? 0) - NGram.D, 0) + NGram.D * (this.types2.get(ab) ?? 0) * this.pMiddle(b, c)) / n;
  }

  /** −ln p after the stream's first token, optionally resetting context as the GPT does at each window. */
  losses(src: ArrayLike<number>, window = src.length): { each: Float64Array; mean: number } {
    const each = new Float64Array(Math.max(0, src.length - 1));
    let sum = 0;
    for (let i = 1; i < src.length; i++) {
      const visible = ((i - 1) % window) + 1;
      const ctx = visible >= 2 ? [src[i - 2], src[i - 1]] : [src[i - 1]];
      each[i - 1] = -Math.log(this.p(ctx, src[i]));
      sum += each[i - 1];
    }
    return { each, mean: each.length ? sum / each.length : NaN };
  }
}
