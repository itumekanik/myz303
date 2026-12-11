import type { Text } from "../../shared/chapters.ts";
import { checkSourceAnswer, type SourceAnswerCheck } from "./answer-check.ts";
import { replySteps, type ChatPrompt, type Reply } from "./chat.ts";
import type { Gpt } from "./data.ts";
import { selectedSentencePrompt } from "./evidence-first.ts";
import { POINTER_REPLY_TOKENS, resolvePointerReply, type EvidenceSentence } from "./evidence-pointer.ts";

export type ContrastSide = 0 | 1;

interface ContrastVariant {
  readonly word: Text;
  readonly supported: boolean;
  readonly explanation: Text;
}

export interface SourceContrast {
  readonly id: string;
  readonly title: Text;
  readonly question: Text;
  readonly answer: string;
  readonly before: Text;
  readonly after: Text;
  readonly variants: readonly [ContrastVariant, ContrastVariant];
}

/** Authored teaching pairs. The Badges B sentence and its fixed draft come from the evidence-first run. */
export const SOURCE_CONTRASTS: readonly SourceContrast[] = [
  {
    id: "badges",
    title: { tr: "Sayı hangi nesneye ait?", en: "Which object does the number count?" },
    question: { tr: "Arşivde kaç rozet kaldı?", en: "How many badges are left in the archive?" },
    answer: "9",
    before: { tr: "Arşivde 9 ", en: "The archive still holds 9 " },
    after: { tr: " kaldı.", en: "." },
    variants: [
      {
        word: { tr: "rozet", en: "badges" },
        supported: true,
        explanation: {
          tr: "Cümle arşivde kalan rozetleri sayıyor ve 9 sayısını veriyor.",
          en: "The sentence counts the badges left in the archive and gives the number 9.",
        },
      },
      {
        word: { tr: "klasör", en: "folders" },
        supported: false,
        explanation: {
          tr: "9 sayısı klasörlere ait. Arşivde kalan rozet sayısı belirsiz.",
          en: "The number 9 counts folders. The number of badges left in the archive is unknown.",
        },
      },
    ],
  },
  {
    id: "width",
    title: { tr: "Hangi ölçü verildi?", en: "Which dimension was measured?" },
    question: { tr: "Vazonun genişliği kaç cm?", en: "How wide is the vase in cm?" },
    answer: "8 cm",
    before: { tr: "Vazonun ", en: "The vase’s " },
    after: { tr: " 8 cm.", en: " is 8 cm." },
    variants: [
      {
        word: { tr: "yüksekliği", en: "height" },
        supported: false,
        explanation: {
          tr: "8 cm vazonun yüksekliğine ait. Soru genişliğini istiyor.",
          en: "The 8 cm value is the vase’s height. The question asks for its width.",
        },
      },
      {
        word: { tr: "genişliği", en: "width" },
        supported: true,
        explanation: { tr: "Cümlede vazonun genişliği 8 cm olarak veriliyor.", en: "The sentence gives 8 cm as the vase’s width." },
      },
    ],
  },
  {
    id: "approved",
    title: { tr: "Belgenin durumu ne?", en: "What is the status of the record?" },
    question: { tr: "Onaylı kayda göre kapak kaç mm kalınlığında?", en: "How thick is the lid in mm according to the approved record?" },
    answer: "12 mm",
    before: { tr: "", en: "" },
    after: { tr: " kayıt: Kapak 12 mm kalınlığında.", en: " record: The lid is 12 mm thick." },
    variants: [
      {
        word: { tr: "Onaylı", en: "Approved" },
        supported: true,
        explanation: {
          tr: "Onaylı kayıt, kapağın kalınlığını 12 mm olarak bildiriyor.",
          en: "The approved record reports a lid thickness of 12 mm.",
        },
      },
      {
        word: { tr: "Taslak", en: "Draft" },
        supported: false,
        explanation: {
          tr: "12 mm taslak kayıttaki değer. Soru onaylı kayıttaki ölçüyü istiyor.",
          en: "The draft record gives 12 mm. The question asks for the approved measurement.",
        },
      },
    ],
  },
];

const SOURCE_ID = "P1.1";

export function contrastSource(contrast: SourceContrast, side: ContrastSide): EvidenceSentence {
  return { id: SOURCE_ID, passageId: "P1", position: 1, text: contrast.before.tr + contrast.variants[side].word.tr + contrast.after.tr };
}

export function contrastDraft(contrast: SourceContrast): string {
  return `Yanıt: ${contrast.answer}. Dayanak: ${SOURCE_ID}.`;
}

export function checkContrast(contrast: SourceContrast, side: ContrastSide): SourceAnswerCheck {
  const question = contrast.question.tr;
  return checkSourceAnswer(question, resolvePointerReply(contrastDraft(contrast), [contrastSource(contrast, side)]));
}

export interface ContrastReplay {
  text: string;
  prompt: ChatPrompt;
  reply: Reply;
  check: SourceAnswerCheck;
}

/** Replay the edited source with the same one-sentence GPT and decoding budget. */
export function* replaySourceContrast(model: Gpt, contrast: SourceContrast, side: ContrastSide): Generator<number, ContrastReplay | null> {
  const question = contrast.question.tr;
  const source = contrastSource(contrast, side);
  const prompt = selectedSentencePrompt(model.tok, question, source, model.w.cfg.context);
  if (!prompt) return null;
  const reply = yield* replySteps(model.w, prompt, POINTER_REPLY_TOKENS);
  const text = model.tok.decode(reply.ids).trim();
  const check = checkSourceAnswer(question, resolvePointerReply(text, [source], reply.stopped));
  return { text, prompt, reply, check };
}
