import { loadData } from "../data.ts";
import { promptWithRoles, type ChatPrompt, type EvidenceKind } from "./chat.ts";
import { gptOf, loadTransformer, type Gpt, type PackedArray } from "./data.ts";
import { normalise, type Tokenizer } from "./tokens.ts";

export const POINTER_REPLY_TOKENS = 32;
const PASSAGE_ID = /^P[1-9]\d*$/u;
const REFERENCE = /^(P[1-9]\d*\.[1-9]\d*)\.?$/u;
const POINTER_LIKE = /\bP\d+\.\d+\b/iu;
const ANSWER_PREFIX = /^yan[ıiIİ]t\s*:\s*/iu;
const EVIDENCE_FIELD = /(?:^|\s)dayanak\s*:\s*/giu;
const ABSTENTION = "bu soruyu yanıtlamak için yeterli bilgim yok";

/** The chat models' refusal sentence (“Bu soruyu yanıtlamak için yeterli bilgim yok.”). */
export const isAbstention = (text: string): boolean => normalise(text).trim().toLocaleLowerCase("tr").replace(/\.$/u, "") === ABSTENTION;

export interface EvidencePassage {
  readonly id: string;
  readonly sentences: readonly string[];
}

export interface EvidenceSentence {
  readonly id: string;
  readonly passageId: string;
  /** Position in the original passage, starting at 1. */
  readonly position: number;
  /** Original text, displayed as supplied. */
  readonly text: string;
}

export interface PointerPrompt {
  prompt: ChatPrompt;
  included: readonly EvidencePassage[];
  omitted: readonly EvidencePassage[];
  sentences: readonly EvidenceSentence[];
}

export interface PointerOutput {
  text: string;
  ids: number[];
  stopped: boolean;
  answerCorrect: boolean;
  evidenceCorrect: boolean;
  fullyGrounded: boolean;
  abstained: boolean;
  evidenceId: string | null;
  validEvidence: boolean;
  invalidEvidence: boolean;
  missingEvidence: boolean;
  unsupported: boolean;
}

export interface PointerCase {
  id: string;
  family: string;
  kind: EvidenceKind | "unit";
  question: string;
  passages: EvidencePassage[];
  reference: string | null;
  evidenceId: string | null;
  outputs: Record<"previous" | "chat", PointerOutput>;
}

export interface PointerTotals {
  answerable: number;
  unanswerable: number;
  answerCorrect: number;
  evidenceCorrect: number;
  fullyGrounded: number;
  abstained: number;
  invalidEvidence: number;
  missingEvidence: number;
  unsupported: number;
}

export interface PointerAssessment {
  id: string;
  provenance: string;
  protocol: "native-passage-labels-vs-sentence-ids";
  limit: typeof POINTER_REPLY_TOKENS;
  holdout_sha256: string;
  previous_asset_sha256: string;
  models: Record<"previous" | "chat", PointerTotals>;
  cases: PointerCase[];
}

export interface PointerFile {
  version: 1;
  base_sha256: string;
  weights: Record<string, PackedArray>;
  answer_limit: typeof POINTER_REPLY_TOKENS;
  end_token: 0;
  training: {
    initial_model: string;
    previous_sha256: string;
    selected_step: number;
    steps: number;
    train_questions: number;
    validation_questions: number;
  };
  assessment: PointerAssessment;
}

export async function loadPointerFile(): Promise<PointerFile> {
  const file = await loadData<PointerFile>("transformer-citations");
  if (
    file.version !== 1 ||
    file.answer_limit !== POINTER_REPLY_TOKENS ||
    file.end_token !== 0 ||
    file.assessment?.protocol !== "native-passage-labels-vs-sentence-ids" ||
    file.assessment.limit !== POINTER_REPLY_TOKENS
  ) {
    throw new Error("Unsupported sentence-pointer model data");
  }
  return file;
}

let loaded: Promise<{ file: PointerFile; model: Gpt }> | undefined;

export function loadPointerModel(): Promise<{ file: PointerFile; model: Gpt }> {
  loaded ??= Promise.all([loadTransformer(), loadPointerFile()])
    .then(async ([base, file]) => ({ file, model: await gptOf({ ...base.gpt, weights: file.weights }) }))
    .catch((error: unknown) => {
      loaded = undefined;
      throw error;
    });
  return loaded;
}

function sentenceGroups(passages: readonly EvidencePassage[]): EvidenceSentence[][] {
  const ids = new Set<string>();
  return passages.map(({ id, sentences }) => {
    if (!PASSAGE_ID.test(id) || id !== id.trim() || ids.has(id)) throw new Error(`Invalid or duplicate passage ID: ${id}`);
    ids.add(id);
    if (!sentences.length || sentences.some((sentence) => !sentence.trim())) {
      throw new Error(`Empty source sentence in passage: ${id}`);
    }
    return sentences.map((text, i) => ({ id: `${id}.${i + 1}`, passageId: id, position: i + 1, text }));
  });
}

function withSentenceLabels(tok: Tokenizer, question: string, sentences: readonly EvidenceSentence[]): ChatPrompt {
  const sourceLines = sentences.map(({ id, text }) => `${id}: ${text}`);
  return promptWithRoles(tok, [...sourceLines, question].join(" "));
}

/** Fit whole passages in rank order. The IDs keep their original passage labels and sentence positions. */
export function pointerPrompt(tok: Tokenizer, question: string, passages: readonly EvidencePassage[], context = 128): PointerPrompt | null {
  const fits = (prompt: ChatPrompt) => 1 + prompt.ids.length + POINTER_REPLY_TOKENS <= context;
  let prompt = promptWithRoles(tok, question);
  if (!fits(prompt)) return null;
  const sentences: EvidenceSentence[] = [];
  let count = 0;
  for (const group of sentenceGroups(passages)) {
    const trial = withSentenceLabels(tok, question, [...sentences, ...group]);
    if (!fits(trial)) break;
    prompt = trial;
    sentences.push(...group);
    count++;
  }
  return { prompt, included: passages.slice(0, count), omitted: passages.slice(count), sentences };
}

/** The literal-quotation checkpoint's native input for the same passages. */
export function quotePrompt(tok: Tokenizer, question: string, passages: readonly EvidencePassage[]): ChatPrompt {
  const sourceLines = passages.map(({ id, sentences }) => `${id}: ${sentences.join(" ")}`);
  return promptWithRoles(tok, [...sourceLines, question].join(" "));
}

export type PointerResolution =
  | { kind: "resolved"; answer: string; id: string; sentence: EvidenceSentence }
  | { kind: "invalid" | "missing" | "abstention" | "truncated"; answer: string; id: string | null; sentence: null };

/** Resolve a single complete reference against only the sentences sent to this generation. */
export function resolvePointerReply(text: string, supplied: readonly EvidenceSentence[], stopped = true): PointerResolution {
  const content = normalise(text).trim();
  const fields = [...content.matchAll(EVIDENCE_FIELD)];
  const field = fields[0];
  const answer = (field ? content.slice(0, field.index) : content).replace(ANSWER_PREFIX, "").trim();
  if (!stopped) return { kind: "truncated", answer, id: null, sentence: null };

  if (content.toLocaleLowerCase("tr").replace(/\.$/u, "") === ABSTENTION) {
    return { kind: "abstention", answer, id: null, sentence: null };
  }
  if (!field) return { kind: "missing", answer, id: null, sentence: null };
  const id = REFERENCE.exec(content.slice(field.index + field[0].length).trim())?.[1] ?? null;
  if (fields.length !== 1 || !ANSWER_PREFIX.test(content) || !answer || POINTER_LIKE.test(answer) || !id) {
    return { kind: "invalid", answer, id, sentence: null };
  }
  const matches = supplied.filter((item) => item.id === id);
  const sentence = matches[0];
  return matches.length === 1 && `${sentence.passageId}.${sentence.position}` === id && sentence.text.trim()
    ? { kind: "resolved", answer, id, sentence }
    : { kind: "invalid", answer, id, sentence: null };
}
