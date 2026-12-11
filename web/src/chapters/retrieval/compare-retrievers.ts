import { loadModels, modelOf } from "../../engines/text/corpus.ts";
import { cosines, meanWordVector, unitRows } from "../../engines/text/space.ts";
import { words } from "../../engines/text/text.ts";
import { topK } from "../../engines/text/tfidf.ts";
import { replySteps } from "../../engines/transformer/chat.ts";
import type { Gpt } from "../../engines/transformer/data.ts";
import {
  pointerPrompt,
  POINTER_REPLY_TOKENS,
  resolvePointerReply,
  type PointerPrompt,
  type PointerResolution,
} from "../../engines/transformer/evidence-pointer.ts";
import { retrieve, type Passage } from "./cases.ts";

export type WordVectors = Parameters<typeof meanWordVector>[0];
export type SearchHit = { passage: Passage; score: number };

let pending: Promise<WordVectors> | undefined;

export function loadWordVectors(): Promise<WordVectors> {
  pending ??= loadModels()
    .then((file) => modelOf(file, "sgns-0"))
    .then((m) => ({ dim: m.dim, index: m.index, unit: unitRows(m.vectors, m.words.length, m.dim) }))
    .catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
  return pending;
}

export function compareRetrievers(passages: readonly Passage[], query: string, k: number, model: WordVectors) {
  const queryWords = words(query);
  const vector = meanWordVector(model, queryWords);
  const lexical = retrieve("tr", query, k, passages);
  const semantic: SearchHit[] = [];
  if (k > 0 && vector.some((value) => value !== 0)) {
    const rows = new Float64Array(passages.length * model.dim);
    for (const [i, p] of passages.entries()) rows.set(meanWordVector(model, words(`${p.title.tr} ${p.text.tr}`)), i * model.dim);
    const scores = cosines(rows, model.dim, vector);
    for (const i of topK(scores, k, (i) => scores[i] <= 0)) semantic.push({ passage: passages[i], score: scores[i] });
  }
  return { lexical, semantic, covered: [...new Set(queryWords.filter((word) => model.index.has(word)))] };
}

export interface FinishRun {
  input: PointerPrompt;
  text: string;
  resolution: PointerResolution;
}

export function* finishReply(model: Gpt, question: string, hits: readonly SearchHit[]): Generator<number, FinishRun | null> {
  const input = pointerPrompt(
    model.tok,
    question,
    hits.map(({ passage }) => ({ id: passage.id, sentences: passage.sentences.map(({ tr }) => tr) })),
    model.w.cfg.context,
  );
  if (!input) return null;
  const reply = yield* replySteps(model.w, input.prompt, POINTER_REPLY_TOKENS);
  const text = model.tok.decode(reply.ids).trim();
  return { input, text, resolution: resolvePointerReply(text, input.sentences, reply.stopped) };
}
