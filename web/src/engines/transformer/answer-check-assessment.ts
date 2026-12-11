import { checkSourceAnswer, type SourceAnswerCheck } from "./answer-check.ts";
import type { EvidenceFirstCase } from "./evidence-first.ts";
import { resolvePointerReply } from "./evidence-pointer.ts";

/** Check the archived one-sentence GPT draft against the sentence it actually received. */
export function assessAnswerCheck(item: EvidenceFirstCase): { check: SourceAnswerCheck | null; publishes: boolean } {
  const draft = item.outputs.selected;
  if (draft.promptIds === null) return { check: null, publishes: false };

  const supplied = item.passages
    .flatMap(({ id: passageId, sentences }) =>
      sentences.map((text, i) => ({ id: `${passageId}.${i + 1}`, passageId, position: i + 1, text })),
    )
    .filter(({ id }) => id === item.decision.selectedId);
  const resolution = resolvePointerReply(draft.text, supplied, draft.stopped);
  const check = checkSourceAnswer(item.question, resolution);
  return { check, publishes: check.verdict === "pass" };
}

export interface AnswerCheckTotals {
  answerable: number;
  unanswerable: number;
  draftAnswerCorrect: number;
  draftGrounded: number;
  draftUnsupported: number;
  published: number;
  publishedAnswerCorrect: number;
  publishedGrounded: number;
  publishedUnsupported: number;
  blocked: number;
  review: number;
  modelAbstained: number;
  selectorAbstained: number;
}

/** Apply the same grading key to the original drafts and the subset that passes the check. */
export function answerCheckTotals(cases: readonly EvidenceFirstCase[]): AnswerCheckTotals {
  const totals: AnswerCheckTotals = {
    answerable: 0,
    unanswerable: 0,
    draftAnswerCorrect: 0,
    draftGrounded: 0,
    draftUnsupported: 0,
    published: 0,
    publishedAnswerCorrect: 0,
    publishedGrounded: 0,
    publishedUnsupported: 0,
    blocked: 0,
    review: 0,
    modelAbstained: 0,
    selectorAbstained: 0,
  };
  for (const item of cases) {
    if (item.reference === null) totals.unanswerable++;
    else totals.answerable++;

    const { answerCorrect, fullyGrounded, unsupported } = item.outputs.selected;
    totals.draftAnswerCorrect += Number(answerCorrect);
    totals.draftGrounded += Number(fullyGrounded);
    totals.draftUnsupported += Number(unsupported);

    const { check } = assessAnswerCheck(item);
    switch (check?.verdict) {
      case "pass":
        totals.published++;
        totals.publishedAnswerCorrect += Number(answerCorrect);
        totals.publishedGrounded += Number(fullyGrounded);
        totals.publishedUnsupported += Number(unsupported);
        break;
      case "block":
        totals.blocked++;
        break;
      case "review":
        totals.review++;
        break;
      case "abstain":
        totals.modelAbstained++;
        break;
      case undefined:
        totals.selectorAbstained++;
        break;
    }
  }
  return totals;
}
