import { expect, open, overflows, test } from "./fixtures.ts";

test("GPT chat compares real completions and exposes each generated token", async ({ page, errors }) => {
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 375, height: 790 });
  await open(page, "transformer.html#sohbet");
  const question = page.getByRole("textbox", { name: "Başlangıç veya soru" });
  await expect(question).toHaveValue("GPT nedir?", { timeout: 30_000 });
  const run = page.getByRole("button", { name: "İki modeli çalıştır" });
  await run.focus();
  await page.keyboard.press("Enter");
  const outputs = page.locator("#tc-results .tc-generated");
  await expect(outputs).toHaveCount(2, { timeout: 30_000 });
  const prompt = page.locator("#tc-results .tc-prompt");
  await expect(prompt.first()).toHaveText("GPT nedir?");
  await expect(prompt.last()).toContainText("Soru: GPT nedir?");
  await expect(outputs.last()).toContainText("bir sonraki tokenı tahmin eder");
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
