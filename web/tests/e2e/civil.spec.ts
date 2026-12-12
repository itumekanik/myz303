import { expect, open, overflows, test } from "./fixtures.ts";

const question = "Beton kürünün amacı nedir?";

test("a saved heading survives navigation, reload and opening the bookmark in a new tab", async ({ page, errors }) => {
  test.setTimeout(90000);
  await open(page, "transformer.html#teori");
  const family = page.locator("#gt-family");
  await expect(family).toBeVisible({ timeout: 30000 });
  await family.evaluate((node) => node.scrollIntoView({ block: "start" }));
  await page.locator("#chapter-btn").click();
  await page.locator("#bookmark-save").click();
  await expect(page.locator("#bookmark-link")).toHaveAttribute("href", "transformer.html#teori/gt-family");
  const [tab] = await Promise.all([page.waitForEvent("popup"), page.locator("#bookmark-link").click()]);
  await expect(tab).toHaveURL(/#teori\/gt-family$/);
  await tab.close();
  await page.reload();
  await page.locator("#chapter-btn").click();
  await expect(page.locator("#bookmark-link")).toHaveAttribute("href", "transformer.html#teori/gt-family");
  await page.locator(".chm-home").click();
  await expect(page.locator(".lp-resume")).toHaveAttribute("href", "transformer.html#teori/gt-family");
  void errors;
});

test("the course map leads to a focused question, unedited GPT outputs and the real curing passage", async ({ page, errors }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "index.html");
  await page.getByRole("link", { name: "İki modele soru sor" }).click();
  const field = page.locator("#tc-question");
  await expect(field).toBeFocused({ timeout: 35000 });
  await page.getByRole("button", { name: question, exact: true }).click();
  await expect(field).toHaveValue(question);
  const button = page.locator("#tc-run");
  await button.click();
  const answer = page.locator("#tc-results .tc-generated");
  await expect(answer).toHaveCount(2, { timeout: 50000 });
  await expect(answer.last()).toContainText("Çimentonun hidratasyonu sürer");
  await expect(answer.first()).not.toHaveText((await answer.last().textContent())!);
  await expect(page.locator(".civil-answer blockquote")).toContainText("nemli ve uygun sıcaklıkta");
  await expect(page.locator(".civil-answer")).toContainText("06-terimler-betonarme");
  await page.locator("#tc-format summary").click();
  await expect(page.locator("#tc-format section")).toHaveCount(2);
  expect(await overflows(page)).toBe(false);
  await field.fill("F₇ kaç kN?");
  await expect(page.locator("#tc-unknown")).toContainText("₇");
  await button.click();
  await expect(page.locator("#tc-results .civil-answer")).toHaveCount(0, { timeout: 50000 });
  await field.fill("F₈ kaç kN?");
  await expect(page.locator("#tc-unknown")).toContainText("aynı token");
  await page.locator("#tc-route-task summary").click();
  await page.locator("#tc-route-task").getByRole("link", { name: "Çekimser kaldı" }).click();
  await expect(page.locator("#rr-claim-query")).toHaveValue("F₇ kaç kN?");
  await expect(page.locator("#rr-claim-claim")).toHaveValue("");
  void errors;
});

test("civil source, raw TF-IDF and corpus language remain distinct", async ({ page, errors }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page, "retrieval.html#deneme/rr-civil");
  const panel = page.locator("#rr-civil");
  await panel.locator("button[type=submit]").dblclick(); // a double click is one press, not a start and a stop
  await expect(panel.locator("blockquote")).toContainText("hidratasyonu", { timeout: 35000 });
  await panel.locator("input").fill("Projemde kaç kg çimento gerekir?");
  await panel.locator("button[type=submit]").click();
  await expect(panel.locator(".civil-answer")).toContainText("yeterli dayanak", { timeout: 15000 });
  await expect(panel.locator("blockquote")).toHaveCount(0);
  await page.locator("#rr-claim-query").fill(question);
  const lookup = page.getByRole("button", { name: "Derlemde ara" });
  await lookup.click();
  const first = page.locator("#rr-claim-results summary").first();
  await expect(first).toContainText("terimler-betonarme", { timeout: 35000 });
  await page.locator("#rr-contributions summary").click();
  await expect(page.locator("#rr-contributions")).toContainText("kürünün · df = 0");
  await page.locator("#rr-enhanced").uncheck();
  await lookup.click();
  await expect(first).toBeVisible({ timeout: 20000 });
  await expect(first).not.toContainText("terimler-betonarme");
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(page.locator("#rr-claim-language")).toHaveValue("tr");
  await expect(panel.locator("input")).toHaveValue("Projemde kaç kg çimento gerekir?");
  expect(await overflows(page)).toBe(false);
  void errors;
});
