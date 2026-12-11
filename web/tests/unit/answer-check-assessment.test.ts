import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { it } from "node:test";
import { runInNewContext } from "node:vm";
import { answerCheckTotals, assessAnswerCheck } from "../../src/engines/transformer/answer-check-assessment.ts";
import { validateEvidenceFirstFile } from "../../src/engines/transformer/evidence-first.ts";

const filename = new URL("../../public/data/transformer-evidence-first.js", import.meta.url);
const window: { __AI_DATA__?: Record<string, unknown> } = {};
runInNewContext(readFileSync(filename, "utf8"), { window });
const { cases, models } = validateEvidenceFirstFile(window.__AI_DATA__?.["transformer-evidence-first"]).assessment;

function example(id: string) {
  const item = cases.find((candidate) => candidate.id === id);
  assert.ok(item, id);
  return item;
}

it("grades published answers as a subset of the unchanged selected-condition drafts", () => {
  const totals = answerCheckTotals(cases);
  assert.deepEqual(totals, {
    answerable: 18,
    unanswerable: 8,
    draftAnswerCorrect: 10,
    draftGrounded: 6,
    draftUnsupported: 2,
    published: 7,
    publishedAnswerCorrect: 6,
    publishedGrounded: 6,
    publishedUnsupported: 1,
    blocked: 8,
    review: 1,
    modelAbstained: 4,
    selectorAbstained: 6,
  });
  assert.equal(totals.draftAnswerCorrect, models.selected.answerCorrect);
  assert.equal(totals.draftGrounded, models.selected.fullyGrounded);
  assert.equal(totals.draftUnsupported, models.selected.unsupported);
  assert.equal(totals.published + totals.blocked + totals.review + totals.modelAbstained, models.selected.generated);
  assert.equal(totals.published + totals.blocked + totals.review + totals.modelAbstained + totals.selectorAbstained, cases.length);
});

it("resolves citations only in the one-sentence draft's original prompt", () => {
  const item = example("van-pallets");
  assert.equal(item.passages[0].id, "P1");
  assert.equal(item.decision.selectedId, "P2.1");
  assert.equal(item.outputs.selected.answerCorrect, true);
  assert.match(item.outputs.selected.text, /P1\.1\.$/u);
  const { check, publishes } = assessAnswerCheck(item);
  assert.equal(publishes, false);
  assert.equal(check?.reason, "reference");
  assert.equal(check.sentence, null);
});

it("distinguishes no generation, model abstention and deferred text review", () => {
  assert.deepEqual(assessAnswerCheck(example("empty-screens")), { check: null, publishes: false });
  const abstention = assessAnswerCheck(example("missing-last-trays"));
  assert.equal(abstention.publishes, false);
  assert.equal(abstention.check?.reason, "model-abstention");
  const review = assessAnswerCheck(example("green-branch"));
  assert.equal(review.publishes, false);
  assert.equal(review.check?.verdict, "review");
  assert.equal(review.check.reason, "text");
});

it("blocks a changed unit and exposes a matching number from the wrong subject", () => {
  const telescope = example("missing-telescope");
  assert.equal(telescope.outputs.selected.unsupported, true);
  const changedUnit = assessAnswerCheck(telescope);
  assert.equal(changedUnit.publishes, false);
  assert.equal(changedUnit.check?.reason, "unit");
  assert.equal(changedUnit.check.sentence?.text, "Teleskopun ağırlığı 8 kg.");

  const badges = example("missing-badges");
  assert.equal(badges.outputs.selected.unsupported, true);
  const wrongSubject = assessAnswerCheck(badges);
  assert.equal(wrongSubject.publishes, true);
  assert.equal(wrongSubject.check?.reason, "match");
  assert.equal(wrongSubject.check.sentence?.text, "Arşivde 9 klasör kaldı.");
});
