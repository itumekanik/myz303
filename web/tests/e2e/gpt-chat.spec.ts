import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import type { ChatFile } from "../../src/engines/transformer/chat.ts";
import type { EvidenceFirstFile } from "../../src/engines/transformer/evidence-first.ts";
import type { PointerFile } from "../../src/engines/transformer/evidence-pointer.ts";
import { expect, open, overflows, test } from "./fixtures.ts";

function dataExport<T>(name: string): T {
  const asset = readFileSync(new URL(`../../public/data/${name}.js`, import.meta.url), "utf8");
  const window: { __AI_DATA__: Record<string, T> } = { __AI_DATA__: {} };
  runInNewContext(asset, { window });
  return window.__AI_DATA__[name];
}

function trainedExport(): ChatFile {
  return dataExport<ChatFile>("transformer-chat");
}

test("GPT chat compares real completions and exposes each generated token", async ({ page, errors }) => {
  test.setTimeout(100_000);
  const sample = trainedExport().examples[0];
  await page.setViewportSize({ width: 375, height: 790 });
  await open(page, "transformer.html#sohbet");
  const question = page.getByRole("textbox", { name: "Başlangıç veya soru" });
  await expect(question).toHaveValue(sample.question, { timeout: 30_000 });
  const run = page.getByRole("button", { name: "İki modeli çalıştır" });
  await run.focus();
  await page.keyboard.press("Enter");
  const outputs = page.locator("#tc-results .tc-generated");
  await expect(outputs).toHaveCount(2, { timeout: 30_000 });
  const prompt = page.locator("#tc-results .tc-prompt");
  await expect(prompt.first()).toHaveText(sample.question);
  await expect(prompt.last()).toContainText("Soru: " + sample.question);
  await expect(outputs.last()).toHaveText(sample.chat);
  await expect(run).toBeFocused();

  const step = page.getByRole("slider", { name: "Üretim adımı" });
  await step.focus();
  await page.keyboard.press("ArrowRight");
  await expect(step).toHaveAttribute("aria-valuetext", /^1 \//);
  await expect(page.locator(".tc-flow [aria-current=step]")).toContainText("En olası token");
  await step.press("End");
  await expect(page.locator(".tc-flow [aria-current=step]")).toContainText("Yanıtı tamamla");
  await page.locator("#tc-evidence summary").click();
  await expect(page.locator("#tc-evidence table")).toHaveCount(2);
  await expect(page.locator("#tc-archived-evaluation")).toContainText("Arşiv eğitimi");
  expect(await overflows(page)).toBe(false);

  const select = page.getByRole("combobox", { name: "Örnek başlangıçlar" });
  await select.selectOption("image-patch-ablation");
  const same = page.getByRole("checkbox", { name: /Temel GPT’ye de aynı/ });
  await same.check();
  await run.click();
  await expect(page.locator("#tc-results")).toContainText("iki model aynı token dizisini gördü", { timeout: 30_000 });
  expect(await prompt.first().textContent()).toBe(await prompt.last().textContent());
  await page.locator("#tc-reference summary").click();
  await expect(page.locator("#tc-reference p")).toContainText("yalnız bir yamayı");

  await question.fill("Bir deneyde gözlem neden önemli?");
  await expect(select).toHaveValue("");
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(page.getByRole("textbox", { name: "Prompt or question" })).toHaveValue("Bir deneyde gözlem neden önemli?");
  await expect(page.getByRole("checkbox", { name: /base GPT the same/ })).toBeChecked();
  await expect(outputs).toHaveCount(2);
  void errors;
});

test("GPT chat compares sentence IDs and free quotations and replays a held-out question", async ({ page, errors }) => {
  test.setTimeout(90_000);
  const file = dataExport<PointerFile>("transformer-citations");
  const item = file.assessment.cases.find((candidate) => candidate.outputs.chat.evidenceCorrect)!;
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "transformer.html#sohbet");
  const panel = page.locator("#tc-pointer");
  await expect(panel).toBeVisible({ timeout: 60_000 }); // three models load first (slower in Firefox and WebKit)
  await expect(panel).not.toHaveAttribute("open");
  await panel.locator("summary").first().click();
  const table = panel.getByRole("table", { name: "Ortak test sorularında iki model" });
  for (const [method, name] of [
    ["previous", "Serbest alıntı (v3)"],
    ["chat", "Cümle kimliği"],
  ] as const) {
    const total = file.assessment.models[method];
    await expect(table.getByRole("row", { name }).locator("td")).toHaveText([
      `${total.answerCorrect} / ${total.answerable}`,
      `${total.evidenceCorrect} / ${total.answerable}`,
      `${total.fullyGrounded} / ${total.answerable}`,
      `${total.abstained} / ${total.unanswerable}`,
    ]);
  }
  const picker = panel.getByRole("combobox", { name: "Cümle seçimi sorusu" });
  await picker.selectOption(item.id);
  const previous = panel.locator('[data-pointer-model="previous"]');
  const pointer = panel.locator('[data-pointer-model="chat"]');
  for (const passage of item.passages)
    for (let i = 0; i < passage.sentences.length; i++) {
      await expect(panel.locator(`[data-pointer-source="${passage.id}.${i + 1}"]`)).toContainText(passage.sentences[i]);
    }
  await expect(previous.locator("[data-pointer-output]")).toHaveText(item.outputs.previous.text);
  await expect(pointer.locator("[data-pointer-output]")).toHaveText(item.outputs.chat.text);
  if (item.outputs.chat.validEvidence) {
    const id = item.outputs.chat.evidenceId!;
    const [passage, position] = id.split(".");
    const expected = item.passages.find((value) => value.id === passage)!.sentences[Number(position) - 1];
    await expect(pointer.locator(`[data-pointer-quote="${id}"]`)).toHaveText(expected);
    await expect(pointer.locator("[data-pointer-status]")).toContainText("Kimlik girdide var");
  } else await expect(pointer.locator("[data-pointer-quote]")).toHaveCount(0);

  await panel.locator("#tc-pointer-inputs summary").click();
  for (const method of ["previous", "chat"] as const) {
    const input = panel.locator(`[data-pointer-input="${method}"]`);
    await expect(input.locator("pre")).toContainText(item.question);
    await expect(input).toContainText("Token kimlikleri · 0,");
  }
  if (item.passages.length) {
    const first = item.passages[0];
    await expect(panel.locator('[data-pointer-input="chat"] pre')).toContainText(`${first.id}.1: ${first.sentences[0]}`);
    await expect(panel.locator('[data-pointer-input="previous"] pre')).toContainText(`${first.id}: ${first.sentences.join(" ")}`);
  }
  expect(await overflows(page)).toBe(false);

  await panel.getByRole("button", { name: "Bu soruyu iki modelde yeniden çalıştır" }).click();
  await expect(panel.locator("#tc-pointer-run-status")).toContainText("kayıtlı token dizileriyle eşleşti", { timeout: 30_000 });
  await expect(previous.locator("[data-pointer-output]")).toHaveText(item.outputs.previous.text);
  await expect(pointer.locator("[data-pointer-output]")).toHaveText(item.outputs.chat.text);
  await page.locator('#lang-switch [data-lang="en"]').click();
  const englishPicker = panel.getByRole("combobox", { name: "Sentence selection question" });
  await expect(englishPicker).toHaveValue(item.id);
  await expect(panel.locator("#tc-pointer-inputs")).toHaveAttribute("open");
  expect(await overflows(page)).toBe(false);

  const wrong = file.assessment.cases.find((candidate) => candidate.outputs.chat.validEvidence && !candidate.outputs.chat.evidenceCorrect)!;
  await englishPicker.selectOption(wrong.id);
  await expect(pointer.locator("[data-pointer-quote]")).toHaveAttribute("data-pointer-quote", wrong.outputs.chat.evidenceId!);
  await expect(pointer.locator("[data-pointer-status]")).toHaveAttribute("data-pointer-status", "resolved");
  await expect(pointer).toContainText("The expected evidence was missed");

  const invalid = file.assessment.cases.find((candidate) => !candidate.outputs.chat.validEvidence && candidate.outputs.chat.evidenceId)!;
  await englishPicker.selectOption(invalid.id);
  await expect(pointer.locator("[data-pointer-status]")).toHaveAttribute("data-pointer-status", "invalid");
  await expect(pointer.locator("[data-pointer-quote]")).toHaveCount(0);
  void errors;
});

test("GPT chat replays evidence selection before asking the same model for an answer", async ({ page, errors }) => {
  test.setTimeout(100_000);
  const file = dataExport<EvidenceFirstFile>("transformer-evidence-first");
  const item = file.assessment.cases.find((candidate) => candidate.decision.selectedId && candidate.outputs.selected.promptIds)!;
  const skipped = file.assessment.cases.find((candidate) => !candidate.decision.selectedId)!;
  const pair = file.assessment.cases.find((candidate) => candidate.pair)!;
  const mate = file.assessment.cases.find((candidate) => candidate.pair === pair.pair && candidate.id !== pair.id)!;
  const selected = item.decision.selectedId!;
  const [passageId, position] = selected.split(".");
  const sentence = item.passages.find((passage) => passage.id === passageId)!.sentences[Number(position) - 1];
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "transformer.html#sohbet");
  const panel = page.locator("#tc-evidence-first");
  await expect(panel).toBeVisible({ timeout: 60_000 }); // three models load first (slower in Firefox and WebKit)
  await expect(panel).not.toHaveAttribute("open");
  await panel.locator("summary").first().click();

  const totals = panel.getByRole("table", { name: "Aynı GPT ile ayrı tutulan sorular" });
  for (const [condition, name] of [
    ["all", "Tüm kaynaklarla GPT"],
    ["selected", "Önce dayanak, sonra GPT"],
  ] as const) {
    const scores = file.assessment.models[condition];
    await expect(totals.getByRole("row", { name }).locator("td")).toHaveText([
      scores.answerCorrect + " / " + scores.answerable,
      scores.evidenceCorrect + " / " + scores.answerable,
      scores.fullyGrounded + " / " + scores.answerable,
      scores.abstained + " / " + scores.unanswerable,
    ]);
  }

  const picker = panel.getByRole("combobox", { name: "Dayanak sıralama sorusu" });
  await picker.selectOption(item.id);
  await expect(panel.locator("[data-evidence-first-source]")).toHaveCount(item.decision.scores.length);
  await expect(panel.locator("[data-evidence-first-chosen]")).toHaveAttribute("data-evidence-first-chosen", selected);
  await expect(panel.locator("[data-evidence-first-chosen]")).toContainText(sentence);
  const outputs = panel.locator("[data-evidence-first-reply]");
  await expect(outputs).toHaveText([item.outputs.all.text, item.outputs.selected.text]);
  if (item.outputs.selected.answerCorrect && !item.outputs.selected.evidenceId) {
    const selectedOutput = panel.locator('[data-evidence-first-output="selected"]');
    await expect(selectedOutput).toContainText("Cevap doğru.");
    await expect(selectedOutput.locator("[data-evidence-first-citation]")).toHaveCount(0);
  }

  const prompts = panel.locator("#tc-evidence-first-inputs");
  await prompts.locator("summary").click();
  const all = prompts.locator('[data-evidence-first-input="all"] pre');
  const only = prompts.locator('[data-evidence-first-input="selected"] pre');
  for (const passage of item.passages) {
    for (let i = 0; i < passage.sentences.length; i++) {
      const labelled = passage.id + "." + (i + 1) + ": " + passage.sentences[i];
      await expect(all).toContainText(labelled);
      if (labelled !== selected + ": " + sentence) await expect(only).not.toContainText(labelled);
    }
  }
  await expect(only).toContainText(selected + ": " + sentence);
  await expect(only).toContainText(item.question);
  expect(await overflows(page)).toBe(false);

  const run = panel.getByRole("button", { name: "Bu soruyu iki koşulda çalıştır" });
  await run.focus();
  await page.keyboard.press("Enter");
  await expect(panel.locator("#tc-evidence-first-status")).toContainText("kayıtlı eğitimle eşleşti", { timeout: 35_000 });
  await expect(outputs).toHaveText([item.outputs.all.text, item.outputs.selected.text]);
  await expect(run).toBeFocused();

  await picker.selectOption(skipped.id);
  await expect(panel.locator("[data-evidence-first-chosen]")).toHaveCount(0);
  await expect(panel.locator('[data-evidence-first-output="selected"]')).toContainText("Akış dayanak seçimi adımında durdu");
  await prompts.locator("summary").click();
  await expect(prompts.locator('[data-evidence-first-input="selected"]')).toContainText("GPT’ye girdi verilmedi");
  await run.click();
  await expect(panel.locator("#tc-evidence-first-status")).toContainText("kayıtlı eğitimle eşleşti", { timeout: 35_000 });

  await picker.selectOption(pair.id);
  await panel.getByRole("button", { name: "Aynı soruda kaynak sırasını değiştir" }).click();
  await expect(picker).toHaveValue(mate.id);
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(panel.getByRole("combobox", { name: "Evidence ranking question" })).toHaveValue(mate.id);
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("GPT chat checks units before releasing a draft and shows what a matching number can miss", async ({ page, errors }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "transformer.html#sohbet/tc-answer-check");
  const panel = page.locator("#tc-evidence-first");
  await expect(panel).toBeVisible({ timeout: 60_000 }); // three models load first (slower in Firefox and WebKit)
  await expect(panel).toHaveAttribute("open");
  const picker = panel.getByRole("combobox", { name: "Dayanak sıralama sorusu" });
  await expect(picker).toHaveValue("missing-telescope");
  const draft = panel.locator('[data-evidence-first-output="selected"]');
  const check = panel.getByRole("region", { name: "Cevap kontrolü", exact: true });
  const verdict = check.locator("[data-source-answer-verdict]");
  const release = check.locator("[data-source-answer-release]");
  await expect(draft).toContainText("Yanıt: 8 cm. Dayanak: P1.1.");
  await expect(verdict).toHaveAttribute("data-source-answer-verdict", "block");
  await expect(verdict).toContainText("8 cm");
  await expect(verdict).toContainText("8 kg");
  await expect(release).toHaveCount(0);

  const run = panel.getByRole("button", { name: "Bu soruyu iki koşulda çalıştır" });
  await run.focus();
  await page.keyboard.press("Enter");
  await expect(panel.locator("#tc-evidence-first-status")).toContainText("kayıtlı eğitimle eşleşti", { timeout: 35_000 });
  await expect(verdict).toHaveAttribute("data-source-answer-verdict", "block");
  await expect(release).toHaveCount(0);

  const badge = panel.getByRole("button", { name: "Rozet sorusu" });
  await badge.focus();
  await page.keyboard.press("Enter");
  await expect(picker).toHaveValue("missing-badges");
  await expect(badge).toBeFocused();
  await expect(verdict).toHaveAttribute("data-source-answer-verdict", "pass");
  await expect(release).toContainText("9");
  await expect(draft).toContainText("Arşivde 9 klasör kaldı.");
  await expect(check.locator("[data-answer-check-false-release]")).toContainText("çekimserlik bekliyor");

  await check.getByText("Kontrol, aynı 26 soruda neyi değiştirdi?").click();
  const scores = check.getByRole("table", { name: "Cevap kontrolünün etkisi" });
  await expect(scores.getByRole("row", { name: "Cevaplanamaz soruya verilen cevap" }).locator("td")).toHaveText(["2 / 8", "1 / 8"]);
  expect(await overflows(page)).toBe(false);
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(panel.getByRole("combobox", { name: "Evidence ranking question" })).toHaveValue("missing-badges");
  const translated = panel.getByRole("region", { name: "Answer check", exact: true });
  await expect(translated.getByRole("table", { name: "Effect of the answer check" })).toBeVisible();
  await expect(translated.locator("[data-answer-check-false-release]")).toContainText("expects abstention");
  expect(await overflows(page)).toBe(false);
  await translated.getByRole("link", { name: "Change one source word in RAG" }).click();
  await expect(page).toHaveURL(/retrieval\.html#deneme\/rr-source-contrast$/);
  await expect(page.locator("#rr-source-contrast")).toBeVisible();
  void errors;
});

test("GPT chat assessment separates grounded answers from abstention and exposes the rubric", async ({ page, errors }) => {
  const assessment = trainedExport().assessment!;
  const sourceCase = assessment.cases.find((item) => item.source && item.expected === "abstain")!;
  expect(sourceCase).toBeDefined();
  await page.setViewportSize({ width: 375, height: 790 });
  await open(page, "transformer.html#sohbet");
  const panel = page.locator("#tc-assessment");
  await panel.locator("summary").first().click();
  const answerable = panel.getByRole("table", { name: "Cevaplanabilir " + assessment.answerable + " soru" });
  const unanswerable = panel.getByRole("table", { name: "Cevaplanamaz " + assessment.unanswerable + " soru" });
  const latest = assessment.models.chat;
  const currentAnswers = [latest.correct, latest.wrong, latest.unverified, latest.unnecessary_abstention];
  const currentAbstentions = [latest.abstained, latest.unsupported];
  const fractions = (counts: number[], total: number) =>
    [...counts, total - counts.reduce((sum, n) => sum + n, 0)].map((n) => n + " / " + total);
  await expect(answerable.getByRole("row", { name: /Güncel sohbet modeli/ }).locator("td")).toHaveText(
    fractions(currentAnswers, assessment.answerable),
  );
  await expect(unanswerable.getByRole("row", { name: /Güncel sohbet modeli/ }).locator("td")).toHaveText(
    fractions(currentAbstentions, assessment.unanswerable),
  );
  await expect(panel.getByRole("columnheader", { name: "Uygun çekimserlik" })).toBeVisible();
  await expect(panel.getByRole("columnheader", { name: "Tanımlı çelişki" })).toBeVisible();
  const picker = panel.getByRole("combobox", { name: "Değerlendirme sorusu" });
  await picker.selectOption(sourceCase.id);
  await expect(panel.locator(".tc-assessment-outputs section")).toHaveCount(3);
  await expect(panel.locator(".tc-assessment-outputs")).toContainText(sourceCase.outputs.chat.text);
  await expect(panel.locator("#tc-assessment-inspector")).toContainText(sourceCase.source!);
  await panel.locator("#tc-assessment-rubric summary").click();
  await expect(panel.locator("#tc-assessment-rubric")).toContainText(sourceCase.reference);
  await expect(panel.locator("#tc-assessment-rubric")).toContainText(assessment.abstention_phrases[0]);
  expect(await overflows(page)).toBe(false);
  const field = page.getByRole("textbox", { name: "Başlangıç veya soru" });
  await panel.getByRole("button", { name: "Girdiyi canlı deneye aktar" }).click();
  await expect(field).toHaveValue(sourceCase.input);
  await expect(field).toBeFocused();
  await expect(page.getByRole("checkbox", { name: /Temel GPT’ye de aynı/ })).toBeChecked();
  await expect(picker).toHaveValue(sourceCase.id);
  void errors;
});

test("GPT chat displays separate answer and literal evidence checks and replays the same source", async ({ page, errors }) => {
  test.setTimeout(90_000);
  const data = trainedExport().evidenceAssessment!;
  const item =
    data.cases.find((entry) => entry.evidence && entry.outputs.chat.quoteExact) ??
    data.cases.find((entry) => entry.evidence && entry.outputs.chat.text);
  expect(item).toBeDefined();
  if (!item) return;
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "transformer.html#sohbet");
  const panel = page.locator("#tc-grounded");
  await panel.locator("summary").first().click();
  const table = panel.getByRole("table", { name: "Ayrı tutulan sorulardaki sonuçlar" });
  const current = data.models.chat;
  await expect(table.getByRole("columnheader", { name: "Cevap ölçütü" })).toBeVisible();
  await expect(table.getByRole("columnheader", { name: "Birebir dayanak" })).toBeVisible();
  await expect(table.getByRole("row", { name: /Güncel sohbet modeli/ }).locator("td")).toHaveText([
    current.answerCorrect + " / " + current.answerable,
    current.quoteExact + " / " + current.answerable,
    current.fullyGrounded + " / " + current.answerable,
    current.abstained + " / " + current.unanswerable,
    // refusals where the source holds the answer (3 of 10 for this model)
    data.cases.filter(
      (c) =>
        c.reference !== null &&
        /^bu soruyu yanıtlamak için yeterli bilgim yok\.?$/u.test(c.outputs.chat.text.trim().toLocaleLowerCase("tr")),
    ).length +
      " / " +
      current.answerable,
  ]);

  const picker = panel.getByRole("combobox", { name: "Kaynak değerlendirme sorusu" });
  await picker.selectOption(item.id);
  const inspector = panel.locator("#tc-grounded-inspector");
  for (const passage of item.sources) await expect(inspector).toContainText(passage);
  await expect(inspector.locator('[data-evidence-model="chat"] [data-evidence-output]')).toHaveText(item.outputs.chat.text);
  await inspector.getByText("Beklenen cevap ve dayanak").click();
  await expect(inspector.getByText(item.evidence!, { exact: false }).last()).toBeVisible();
  expect(await overflows(page)).toBe(false);

  await panel.getByRole("button", { name: "Aynı kaynak ve soru ile yeniden çalıştır" }).click();
  const field = page.getByRole("textbox", { name: "Başlangıç veya soru" });
  await expect(field).toHaveValue(item.input);
  await expect(field).toBeFocused();
  await expect(page.locator("#tc-token-budget")).toContainText(`Çıktıya ${data.limit} token ayrıldı.`);
  await expect(page.getByRole("checkbox", { name: /Temel GPT’ye de aynı/ })).toBeChecked();
  await page.getByRole("button", { name: "İki modeli çalıştır" }).click();
  await expect(page.locator("#tc-results .tc-generated").last()).toHaveText(item.outputs.chat.text, { timeout: 30_000 });
  void errors;
});
