/**
 * Choosing the next token: next_token() and generate() of Transformer_Corpus.py. The tokens are put in the order
 * of their scores (ties: the smaller number first); softmax(scores / temperature) on the top_k first (0: all), then
 * only as many as needed to reach top_p of the probability; one uniform number of mulberry32 chooses among them.
 * Sums are taken one by one, as numpy's cumsum does, so the page and Python write the same tokens.
 */
import { Rand } from "../rand.ts";
import { finish } from "../run.ts";
import { nextScores, nextScoresSteps, Session, type Weights } from "./gpt.ts";

export interface Sampling {
  /** 0: always the most likely token (greedy) */
  temperature: number;
  /** keep only the k most likely tokens; 0: all */
  topK: number;
  /** keep the most likely tokens until their probability reaches p; 1: all */
  topP: number;
}

/** The tokens by score, the highest first; ties by the smaller number. */
export function ranked(z: ArrayLike<number>): Int32Array {
  const order = new Int32Array(z.length);
  for (let i = 0; i < z.length; i++) order[i] = i;
  order.sort((a, b) => z[b] - z[a] || a - b);
  return order;
}

/** The candidates a sampling setting keeps, with their probabilities after renormalising (most likely first). */
export function candidates(z: ArrayLike<number>, s: Sampling): { order: Int32Array; p: Float64Array } {
  if (s.temperature === 0) {
    let best = 0;
    for (let i = 1; i < z.length; i++) if (z[i] > z[best]) best = i;
    return { order: Int32Array.of(best), p: Float64Array.of(1) };
  }
  let order = ranked(z);
  if (s.topK > 0) order = order.subarray(0, s.topK);
  const top = z[order[0]];
  const c = new Float64Array(order.length);
  let sum = 0;
  for (let i = 0; i < order.length; i++) {
    sum += Math.exp((z[order[i]] - top) / s.temperature);
    c[i] = sum;
  }
  let m = order.length;
  if (s.topP < 1) {
    const target = s.topP * c[m - 1];
    let i = 0;
    while (i < m - 1 && c[i] < target) i++;
    m = i + 1;
  }
  const p = new Float64Array(m);
  for (let i = 0; i < m; i++) p[i] = (c[i] - (i ? c[i - 1] : 0)) / c[m - 1];
  return { order: order.slice(0, m), p };
}

/** One token (next_token() in Python). */
export function nextToken(z: ArrayLike<number>, rand: Rand, s: Sampling): number {
  if (s.temperature === 0) {
    let best = 0;
    for (let i = 1; i < z.length; i++) if (z[i] > z[best]) best = i;
    return best;
  }
  let order = ranked(z);
  if (s.topK > 0) order = order.subarray(0, s.topK);
  const top = z[order[0]];
  const c = new Float64Array(order.length);
  let sum = 0;
  for (let i = 0; i < order.length; i++) {
    sum += Math.exp((z[order[i]] - top) / s.temperature);
    c[i] = sum;
  }
  let m = order.length;
  if (s.topP < 1) {
    const target = s.topP * c[m - 1];
    let i = 0;
    while (i < m - 1 && c[i] < target) i++;
    m = i + 1;
  }
  const u = rand.uniform() * c[m - 1];
  let i = 0;
  while (i < m - 1 && !(c[i] > u)) i++;
  return order[i];
}

/**
 * A writer that keeps its cache: generate() in Python, token by token. While the text fits the context every new
 * token is one cheap pass; after that the window slides and the last `context` tokens are computed again.
 */
export class Writer {
  readonly w: Weights;
  readonly ids: number[];
  private session: Session;
  private fed = 0;

  constructor(w: Weights, prompt: readonly number[]) {
    this.w = w;
    this.ids = [0, ...prompt];
    this.session = new Session(w);
  }

  /** The scores of the next token after the text so far. */
  scores(): Float64Array {
    const C = this.w.cfg.context;
    if (this.ids.length > C) {
      this.fed = this.ids.length; // the window slides: no cache, the last C tokens from position 0
      return nextScores(this.w, this.ids.slice(-C));
    }
    return finish(this.scoreSteps());
  }

  /**
   * scores() for a page that must keep drawing: a prompt goes in a token at a time (a RAG prompt of 90 tokens took
   * 0.3 s in one piece), and once the window slides the pass yields after every block. The same steps in the same
   * order as scores(): the same numbers.
   */
  *scoreSteps(): Generator<number, Float64Array> {
    const C = this.w.cfg.context;
    if (this.ids.length > C) {
      this.fed = this.ids.length; // the window slides: no cache, the last C tokens from position 0
      return yield* nextScoresSteps(this.w, this.ids.slice(-C));
    }
    if (this.fed >= this.ids.length) {
      // nothing new since the last call: compute again from the start
      this.session = new Session(this.w);
      this.fed = 0;
    }
    while (this.fed < this.ids.length - 1) {
      this.session.feed(this.ids[this.fed++]);
      yield this.fed;
    }
    return this.session.push(this.ids[this.fed++]);
  }

  add(id: number): void {
    this.ids.push(id);
  }
}

/** The prompt and n tokens after it (generate() in Python): the numbers of what was written. */
export function generate(w: Weights, prompt: readonly number[], n: number, s: Sampling, seed: number): number[] {
  const rand = new Rand(seed);
  const writer = new Writer(w, prompt);
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    const id = nextToken(writer.scores(), rand, s);
    writer.add(id);
    out.push(id);
  }
  return out;
}
