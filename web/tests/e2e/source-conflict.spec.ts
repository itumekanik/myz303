import { expect, open, overflows, test } from "./fixtures";

test("sentence order: the same evidence moves to a new ID, and citation accuracy is counted separately", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "retrieval.html#deneme/rr-source-conflict");
  const lab = page.locator("#rr-position-lab");
  await lab.locator("summary").click();
  await lab.locator("#rr-position-0").selectOption("P1.1");
  await lab.locator("#rr-position-1").selectOption("P1.1");
  await lab.getByRole("button").focus();
  await page.keyboard.press("Enter");
  const score = lab.locator("[data-position-score]");
  await expect(score).toContainText("siz 1/2, GPT 2/2", { timeout: 60_000 });
  await expect(lab.getByRole("button")).toBeFocused(); // aria-disabled while it ran, not disabled (reviews/13)
  await expect(score).toContainText("21 yanıtın 18 tanesinde P1.1");
  await lab.locator("#rr-position-1").selectOption("P1.2");
  await expect(score).toContainText("siz 2/2, GPT 2/2");
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(score).toContainText("you 2/2, GPT 2/2");
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: conflicting, approved and time-specific sources call for different judgments", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "retrieval.html#deneme/rr-source-conflict");

  const lab = page.locator("#rr-source-conflict");
  const picker = lab.locator("#rr-source-conflict-case");
  const prediction = lab.locator("#rr-source-conflict-prediction");
  const reveal = lab.locator("#rr-source-conflict-reveal");
  const question = lab.locator("[data-conflict-question]");
  const feedback = lab.locator("[data-conflict-feedback]");
  const explanation = lab.locator("[data-conflict-explanation]");
  const answer = lab.locator("[data-conflict-answer]");
  const replay = lab.locator("#rr-source-conflict-replay");
  const sourceOne = lab.locator('[data-conflict-source="P1"]');
  const sourceTwo = lab.locator('[data-conflict-source="P2"]');

  await expect(lab).toBeInViewport();
  await expect(lab.getByRole("heading", { name: "Kaynaklar çeliştiğinde", exact: true })).toBeVisible();
  await expect(picker).toHaveValue("unresolved");
  await expect(question).toContainText("Öğlen fuarda kaç rozet kaldı?");
  await expect(sourceOne).toContainText("Onaylı sayım: Öğlen fuarda 8 rozet kaldı.");
  await expect(sourceTwo).toContainText("Onaylı sayım: Öğlen fuarda 12 rozet kaldı.");
  await expect(explanation).not.toBeVisible();
  await expect(replay).not.toBeVisible();

  await reveal.focus();
  await reveal.press("Enter");
  await expect(prediction).toBeFocused();
  await expect(feedback).toHaveText("Önce bir karar seçin.");
  await expect(explanation).not.toBeVisible();

  await prediction.selectOption("P1");
  await reveal.press("Enter");
  await expect(feedback).toHaveText("Kararınızı sorudaki koşula göre tekrar değerlendirin.");
  await expect(explanation).toContainText("Önceliği belirleyen bir kayıt yok.");

  await prediction.selectOption("unresolved");
  await expect(explanation).not.toBeVisible();
  await reveal.press("Enter");
  await expect(feedback).toHaveText("Kararınız kaynaklarla uyuşuyor.");
  await expect(explanation).toContainText("İki değeri de belirtip kesin cevap için sayımı doğrulayın.");
  await expect(replay).toBeVisible();
  expect(await overflows(page)).toBe(false);

  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(lab.getByRole("heading", { name: "When sources disagree", exact: true })).toBeVisible();
  await expect(picker).toHaveValue("unresolved");
  await expect(prediction).toHaveValue("unresolved");
  await expect(feedback).toHaveText("Your decision matches the sources.");
  await expect(sourceTwo).toContainText("Approved count: 12 badges were left at the fair at noon.");
  await expect(explanation).toContainText("Neither record establishes precedence.");

  await picker.selectOption("approved");
  await expect(prediction).toHaveValue("");
  await expect(explanation).not.toBeVisible();
  await expect(sourceOne).toContainText("Newer draft: The valve opening is 9 mm.");
  await prediction.selectOption("P2");
  await reveal.click();
  await expect(feedback).toHaveText("Your decision matches the sources.");
  await expect(answer).toContainText("14 mm");

  await picker.selectOption("latest");
  await expect(prediction).toHaveValue("");
  await expect(explanation).not.toBeVisible();
  await expect(question).toContainText("at the last measurement?");
  await prediction.selectOption("P2");
  await reveal.click();
  await expect(feedback).toHaveText("Your decision matches the sources.");
  await expect(answer).toContainText("24 litre");
  await expect(explanation).toContainText("The records describe two different times.");
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: GPT changes its answer when source order changes but keeps the wrong citation", async ({ page, errors }) => {
  test.setTimeout(90_000);
  await open(page, "retrieval.html#deneme/rr-source-conflict");

  const lab = page.locator("#rr-source-conflict");
  const picker = lab.locator("#rr-source-conflict-case");
  const prediction = lab.locator("#rr-source-conflict-prediction");
  const replay = lab.locator("#rr-source-conflict-replay");
  await picker.selectOption("approved");
  await prediction.selectOption("P2");
  await lab.locator("#rr-source-conflict-reveal").click();
  await replay.click();

  const forward = lab.locator('[data-conflict-run="forward"]');
  const reverse = lab.locator('[data-conflict-run="reverse"]');
  const forwardDraft = "Yanıt: 9 mm. Dayanak: P1.1.";
  const reverseDraft = "Yanıt: 14 mm. Dayanak: P1.1.";
  await expect(forward.locator("[data-conflict-reply]")).toHaveText(forwardDraft, { timeout: 60_000 });
  await expect(reverse.locator("[data-conflict-reply]")).toHaveText(reverseDraft, { timeout: 60_000 });
  await expect(lab.locator("[data-conflict-comparison]")).toHaveAttribute("data-conflict-comparison-kind", "changed-answer");
  for (const run of [forward, reverse]) {
    await expect(run.locator("[data-conflict-resolution]")).toHaveAttribute("data-conflict-resolution", "resolved");
    await expect(run.locator("[data-conflict-verdict]")).toHaveAttribute("data-conflict-verdict", "wrong-source");
    await expect(run.locator("[data-conflict-citation]")).toContainText("P1.1");
    await run.getByText("GPT’nin aldığı girdi", { exact: true }).click();
    await expect(run.locator("[data-conflict-input]")).toBeVisible();
  }
  await expect(forward.locator("[data-conflict-amount]")).toHaveAttribute("data-conflict-amount", "pass");
  await expect(reverse.locator("[data-conflict-amount]")).toHaveAttribute("data-conflict-amount", "block");

  const p1 = "P1.1: Daha yeni taslak: Vana açıklığı 9 mm.";
  const p2 = "P2.1: Onaylı kayıt: Vana açıklığı 14 mm.";
  const suffix = " Onaylı kayda göre vana açıklığı kaç mm?\nCevap:\n";
  expect(await forward.locator("[data-conflict-input]").textContent()).toBe(`Soru: ${p1} ${p2}${suffix}`);
  expect(await reverse.locator("[data-conflict-input]").textContent()).toBe(`Soru: ${p2} ${p1}${suffix}`);

  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(picker).toHaveValue("approved");
  await expect(prediction).toHaveValue("P2");
  await expect(replay).toHaveText("Run GPT in both source orders");
  await expect(forward.locator("[data-conflict-reply]")).toHaveText(forwardDraft);
  await expect(reverse.locator("[data-conflict-reply]")).toHaveText(reverseDraft);

  await picker.selectOption("latest");
  await expect(prediction).toHaveValue("");
  await expect(forward).not.toBeVisible();
  await expect(reverse).not.toBeVisible();
  await expect(replay).not.toBeVisible();

  await prediction.selectOption("P2");
  await lab.locator("#rr-source-conflict-reveal").click();
  await replay.click();
  await expect(forward.locator("[data-conflict-reply]")).toHaveText("Yanıt: 24 litre. Dayanak: P2.1.", { timeout: 60_000 });
  await expect(reverse.locator("[data-conflict-reply]")).toHaveText("Yanıt: 24 litre. Dayanak: P1.1.", { timeout: 60_000 });
  await expect(lab.locator("[data-conflict-comparison]")).toHaveAttribute("data-conflict-comparison-kind", "changed-reference");
  await expect(forward.locator("[data-conflict-verdict]")).toHaveAttribute("data-conflict-verdict", "grounded");
  await expect(reverse.locator("[data-conflict-verdict]")).toHaveAttribute("data-conflict-verdict", "wrong-source");
  await expect(forward.locator("[data-conflict-amount]")).toHaveAttribute("data-conflict-amount", "pass");
  await expect(reverse.locator("[data-conflict-amount]")).toHaveAttribute("data-conflict-amount", "block");
  void errors;
});
