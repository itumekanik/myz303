import assert from "node:assert/strict";
import { it } from "node:test";
import { checkSourceAnswer } from "../../src/engines/transformer/answer-check.ts";
import { resolvePointerReply } from "../../src/engines/transformer/evidence-pointer.ts";

function source(text: string) {
  return { id: "P1.1", passageId: "P1", position: 1, text };
}

function draft(answer: string, text: string, question = "Kaç kutu kaldı?") {
  return checkSourceAnswer(question, resolvePointerReply(`Yanıt: ${answer}. Dayanak: P1.1.`, [source(text)]));
}

it("passes literal counts and preserves the actual cited sentence and draft punctuation", () => {
  const sentence = source("Montajda 6 kayış takıldı.");
  const checked = checkSourceAnswer("Kaç kayış takıldı?", resolvePointerReply("Yanıt: 6. Dayanak: P1.1.", [sentence]));
  assert.equal(checked.sentence, sentence);
  assert.deepEqual(checked, {
    verdict: "pass",
    reason: "match",
    draft: "6.",
    sentence,
    answerAmount: "6",
    sourceAmounts: ["6"],
  });
});

it("passes the chapter's own cited answers: 'ne kadar' asks for an amount, and days are a unit", () => {
  // the first two RAG cases (review 13, P1): a correct, cited draft must not go to manual review
  for (const [question, answer, text] of [
    ["K-17 ikinci okumada ne kadar yer değiştirdi?", "18 mm", "K-17 ikinci okumada 18 mm yer değiştirdi."],
    ["K-17 ilk okumada ne kadar yer değiştirdi?", "12 mm", "K-17 ilk okumada 12 mm yer değiştirdi."],
    ["Numune kaç gün bekletildi?", "2 gün", "Numune 2 gün bekletildi."],
  ]) {
    assert.equal(draft(answer, text, question).verdict, "pass", question);
  }
  assert.equal(
    draft("18 cm", "K-17 ikinci okumada 18 mm yer değiştirdi.", "K-17 ikinci okumada ne kadar yer değiştirdi?").verdict,
    "block",
  );
  assert.equal(draft("2 hafta", "Numune 2 gün bekletildi.", "Numune kaç gün bekletildi?").verdict, "block");
  // an unknown word after "kaç" may still be a unit the rule does not know
  assert.equal(draft("3", "Depoda 3 varil kaldı.", "Depoda kaç varil kaldı?").verdict, "review");
});

it("requires the cited sentence to contain the number and unit together", () => {
  const text = "İlk ölçüm 8 kg, ikinci ölçüm 5 cm.";
  const wrong = draft("8 cm", text, "Kaç cm ölçüldü?");
  assert.equal(wrong.verdict, "block");
  assert.equal(wrong.reason, "unit");
  assert.deepEqual(wrong.sourceAmounts, ["8 kg", "5 cm"]);
  assert.equal(draft("5 santimetre", text, "Kaç cm ölçüldü?").verdict, "pass");
  assert.equal(draft("8", text, "Kaç cm ölçüldü?").reason, "unit");
  assert.equal(draft("8 kg", text, "Kaç cm ölçüldü?").reason, "unit");
  assert.equal(draft("5", text).reason, "unit");
  assert.equal(draft("5 cm", text, "Kaç mm ölçüldü?").reason, "unit");
  assert.equal(draft("5 cm", text, "Kaç cm veya kaç kg ölçüldü?").verdict, "review");
});

it("handles signed decimals and unit aliases without converting values or changing source spelling", () => {
  const checked = draft("-6,25 litre", "Ayarlama −6,25 LİTRE olarak kaydedildi.", "Ne kadar litre kaydedildi?");
  assert.equal(checked.verdict, "pass");
  assert.equal(checked.answerAmount, "-6,25 litre");
  assert.deepEqual(checked.sourceAmounts, ["−6,25 LİTRE"]);
  assert.equal(draft("+6.25 cm", "Ayarlama +6.25cm olarak kaydedildi.", "Kaç cm kaydedildi?").verdict, "pass");
  assert.equal(draft("6.25 cm", "Uzunluk 6,25 cm.", "Kaç cm kaydedildi?").reason, "number");
  assert.equal(draft("80 mm", "Uzunluk 8 cm.", "Kaç mm ölçüldü?").reason, "number");
});

it("avoids partial values in longer digits, ranges, IDs, fractions and compound units", () => {
  for (const text of [
    "Depoda 18 kutu kaldı.",
    "Ölçüm 18,8 olarak kaydedildi.",
    "Başlık A-8 olarak kaydedildi.",
    "Başlık L8 olarak kaydedildi.",
    "Depoda 8–12 kutu kaldı.",
    "Depoda 8 - 12 kutu kaldı.",
    "Depoda 6 ila 8 kutu kaldı.",
    "Depoda 8/12 oranı var.",
    "Depoda 8 / 12 oranı var.",
    "Saat 8:12 olarak kaydedildi.",
    "İlerleme %8 olarak kaydedildi.",
    "Hız 8 m/s olarak kaydedildi.",
  ]) {
    assert.equal(draft("8", text).reason, "number", text);
  }
  for (const text of ["Açıklık 8 mm – 9 mm.", "Oran 8 mm / 9 mm."]) {
    assert.equal(draft("8 mm", text, "Kaç mm ölçüldü?").reason, "number", text);
    assert.equal(draft("9 mm", text, "Kaç mm ölçüldü?").reason, "number", text);
  }
});

it("leaves free-form, unknown units, written numbers and ranges for review", () => {
  for (const reply of ["engel", "sekiz kutu", "8 kutu", "8 cubit", "8 kg veya 5 cm", "8-12", "8 / 12", "12.000,00"]) {
    const checked = draft(reply, "İlk ölçüm 8 kg, ikinci ölçüm 5 cm.");
    assert.equal(checked.verdict, "review", reply);
    assert.equal(checked.reason, "text", reply);
    assert.equal(checked.answerAmount, null, reply);
  }
});

it("does not verify an unavailable or malformed citation and preserves explicit model abstention", () => {
  const supplied = [source("Montajda 6 kayış takıldı.")];
  const check = (text: string, stopped = true) => checkSourceAnswer("Kaç kayış takıldı?", resolvePointerReply(text, supplied, stopped));
  assert.equal(check("Yanıt: 6. Dayanak: P2.1.").reason, "reference");
  assert.equal(check("Yanıt: 6. Dayanak: P2.1.").sentence, null);
  assert.equal(check("Yanıt: 6. Dayanak: P1.1. P2.1.").reason, "format");
  assert.equal(check("Yanıt: 6.").reason, "format");
  assert.equal(check("Yanıt: 6. Dayanak: P1.1.", false).reason, "format");
  const abstained = check("Bu soruyu yanıtlamak için yeterli bilgim yok.");
  assert.equal(abstained.verdict, "abstain");
  assert.equal(abstained.reason, "model-abstention");
});

it("deliberately leaves relevance to the question outside the literal check", () => {
  assert.equal(draft("9", "Arşivde 9 klasör kaldı.", "Arşivde kaç rozet kaldı?").verdict, "pass");
});

it("checks the entire quantity including grouping, separated signs and engineering units", () => {
  for (const space of [" ", "\u00a0", "\u202f"]) {
    const source = `Yük 1${space}500 kg.`;
    const partial = draft("500 kg", source, "Kaç kg?");
    assert.equal(partial.verdict, "block");
    assert.deepEqual(partial.sourceAmounts, [`1${space}500 kg`]);
    assert.equal(draft("1500 kg", source, "Kaç kg?").verdict, "pass");
    assert.equal(draft("8 m", `Kot −${space}8 m.`, "Kaç m?").verdict, "block");
    assert.equal(draft("-8 m", `Kot −${space}8 m.`, "Kaç m?").verdict, "pass");
  }
  assert.equal(draft("8", "Basınç 8 MPa.", "Kaç kPa?").verdict, "block");
  assert.equal(draft("8 mPa", "Basınç 8 MPa.", "Kaç MPa?").verdict, "block");
  assert.equal(draft("8 MPa", "Basınç 8 MPa.", "Kaç MPa?").verdict, "pass");
  assert.equal(draft("8", "Basınç 8 psi.", "Kaç psi?").verdict, "review");
  assert.equal(draft("8", "Basınç 8 psi.", "Basınç neydi?").verdict, "review");
  assert.equal(draft("500 g", "Kütle 500 kg.", "Kaç kg?").verdict, "block");
  assert.equal(draft("500 kg", "Kütle 500 kg.", "Kaç kg?").verdict, "pass");
});
