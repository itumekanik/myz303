import { loadData } from "../data.ts";
import { Rand } from "../rand.ts";
import type { PackedArray } from "./data.ts";
import type { Weights } from "./gpt.ts";
import { nextToken, Writer, type Sampling } from "./sample.ts";
import { normalise, type Tokenizer } from "./tokens.ts";

export const MAX_REPLY_TOKENS = 48;
const GREEDY: Sampling = { temperature: 0, topK: 0, topP: 1 };

interface ChatScore {
  loss: number;
  targets: number;
  examples: number;
  stop_rate: number;
  exact_matches: number;
}

export interface ChatExample {
  id: string;
  split: "train" | "paraphrase" | "test";
  question: string;
  reference: string;
  base: string;
  chat: string;
  prompt_ids: number[];
  base_ids: number[];
  chat_ids: number[];
  base_stopped: boolean;
  chat_stopped: boolean;
}

export type AssessmentOutcome = "correct" | "wrong" | "unverified" | "abstained" | "unnecessary_abstention" | "unsupported" | "no_answer";
export type AssessmentModel = "base" | "previous" | "chat";

export interface AssessmentCase {
  id: string;
  question: string;
  input: string;
  source: string | null;
  reference: string;
  expected: "answer" | "abstain";
  required: string[][];
  contradictions: string[];
  outputs: Record<AssessmentModel, { text: string; stopped: boolean; outcome: AssessmentOutcome }>;
}

export interface ChatAssessment {
  protocol: string;
  answerable: number;
  unanswerable: number;
  families: number;
  abstention_phrases: string[];
  models: Record<AssessmentModel, Record<AssessmentOutcome, number>>;
  cases: AssessmentCase[];
}

export interface ChatFile {
  version: 1;
  answer_limit: 48;
  end_token: 0;
  weights: Record<string, PackedArray>;
  training: {
    dataset: string;
    seed: number;
    steps: number;
    selected_step: number;
    train_questions: number;
    validation_questions: number;
    test_questions: number;
    loss: "assistant-only";
    history: { step: number; train_loss: number | null; validation_loss: number }[];
  };
  evaluation: { base: ChatScore; chat: ChatScore };
  paraphrases: { base: ChatScore; chat: ChatScore };
  archived_evaluation?: { base: ChatScore; chat: ChatScore };
  examples: ChatExample[];
  assessment?: ChatAssessment;
}

export function loadChat(): Promise<ChatFile> {
  return loadData<ChatFile>("transformer-chat");
}

export interface ChatPrompt {
  text: string;
  /** The writer prepends token 0. */
  ids: number[];
}

export function questionText(text: string): string {
  return normalise(text).replace(/\n+/g, " ");
}

/** Trailing newline is a token on its own since encode() strips trailing whitespace. */
export function promptWithRoles(tok: Tokenizer, text: string): ChatPrompt {
  const newline = tok.index.get("\n");
  if (newline === undefined) throw new Error("The chat model needs a newline token");
  const prefix = `Soru: ${questionText(text)}\nCevap:`;
  return { text: prefix + "\n", ids: [...tok.encode(prefix), newline] };
}

export interface Reply {
  ids: number[];
  stopped: boolean;
}

/** Run the same deterministic decoder for both checkpoints. Token 0 ends the completion. */
export function* replySteps(w: Weights, prompt: ChatPrompt, limit = MAX_REPLY_TOKENS): Generator<number, Reply> {
  const writer = new Writer(w, prompt.ids);
  if (writer.ids.length + limit > w.cfg.context) throw new RangeError("The prompt and reply must fit the context window");
  const rand = new Rand(0);
  const ids: number[] = [];
  for (let i = 0; i < limit; i++) {
    const z = yield* writer.scoreSteps();
    const id = nextToken(z, rand, GREEDY);
    if (id === 0) return { ids, stopped: true };
    writer.add(id);
    ids.push(id);
    yield ids.length;
  }
  return { ids, stopped: false };
}
