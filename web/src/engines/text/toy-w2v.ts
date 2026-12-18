/**
 * Tiny 2D Word2Vec engine (full Softmax, 8 civil-engineering words, 2 linear hidden neurons).
 *
 * Built as the visual pedagogical bridge before scaling to 6,775 words × 50D with negative sampling:
 * - No nonlinear activation and no bias in the hidden layer, so multiplying a one-hot input by E
 *   literally copies that word's 2 weights (w1, w2), which are plotted directly as (x, y) in 2D.
 * - Supports both Skip-gram (1 center word → predict surrounding context words) and CBOW
 *   (average 2 surrounding context words → predict target word) on the exact same 4 sentences.
 * - Turkish and English sentences have an exact 1-to-1 token-index isomorphism, so switching
 *   language preserves weights, trajectories, loss, and 2D positions identically.
 */

export type ToyMode = "skipgram" | "cbow";
export type ToyDomain = "struct" | "hydro";

export interface ToyWord {
  id: number;
  tr: string;
  en: string;
  domain: ToyDomain;
}

export interface ToySentence {
  id: number;
  domain: ToyDomain;
  /** Token indices in Turkish display order (SOV). */
  trOrder: readonly [number, number, number];
  /** Token indices in English display order (SVO). */
  enOrder: readonly [number, number, number];
}

export interface ToyExample {
  sentenceId: number;
  inputs: readonly number[];
  target: number;
}

export interface ToyForward {
  inputs: readonly number[];
  hidden: [number, number];
  logits: number[];
  probs: number[];
}

export interface ToyMetrics {
  step: number;
  loss: number;
  initLoss: number;
  /** cos(kolon, kiriş) — same domain, never co-occur in any sentence. */
  cosStruct: number;
  /** cos(kanal, boru) — same domain, never co-occur in any sentence. */
  cosHydro: number;
  /** cos(kolon, kanal) — across structural vs hydraulic domains. */
  cosCross: number;
}

export const TOY_VOCAB: readonly ToyWord[] = [
  { id: 0, tr: "kolon", en: "column", domain: "struct" },
  { id: 1, tr: "kiriş", en: "beam", domain: "struct" },
  { id: 2, tr: "yük", en: "load", domain: "struct" },
  { id: 3, tr: "taşır", en: "carries", domain: "struct" },
  { id: 4, tr: "kanal", en: "channel", domain: "hydro" },
  { id: 5, tr: "boru", en: "pipe", domain: "hydro" },
  { id: 6, tr: "su", en: "water", domain: "hydro" },
  { id: 7, tr: "iletir", en: "conveys", domain: "hydro" },
];

export const TOY_SENTENCES: readonly ToySentence[] = [
  { id: 0, domain: "struct", trOrder: [0, 2, 3], enOrder: [0, 3, 2] }, // kolon yük taşır / column carries load
  { id: 1, domain: "struct", trOrder: [1, 2, 3], enOrder: [1, 3, 2] }, // kiriş yük taşır / beam carries load
  { id: 2, domain: "hydro", trOrder: [4, 6, 7], enOrder: [4, 7, 6] }, // kanal su iletir / channel conveys water
  { id: 3, domain: "hydro", trOrder: [5, 6, 7], enOrder: [5, 7, 6] }, // boru su iletir / pipe conveys water
];

/** Default deterministic seed where Step 0 starts scrambled (cos(kolon,kanal)=+0.97) and converges cleanly. */
export const TOY_DEFAULT_SEED = 13;
export const TOY_MAX_STEPS = 100;

export function cosine2D(a: readonly [number, number], b: readonly [number, number]): number {
  const na = Math.hypot(a[0], a[1]);
  const nb = Math.hypot(b[0], b[1]);
  if (na === 0 || nb === 0) return 0;
  return (a[0] * b[0] + a[1] * b[1]) / (na * nb);
}

/** Build all ordered training examples for the chosen Word2Vec architecture. */
export function buildToyExamples(mode: ToyMode): ToyExample[] {
  const out: ToyExample[] = [];
  for (const s of TOY_SENTENCES) {
    const words = s.trOrder; // unordered set of 3 indices is identical in TR and EN
    if (mode === "skipgram") {
      for (let i = 0; i < words.length; i++) {
        for (let j = 0; j < words.length; j++) {
          if (i !== j) out.push({ sentenceId: s.id, inputs: [words[i]], target: words[j] });
        }
      }
    } else {
      for (let i = 0; i < words.length; i++) {
        out.push({
          sentenceId: s.id,
          inputs: words.filter((_, j) => j !== i),
          target: words[i],
        });
      }
    }
  }
  return out;
}

/** All distinct context targets that co-occur with `wordId` in Skip-gram mode. */
export function skipGramTargetsOf(wordId: number): number[] {
  const seen = new Set<number>();
  for (const s of TOY_SENTENCES) {
    if (!s.trOrder.includes(wordId)) continue;
    for (const w of s.trOrder) if (w !== wordId) seen.add(w);
  }
  return [...seen].sort((a, b) => a - b);
}

/** Canonical CBOW example whose target is `targetId` (or the 4 highlighted middle-word examples). */
export function cbowExampleFor(targetId: number): ToyExample {
  const all = buildToyExamples("cbow");
  return all.find((ex) => ex.target === targetId) ?? all[0];
}

export class ToyWord2Vec {
  readonly mode: ToyMode;
  readonly seed: number;
  readonly lr: number;
  readonly examples: ToyExample[];
  /** Input-to-hidden embedding matrix E (8 × 2): row i = word i's 2D coordinates (w1, w2). */
  E: [number, number][];
  /** Hidden-to-output context matrix U (8 × 2): row k scores output word k against hidden state h. */
  U: [number, number][];
  /** Trajectory of every word's (w1, w2) across training steps (index 0 = initial weights). */
  trails: [number, number][][];
  stepCount = 0;
  initLoss = 0;
  loss = 0;

  constructor(mode: ToyMode = "skipgram", seed = TOY_DEFAULT_SEED) {
    this.mode = mode;
    this.seed = seed;
    this.lr = mode === "skipgram" ? 0.7 : 0.8;
    this.examples = buildToyExamples(mode);
    this.E = [];
    this.U = [];
    this.trails = [];
    this.reset();
  }

  reset(): void {
    let s = this.seed >>> 0;
    const rnd = (): number => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return (s / 4294967296 - 0.5) * 1.4;
    };
    const V = TOY_VOCAB.length;
    this.E = Array.from({ length: V }, () => [rnd(), rnd()] as [number, number]);
    this.U = Array.from({ length: V }, () => [rnd(), rnd()] as [number, number]);
    this.trails = this.E.map(([x, y]) => [[x, y]]);
    this.stepCount = 0;
    this.initLoss = this.evaluate().loss;
    this.loss = this.initLoss;
  }

  /** Forward pass for 1 word (Skip-gram: pure row lookup) or 2 context words (CBOW: mean of rows). */
  forward(inputs: readonly number[]): ToyForward {
    const h: [number, number] = [0, 0];
    const scale = inputs.length > 0 ? 1 / inputs.length : 0;
    for (const idx of inputs) {
      h[0] += this.E[idx][0] * scale;
      h[1] += this.E[idx][1] * scale;
    }
    const V = TOY_VOCAB.length;
    const logits = new Array<number>(V);
    let maxZ = -Infinity;
    for (let k = 0; k < V; k++) {
      const z = this.U[k][0] * h[0] + this.U[k][1] * h[1];
      logits[k] = z;
      if (z > maxZ) maxZ = z;
    }
    const probs = new Array<number>(V);
    let sum = 0;
    for (let k = 0; k < V; k++) {
      const e = Math.exp(logits[k] - maxZ);
      probs[k] = e;
      sum += e;
    }
    for (let k = 0; k < V; k++) probs[k] /= sum;
    return { inputs, hidden: h, logits, probs };
  }

  /** Compute full-batch average cross-entropy loss and exact analytical gradients ∂L/∂E, ∂L/∂U. */
  evaluate(): { loss: number; gE: [number, number][]; gU: [number, number][] } {
    const V = TOY_VOCAB.length;
    const gE: [number, number][] = Array.from({ length: V }, () => [0, 0]);
    const gU: [number, number][] = Array.from({ length: V }, () => [0, 0]);
    let totalLoss = 0;
    const N = this.examples.length;

    for (const ex of this.examples) {
      const { hidden, probs } = this.forward(ex.inputs);
      totalLoss += -Math.log(Math.max(1e-12, probs[ex.target]));
      let dh0 = 0;
      let dh1 = 0;
      for (let k = 0; k < V; k++) {
        const dz = probs[k] - (k === ex.target ? 1 : 0);
        gU[k][0] += dz * hidden[0];
        gU[k][1] += dz * hidden[1];
        dh0 += dz * this.U[k][0];
        dh1 += dz * this.U[k][1];
      }
      const inv = 1 / ex.inputs.length;
      for (const idx of ex.inputs) {
        gE[idx][0] += dh0 * inv;
        gE[idx][1] += dh1 * inv;
      }
    }

    for (let i = 0; i < V; i++) {
      gE[i][0] /= N;
      gE[i][1] /= N;
      gU[i][0] /= N;
      gU[i][1] /= N;
    }
    return { loss: totalLoss / N, gE, gU };
  }

  /** Run `count` full-batch gradient-descent steps (capped at TOY_MAX_STEPS). */
  step(count = 1): ToyMetrics {
    const V = TOY_VOCAB.length;
    for (let s = 0; s < count && this.stepCount < TOY_MAX_STEPS; s++) {
      const { gE, gU } = this.evaluate();
      for (let i = 0; i < V; i++) {
        this.E[i][0] -= this.lr * gE[i][0];
        this.E[i][1] -= this.lr * gE[i][1];
        this.U[i][0] -= this.lr * gU[i][0];
        this.U[i][1] -= this.lr * gU[i][1];
      }
      this.stepCount++;
      for (let i = 0; i < V; i++) {
        this.trails[i].push([this.E[i][0], this.E[i][1]]);
      }
    }
    this.loss = this.evaluate().loss;
    return this.metrics();
  }

  metrics(): ToyMetrics {
    return {
      step: this.stepCount,
      loss: this.loss,
      initLoss: this.initLoss,
      cosStruct: cosine2D(this.E[0], this.E[1]),
      cosHydro: cosine2D(this.E[4], this.E[5]),
      cosCross: cosine2D(this.E[0], this.E[4]),
    };
  }
}
