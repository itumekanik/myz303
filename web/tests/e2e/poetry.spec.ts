import { expect, open, overflows, test } from "./fixtures";

test.describe("dedicated Turkish Poetry GPT page (siir-gpt.html)", () => {
  test("linked from index.html and streams real poetry from both pre-trained models", async ({ page, errors }) => {
    await open(page, "index.html");
    const link = page.locator("a.lp-poetry-link");
    await expect(link).toHaveAttribute("href", "siir-gpt.html");
    await link.click();

    await expect(page).toHaveTitle("Türkçe Şiir GPT · Canlı Model");
    await expect(page.locator("#po-prompt")).toHaveValue("Güneş doğdu ");

    // Fixed seed + 60 characters for fast deterministic E2E verification
    await page.locator("#po-rand-seed").uncheck();
    await page.locator("#po-len").evaluate((el: HTMLInputElement) => {
      el.value = "60";
      el.dispatchEvent(new Event("input", { bubbles: true }));
    });

    // Run default 3.22M model (poetry-gpt-5000)
    await page.locator("#po-generate").click();
    await expect(page.locator("#po-status")).toContainText("60 yeni karakter üretildi", { timeout: 25_000 });
    const genText = await page.locator(".po-paper-gen").textContent();
    expect((genText ?? "").length).toBe(60);
    await expect(page.locator("#po-prob-grid .po-cand")).toHaveCount(6);
    await expect(page.locator("#po-prob-grid .po-cand.is-chosen")).toHaveCount(1);

    // Switch to compact 0.43M model (poetry-gpt-small) and run
    await page.locator('[data-model="poetry-gpt-small"]').click();
    await expect(page.locator('[data-model="poetry-gpt-small"]')).toHaveAttribute("aria-pressed", "true");
    await page.locator("#po-generate").click();
    await expect(page.locator("#po-status")).toContainText("60 yeni karakter üretildi", { timeout: 15_000 });
    expect(((await page.locator(".po-paper-gen").textContent()) ?? "").length).toBe(60);

    // Unknown char warning
    await page.locator("#po-prompt").fill("Gönül 😀");
    await page.locator("#po-generate").click();
    await expect(page.locator("#po-warn")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#po-warn")).toContainText("😀");
    await expect(page.locator("#po-status")).toContainText("60 yeni karakter üretildi", { timeout: 15_000 });

    void errors;
  });

  test("switches language TR/EN and fits a phone screen without overflow", async ({ page, errors }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    await open(page, "siir-gpt.html");
    expect(await overflows(page)).toBe(false);

    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(page).toHaveTitle("Turkish Poetry GPT · Live Model");
    await expect(page.locator("#po-generate")).toContainText("Generate");
    expect(await overflows(page)).toBe(false);

    await page.locator('#lang-switch [data-lang="tr"]').click();
    await expect(page).toHaveTitle("Türkçe Şiir GPT · Canlı Model");
    void errors;
  });
});
