import { expect, open, overflows, test } from "./fixtures.ts";

test("the two inputs demonstrate all four AND and XOR targets", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await open(page, "index.html");
  const inputs = page.locator(".lp-input");
  const outputs = page.locator(".lp-rule b");
  await expect(outputs).toHaveText(["0", "1"]);
  await inputs.nth(1).click();
  await expect(outputs).toHaveText(["1", "0"]);
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(inputs.first()).toHaveAttribute("aria-pressed", "true");
  await expect(outputs).toHaveText(["1", "0"]);
  await inputs.first().press("Space");
  await expect(outputs).toHaveText(["0", "1"]);
  await inputs.nth(1).click();
  await expect(outputs).toHaveText(["0", "0"]);
  expect(await overflows(page)).toBe(false);
  void errors;
});

for (const chapter of ["perceptron", "mlp", "cnn", "yolo", "rnn", "embeddings", "attention", "transformer", "gpt", "bert", "retrieval"]) {
  test(`lesson motion: ${chapter} opens its demonstration from the introduction`, async ({ page, errors }) => {
    test.setTimeout(60000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 320, height: 760 });
    await open(page, `${chapter}.html`);
    const link = page.locator("#lesson-route .lesson-motion");
    const href = await link.getAttribute("href");
    const title = await link.innerText();
    await link.click();
    expect(new URL(page.url()).hash).toBe(href);
    const target = page.locator(`#${href!.split("/")[1]}`);
    await expect(target).toBeFocused({ timeout: 10000 });
    if (chapter === "cnn" || chapter === "retrieval") await expect(target.locator(".step-player")).toBeVisible();
    expect(await overflows(page)).toBe(false);
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(link).not.toHaveText(title);
    await expect(link).toHaveAttribute("href", href!);
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test(`${chapter} connects the opening question, experiment, explanation and practice`, async ({ page, errors }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page, `${chapter}.html`);
    const start = page.locator("#lesson-route .primary");
    const experiment = await start.getAttribute("href");
    await start.click();
    expect(new URL(page.url()).hash).toBe(experiment);
    const check = page.locator("#lesson-check");
    await expect(check).toBeVisible();
    const section = experiment?.split("/")[1];
    if (section) await expect(page.locator(`#${section} #lesson-check`)).toHaveCount(1);
    const answer = check.locator("details p");
    await expect(answer).toBeHidden();
    await check.locator("summary").click();
    await expect(answer).toBeVisible();
    const tr = await answer.innerText();
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(answer).toBeVisible();
    await expect(answer).not.toHaveText(tr);
    expect(await overflows(page)).toBe(false);
    const practice = check.getByRole("link");
    const href = await practice.getAttribute("href");
    expect(href).toMatch(/^#alistirma\//);
    await practice.click();
    await expect(check).toBeHidden();
    await expect(page.locator(`#panel-practice #${href!.split("/")[1]}`)).toBeFocused();
    void errors;
  });
}
