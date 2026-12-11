import { loadData } from "../data.ts";
import { byCodePoint, trLower } from "../text/text.ts";
import { promptWithRoles, replySteps, type ChatPrompt, type Reply } from "./chat.ts";
import type { Gpt } from "./data.ts";
import {
  POINTER_REPLY_TOKENS,
  resolvePointerReply,
  type EvidencePassage,
  type EvidenceSentence,
  type PointerCase,
  type PointerResolution,
} from "./evidence-pointer.ts";
import type { Tokenizer } from "./tokens.ts";

export const EVIDENCE_FEATURES = [
  "overlap",
  "number",
  "numberFit",
  "definitionFit",
  "unitFit",
  "orderFit",
  "orderConflict",
  "authorityFit",
  "authorityConflict",
  "unrecorded",
] as const;

export interface EvidenceFirstRanker {
  readonly weights: readonly number[];
  readonly bias: number;
  readonly threshold: number;
  readonly margin: number;
}

export type EvidenceFirstCondition = "all" | "selected";
export type EvidenceSelectionKind = "selected" | "empty" | "threshold" | "margin";

export interface EvidenceFirstOutput {
  text: string;
  ids: number[];
  stopped: boolean;
  /** Includes the leading document token. Null means the generator was skipped. */
  promptIds: number[] | null;
  answerCorrect: boolean;
  evidenceCorrect: boolean;
  fullyGrounded: boolean;
  abstained: boolean;
  evidenceId: string | null;
  unsupported: boolean;
}

export interface EvidenceFirstCase {
  id: string;
  family: string;
  kind: PointerCase["kind"];
  question: string;
  passages: EvidencePassage[];
  reference: string | null;
  evidenceId: string | null;
  pair?: string;
  decision: {
    selectedId: string | null;
    reason: EvidenceSelectionKind;
    scores: { id: string; score: number }[];
  };
  outputs: Record<EvidenceFirstCondition, EvidenceFirstOutput>;
}

export interface EvidenceFirstTotals {
  answerable: number;
  unanswerable: number;
  answerCorrect: number;
  evidenceCorrect: number;
  fullyGrounded: number;
  abstained: number;
  unsupported: number;
  generated: number;
}

export interface EvidenceSelectorTotals {
  answerable: number;
  unanswerable: number;
  evidenceCorrect: number;
  abstained: number;
  wrongEvidence: number;
  unsupported: number;
}

export interface EvidenceFirstFile {
  version: 1;
  featureNames: readonly (typeof EVIDENCE_FEATURES)[number][];
  ranker: EvidenceFirstRanker;
  pointer_sha256?: string;
  training?: {
    curriculum_sha256: string;
    train_questions: number;
    validation_questions: number;
    training_families: number;
    validation_families: number;
    validation: EvidenceSelectorTotals;
  };
  assessment: {
    id: string;
    provenance: string;
    protocol: "same-pointer-gpt-all-vs-selected";
    limit: typeof POINTER_REPLY_TOKENS;
    cases: EvidenceFirstCase[];
    models: Record<EvidenceFirstCondition, EvidenceFirstTotals>;
    selector?: EvidenceSelectorTotals;
  };
}

function validRanker(ranker: EvidenceFirstRanker | undefined): ranker is EvidenceFirstRanker {
  return (
    !!ranker &&
    Array.isArray(ranker.weights) &&
    ranker.weights.length === EVIDENCE_FEATURES.length &&
    [...ranker.weights, ranker.bias, ranker.threshold, ranker.margin].every(Number.isFinite) &&
    ranker.margin >= 0
  );
}

export function validateEvidenceFirstFile(value: unknown): EvidenceFirstFile {
  const file = value as EvidenceFirstFile | null;
  if (
    file?.version !== 1 ||
    !Array.isArray(file.featureNames) ||
    file.featureNames.length !== EVIDENCE_FEATURES.length ||
    !EVIDENCE_FEATURES.every((name, index) => file.featureNames[index] === name) ||
    !validRanker(file.ranker) ||
    !file.assessment?.id ||
    file.assessment.protocol !== "same-pointer-gpt-all-vs-selected" ||
    file.assessment.limit !== POINTER_REPLY_TOKENS ||
    !Array.isArray(file.assessment.cases) ||
    file.assessment.cases.length === 0 ||
    !file.assessment.models?.all ||
    !file.assessment.models?.selected
  ) {
    throw new Error("Unsupported evidence-first model data");
  }
  return file;
}

export async function loadEvidenceFirstFile(): Promise<EvidenceFirstFile> {
  return validateEvidenceFirstFile(await loadData("transformer-evidence-first"));
}

const UNITS = new Set("cm mm kg gram litre metre dakika saniye saat m g kilo ton cm² m²".split(" "));
const STOP = new Set(
  "kaç ne kadar hangi nedir demek demektir belirtir belirtmektedir ifade eder anlamına geliyor göre ilk birinci ikinci üçüncü son sonuncu nihai kesin resmi resmî onaylı doğrulanmış taslak tahmini ön geçici kayıt kayda kayıtta ölçüm etikette".split(
    " ",
  ),
);
const NUMBER = /^[0-9]+$/u;
const DEFINITION_PREFIX = ["demek", "anlam", "belirt", "ifade", "göster"];
const ORDER = [["ilk", "birinci"], ["ikinci"], ["üçüncü"], ["son", "sonuncu"]];
const AUTHORITY = new Set("kesin resmi resmî onaylı doğrulanmış nihai".split(" "));
const TENTATIVE = new Set("tahmini taslak geçici ön".split(" "));
const UNRECORDED = new Set("yok bilinmiyor yazılmadı kaydedilmedi belirtilmedi açıklanmadı".split(" "));

function tokens(text: string): string[] {
  return trLower(text.normalize("NFC")).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function key(token: string): string {
  return Array.from(token).slice(0, 4).join("");
}

function definition(words: readonly string[]): boolean {
  return words.some((word) => DEFINITION_PREFIX.some((prefix) => word.startsWith(prefix)));
}

function emittedFeatures(question: readonly string[], sentence: readonly string[]): number[] {
  const questionKeys = new Set(question.filter((word) => !STOP.has(word) && !UNITS.has(word) && !NUMBER.test(word)).map(key));
  const sentenceKeys = new Set(sentence.map(key));
  let overlap = 0;
  for (const term of questionKeys) if (sentenceKeys.has(term)) overlap++;
  const number = sentence.some((word) => NUMBER.test(word));
  const numberQuestion = question.includes("kaç") || (question.includes("ne") && question.includes("kadar"));
  const questionOrder = ORDER.filter((markers) => markers.some((marker) => question.includes(marker)));
  const sentenceOrder = ORDER.filter((markers) => markers.some((marker) => sentence.includes(marker)));
  const orderFit = questionOrder.some((order) => sentenceOrder.includes(order));
  const questionAuthority = question.some((word) => AUTHORITY.has(word));
  const sentenceAuthority = sentence.some((word) => AUTHORITY.has(word));
  const unrecorded = sentence.some((word, i) => UNRECORDED.has(word) || (word === "daha" && sentence[i + 1] === "sonra"));

  return [
    overlap / Math.max(1, questionKeys.size),
    Number(number),
    Number(number && numberQuestion),
    Number(definition(question) && definition(sentence)),
    Number(question.some((word) => UNITS.has(word) && sentence.includes(word))),
    Number(orderFit),
    Number(questionOrder.length > 0 && sentenceOrder.length > 0 && !orderFit),
    Number(questionAuthority && sentenceAuthority),
    Number(questionAuthority && !sentenceAuthority && sentence.some((word) => TENTATIVE.has(word))),
    Number(unrecorded),
  ];
}

/** The ordered inputs actually seen by the selector. */
export function evidenceFeatures(question: string, sentence: string): number[] {
  return emittedFeatures(tokens(question), tokens(sentence));
}

export interface ScoredEvidence {
  readonly sentence: EvidenceSentence;
  readonly score: number;
}

export type EvidenceSelection =
  | { kind: "selected"; candidates: readonly ScoredEvidence[]; selected: EvidenceSentence }
  | { kind: "empty" | "threshold" | "margin"; candidates: readonly ScoredEvidence[]; selected: null };

/** Score only the sentences in the caller's budget-fitted input. */
export function selectEvidence(ranker: EvidenceFirstRanker, question: string, sentences: readonly EvidenceSentence[]): EvidenceSelection {
  const query = tokens(question);
  const candidates = sentences
    .map((sentence) => {
      const values = emittedFeatures(query, tokens(sentence.text));
      const score = ranker.bias + values.reduce((acc, activity, index) => acc + activity * ranker.weights[index], 0);
      return { sentence, score };
    })
    .sort((a, b) => b.score - a.score || byCodePoint(a.sentence.id, b.sentence.id));
  const [first, runnerUp] = candidates;
  if (!first) return { kind: "empty", candidates, selected: null };
  if (first.score < ranker.threshold) return { kind: "threshold", candidates, selected: null };
  if (runnerUp && first.score - runnerUp.score < ranker.margin) return { kind: "margin", candidates, selected: null };
  return { kind: "selected", candidates, selected: first.sentence };
}

/** Ask the same pointer checkpoint with just the selected original sentence. */
export function selectedSentencePrompt(tok: Tokenizer, question: string, sentence: EvidenceSentence, context = 128): ChatPrompt | null {
  if (
    sentence.id !== `${sentence.passageId}.${sentence.position}` ||
    !/^P[1-9]\d*\.[1-9]\d*$/u.test(sentence.id) ||
    !sentence.text.trim()
  ) {
    throw new Error("Invalid selected source sentence");
  }
  const prompt = promptWithRoles(tok, `${sentence.id}: ${sentence.text} ${question}`);
  return 1 + prompt.ids.length + POINTER_REPLY_TOKENS <= context ? prompt : null;
}

interface EvidenceFirstRunBase {
  selection: EvidenceSelection;
}

export type EvidenceFirstRun = EvidenceFirstRunBase &
  (
    | { kind: "selector-abstention" | "context-limit"; prompt: null; reply: null; text: ""; resolution: null }
    | { kind: "completed"; prompt: ChatPrompt; reply: Reply; text: string; resolution: PointerResolution }
  );

export function* evidenceFirstSteps(
  model: Gpt,
  ranker: EvidenceFirstRanker,
  question: string,
  sentences: readonly EvidenceSentence[],
): Generator<number, EvidenceFirstRun> {
  const selection = selectEvidence(ranker, question, sentences);
  if (!selection.selected) return { kind: "selector-abstention", selection, prompt: null, reply: null, text: "", resolution: null };
  const prompt = selectedSentencePrompt(model.tok, question, selection.selected, model.w.cfg.context);
  if (!prompt) return { kind: "context-limit", selection, prompt: null, reply: null, text: "", resolution: null };
  const reply = yield* replySteps(model.w, prompt, POINTER_REPLY_TOKENS);
  const text = model.tok.decode(reply.ids).trim();
  const resolution = resolvePointerReply(text, [selection.selected], reply.stopped);
  return { kind: "completed", selection, prompt, reply, text, resolution };
}
