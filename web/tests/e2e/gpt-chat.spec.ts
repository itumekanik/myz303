import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import type { ChatFile } from "../../src/engines/transformer/chat.ts";
import { expect, open, overflows, test } from "./fixtures.ts";

function trainedExport(): ChatFile {
  const asset = readFileSync(new URL("../../public/data/transformer-chat.js", import.meta.url), "utf8");
  const window: { __AI_DATA__: Record<string, ChatFile> } = { __AI_DATA__: {} };
  runInNewContext(asset, { window });
  return window.__AI_DATA__["transformer-chat"];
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
  await expect(page.locator("#tc-archived-evaluation")).toContainText("Arşiv koşusu");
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
