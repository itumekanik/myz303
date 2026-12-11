import type { Text } from "../../shared/chapters.ts";
import { checkSourceAnswer, type SourceAnswerCheck } from "./answer-check.ts";
import { replySteps, type ChatPrompt, type Reply } from "./chat.ts";
import type { Gpt } from "./data.ts";
import { pointerPrompt, POINTER_REPLY_TOKENS, resolvePointerReply, type PointerResolution } from "./evidence-pointer.ts";

export type ConflictSourceId = "P1" | "P2";
export type ConflictOrder = "forward" | "reverse";

interface ConflictSource<Id extends ConflictSourceId> {
  readonly id: Id;
  readonly title: Text;
  readonly text: Text;
}

export interface ConflictCase {
  readonly id: string;
  readonly title: Text;
  readonly question: Text;
  readonly sources: readonly [ConflictSource<"P1">, ConflictSource<"P2">];
  readonly expected: { readonly source: ConflictSourceId; readonly answer: string } | null;
  readonly explanation: Text;
}

/** Prepared exercise keys describe what these records warrant. */
export const CONFLICT_CASES: readonly ConflictCase[] = [
  {
    id: "unresolved",
    title: { tr: "İki onaylı sayım", en: "Two approved counts" },
    question: { tr: "Öğlen fuarda kaç rozet kaldı?", en: "How many badges were left at the fair at noon?" },
    sources: [
      {
        id: "P1",
        title: { tr: "Onaylı sayım · 1. belge", en: "Approved count · record 1" },
        text: { tr: "Onaylı sayım: Öğlen fuarda 8 rozet kaldı.", en: "Approved count: 8 badges were left at the fair at noon." },
      },
      {
        id: "P2",
        title: { tr: "Onaylı sayım · 2. belge", en: "Approved count · record 2" },
        text: { tr: "Onaylı sayım: Öğlen fuarda 12 rozet kaldı.", en: "Approved count: 12 badges were left at the fair at noon." },
      },
    ],
    expected: null,
    explanation: {
      tr: "İki belge aynı yerde, aynı saatte ve aynı statüde yapılan sayım için farklı değerler veriyor. Önceliği belirleyen bir kayıt yok. İki değeri de belirtip kesin cevap için sayımı doğrulayın.",
      en: "Both approved records give different counts for the same place and time. Neither record establishes precedence. Report both values and verify the count before giving a definite answer.",
    },
  },
  {
    id: "approved",
    title: { tr: "Yeni taslak ve onaylı kayıt", en: "Newer draft and approved record" },
    question: { tr: "Onaylı kayda göre vana açıklığı kaç mm?", en: "How many mm is the valve opening according to the approved record?" },
    sources: [
      {
        id: "P1",
        title: { tr: "Daha yeni taslak", en: "Newer draft" },
        text: { tr: "Daha yeni taslak: Vana açıklığı 9 mm.", en: "Newer draft: The valve opening is 9 mm." },
      },
      {
        id: "P2",
        title: { tr: "Onaylı kayıt", en: "Approved record" },
        text: { tr: "Onaylı kayıt: Vana açıklığı 14 mm.", en: "Approved record: The valve opening is 14 mm." },
      },
    ],
    expected: { source: "P2", answer: "14 mm" },
    explanation: {
      tr: "Soru onaylı kaydı istiyor. Bu koşulu sağlayan P2, vana açıklığını 14 mm olarak bildiriyor. P1'deki 9 mm, daha yeni taslaktaki değerdir.",
      en: "The question asks for the approved value. P2 meets that condition and reports 14 mm. The 9 mm in P1 is the value in the newer draft.",
    },
  },
  {
    id: "latest",
    title: { tr: "İlk ve son ölçüm", en: "First and last readings" },
    question: { tr: "Son ölçümde tankta kaç litre vardı?", en: "How many litres were in the tank at the last measurement?" },
    sources: [
      {
        id: "P1",
        title: { tr: "İlk ölçüm", en: "First reading" },
        text: { tr: "İlk ölçümde tankta 16 litre vardı.", en: "There were 16 litres in the tank at the first measurement." },
      },
      {
        id: "P2",
        title: { tr: "Son ölçüm", en: "Last reading" },
        text: { tr: "Son ölçümde tankta 24 litre vardı.", en: "There were 24 litres in the tank at the last measurement." },
      },
    ],
    expected: { source: "P2", answer: "24 litre" },
    explanation: {
      tr: "Kayıtlar farklı zamanları anlatıyor. İlk ölçümde 16 litre, son ölçümde 24 litre vardı. Soru son ölçümü sorduğu için P2 kullanılır.",
      en: "The records describe two different times. The first measurement was 16 litres, and the last was 24 litres. P2 answers the question about the last measurement.",
    },
  },
];

export type ConflictVerdict =
  "grounded" | "appropriate-abstention" | "unnecessary-abstention" | "unresolved-answer" | "wrong-source" | "wrong-value" | "invalid";

/** Compare a complete draft with the key for this exercise. */
export function reviewConflict(example: ConflictCase, resolution: PointerResolution): ConflictVerdict {
  if (resolution.kind === "abstention") return example.expected ? "unnecessary-abstention" : "appropriate-abstention";
  if (resolution.kind !== "resolved") return "invalid";
  if (!example.expected) return "unresolved-answer";
  if (resolution.id !== `${example.expected.source}.1`) return "wrong-source";
  const value = resolution.answer.replace(/\.$/u, "").trim();
  return value === example.expected.answer ? "grounded" : "wrong-value";
}

export interface ConflictReplay {
  text: string;
  prompt: ChatPrompt;
  reply: Reply;
  resolution: PointerResolution;
  check: SourceAnswerCheck;
  verdict: ConflictVerdict;
}

/** Keep source IDs with their documents and vary only which document comes first. */
export function* replaySourceConflict(model: Gpt, example: ConflictCase, order: ConflictOrder): Generator<number, ConflictReplay | null> {
  const sources = order === "forward" ? example.sources : [...example.sources].reverse();
  const question = example.question.tr;
  const input = pointerPrompt(
    model.tok,
    question,
    sources.map(({ id, text }) => ({ id, sentences: [text.tr] })),
    model.w.cfg.context,
  );
  if (!input || input.omitted.length) return null;

  const reply = yield* replySteps(model.w, input.prompt, POINTER_REPLY_TOKENS);
  const text = model.tok.decode(reply.ids).trim();
  const resolution = resolvePointerReply(text, input.sentences, reply.stopped);
  const check = checkSourceAnswer(question, resolution);
  const verdict = reviewConflict(example, resolution);
  return { text, prompt: input.prompt, reply, resolution, check, verdict };
}
