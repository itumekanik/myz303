import { expect, open, overflows, test } from "./fixtures";

test("retrieval: one edited source word changes support for the same GPT draft", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "retrieval.html#deneme/rr-source-contrast");
  const lab = page.locator("#rr-source-contrast");
  const picker = lab.locator("#rr-source-contrast-case");
  const forecast = lab.locator("#rr-source-contrast-prediction");
  const reveal = lab.locator("#rr-source-contrast-reveal");
  const feedback = lab.locator("[data-contrast-feedback]");
  const preview = lab.locator("[data-contrast-source]");
  const draft = lab.locator("[data-contrast-draft]");
  const question = lab.locator("[data-contrast-question]");
  const sourceB = lab.getByRole("button", { name: "Kaynak B", exact: true });
  const reviewA = lab.locator('[data-contrast-review="A"]');
  const reviewB = lab.locator('[data-contrast-review="B"]');

  await expect(lab).toBeInViewport();
  await expect(picker).toHaveValue("badges");
  await expect(question).toContainText("Arşivde kaç rozet kaldı?");
  await expect(draft).toContainText("Yanıt: 9. Dayanak: P1.1.");
  await expect(preview.locator("mark")).toHaveText("rozet");
  await expect(reviewA).not.toBeVisible();
  await expect(reviewB).not.toBeVisible();

  await sourceB.focus();
  await sourceB.press("Enter");
  await expect(sourceB).toBeFocused();
  await expect(sourceB).toHaveAttribute("aria-pressed", "true");
  await expect(preview.locator("mark")).toHaveText("klasör");
  await expect(question).toContainText("Arşivde kaç rozet kaldı?");
  await expect(draft).toContainText("Yanıt: 9. Dayanak: P1.1.");
  await expect(reviewA).not.toBeVisible();
  await expect(reviewB).not.toBeVisible();

  await reveal.click();
  await expect(forecast).toBeFocused();
  await expect(feedback).toHaveText("Önce bir tahmin seçin.");
  await expect(reviewA).not.toBeVisible();
  await forecast.selectOption("both");
  await reveal.click();
  await expect(feedback).toHaveText("Aşağıdaki iki cümleyi soruyla tekrar karşılaştırın.");
  await expect(reviewB).toBeVisible();

  await forecast.selectOption("a");
  await expect(reviewB).not.toBeVisible();
  await reveal.click();
  await expect(feedback).toHaveText("Tahmininiz kaynaklarla uyuşuyor.");
  await expect(reviewA).toBeVisible();
  await expect(reviewB).toBeVisible();
  await expect(reviewA).toHaveAttribute("data-supported", "true");
  await expect(reviewB).toHaveAttribute("data-supported", "false");
  await expect(reviewA.locator("[data-contrast-check]")).toHaveAttribute("data-contrast-check", "pass");
  await expect(reviewB.locator("[data-contrast-check]")).toHaveAttribute("data-contrast-check", "pass");
  await expect(reviewB).toContainText("klasör");
  expect(await overflows(page)).toBe(false);

  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(picker).toHaveValue("badges");
  await expect(forecast).toHaveValue("a");
  await expect(lab.getByRole("button", { name: "Source B", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(reviewA).toBeVisible();
  await expect(reviewB).toBeVisible();
  await expect(draft).toContainText("Yanıt: 9. Dayanak: P1.1.");
  expect(await overflows(page)).toBe(false);

  await picker.selectOption("width");
  await expect(forecast).toHaveValue("");
  await expect(reviewA).not.toBeVisible();
  await expect(reviewB).not.toBeVisible();
  await forecast.selectOption("b");
  await reveal.click();
  await expect(reviewA).toHaveAttribute("data-supported", "false");
  await expect(reviewB).toHaveAttribute("data-supported", "true");
  await lab.getByRole("link", { name: "What if two sources give different values?" }).click();
  await expect(page).toHaveURL(/retrieval\.html#deneme\/rr-source-conflict$/);
  await expect(page.locator("#rr-source-conflict")).toBeInViewport();
  void errors;
});

test("retrieval: GPT reads two prompts that differ by just the marked source word", async ({ page, errors }) => {
  test.setTimeout(90_000);
  await open(page, "retrieval.html#deneme/rr-source-contrast");
  const lab = page.locator("#rr-source-contrast");
  await lab.locator("#rr-source-contrast-prediction").selectOption("a");
  await lab.locator("#rr-source-contrast-reveal").click();
  await lab.locator("#rr-source-contrast-replay").click();

  const replayA = lab.locator('[data-contrast-replay="A"]');
  const replayB = lab.locator('[data-contrast-replay="B"]');
  const replayedDraft = "Yanıt: 9. Dayanak: P1.1.";
  await expect(replayA.locator("[data-contrast-reply]")).toHaveText(replayedDraft, { timeout: 60_000 });
  await expect(replayB.locator("[data-contrast-reply]")).toHaveText(replayedDraft, { timeout: 60_000 });
  await expect(lab.getByText("GPT iki kaynakla da aynı taslağı yazdı.", { exact: true })).toBeVisible();
  await replayA.getByText("GPT’nin aldığı girdi", { exact: true }).click();
  await replayB.getByText("GPT’nin aldığı girdi", { exact: true }).click();
  await expect(replayA.locator("[data-contrast-input]")).toBeVisible();
  await expect(replayB.locator("[data-contrast-input]")).toBeVisible();
  await expect(replayA.locator("[data-contrast-input]")).toContainText("P1.1: Arşivde 9 rozet kaldı.");
  await expect(replayB.locator("[data-contrast-input]")).toContainText("P1.1: Arşivde 9 klasör kaldı.");

  const inputA = (await replayA.locator("[data-contrast-input]").textContent()) ?? "";
  const inputB = (await replayB.locator("[data-contrast-input]").textContent()) ?? "";
  expect(inputB).toBe(inputA.replace("9 rozet kaldı.", "9 klasör kaldı."));
  await expect(lab.locator("[data-contrast-draft]")).toContainText(replayedDraft);

  await lab.locator("#rr-source-contrast-case").selectOption("approved");
  await expect(replayA).not.toBeVisible();
  await expect(replayB).not.toBeVisible();
  void errors;
});
