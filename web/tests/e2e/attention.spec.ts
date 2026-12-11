import { expect, open, overflows, test } from "./fixtures";

/**
 * Chapter 7, the attention mechanism. The page runs the three models Attention_Corpus.py trained and trains its
 * own with engines/attention; tests/unit/attention.test.ts checks that engine against PyTorch step for step, so
 * the numbers below are also Python's (the main model's 19.8% top-5 on the test blanks, "zayıf" as its first guess
 * in "güçlü kolon [MASK] kiriş").
 */
test.describe("chapter 7: attention", () => {
  test("attention map: a test sentence, where a word looks, and the three models' guesses for a blank", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "attention.html#dikkat");
    const root = page.locator("#aa-root");
    // the first example: "buna güçlü kolon [MASK] kiriş denir"; the main model's first guess is the hidden word
    const main = root.locator(".at-model").first();
    await expect(main.locator(".at-guesses li").first()).toHaveClass(/right/, { timeout: 60_000 });
    await expect(main.locator(".at-guesses li").first()).toContainText("zayıf");
    await expect(root.locator(".at-model").nth(1)).toContainText('"zayıf": 5. sırada');
    // both heads' weights add up to 100% over the sentence
    const rows = root.locator(".at-sentence").filter({ has: page.locator(".at-word-w") });
    await expect(rows).toHaveCount(2);
    // the whole matrix: two heads, 6 × 6
    await expect(root.locator(".at-matrix")).toHaveCount(2);
    await expect(root.locator(".at-matrix").first().locator("tbody tr")).toHaveCount(6);
    // another word: "kolon" without hiding it
    await root.getByLabel("Seçilen kelimeyi gizle").uncheck();
    await root.locator(".at-sentence button", { hasText: /^kolon$/ }).click();
    await expect(root.getByText('0. başlık: "kolon" nereye bakıyor?')).toBeVisible();
    await expect(root.locator(".at-models")).toHaveCount(0);
    // the same weight for every word: 1/5 each
    await root.getByRole("button", { name: "Eşit ağırlık" }).click();
    await expect(root).toContainText("her öbür kelime 1/5 = %20,0 alır");
    // a sentence of one's own, with a blank
    await root.locator("input[type=text]").fill("kanaldaki suyun [MASK] manning formülüyle hesaplanır");
    await root.getByRole("button", { name: "Göster" }).click();
    await expect(root.locator(".at-sentence button.selected")).toContainText("[MASK]");
    await expect(root.locator(".at-models .at-model")).toHaveCount(3);
    // the heads' distances, from the data file
    await expect(root).toContainText("0. başlık kendisine (%25)");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("meanings: a word's vectors in its sentences, what each branch expects, and the honest table", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "attention.html#anlamlar");
    const root = page.locator("#as-root");
    await expect(root).toContainText('"basınç" 448 cümlede', { timeout: 60_000 });
    await expect(root.locator("canvas.eb-map")).toBeVisible();
    // what the model expects in the word's place, per branch (its frequency share left out)
    const lists = root.locator(".at-models .at-model");
    await expect(lists).toHaveCount(3);
    await expect(lists.nth(0)).toContainText("Betonarme");
    await expect(lists.nth(0)).toContainText("çekme");
    await expect(lists.nth(1)).toContainText("kuyu");
    // the table: Python's numbers (Attention_Corpus.py senses)
    const table = root.locator(".yo-table tbody tr");
    await expect(table).toHaveCount(7, { timeout: 90_000 });
    await expect(table.first()).toContainText("%39");
    await expect(table.first()).toContainText("%80");
    await expect(table.first()).toContainText("%82");
    await expect(table.first()).toContainText("%89");
    // another word
    await root.getByRole("button", { name: "şiddet", exact: true }).click();
    await expect(root).toContainText('"şiddet" 84 cümlede');
    await expect(root.locator(".at-models .at-model").first()).toContainText("İş sağlığı");
    void errors;
  });

  test("training: Python's three models, and a training on the page that keeps the page drawing", async ({ page, errors }) => {
    test.setTimeout(150_000);
    await open(page, "attention.html#egitim");
    const root = page.locator("#aw-root");
    await expect(root.locator(".yo-table")).toContainText("%19,8", { timeout: 60_000 });
    await expect(root.locator(".yo-table")).toContainText("%9,4");
    // one branch, two epochs
    await root.locator('.eb-chip[data-branch="hidrolik"]').click();
    await expect(root.locator('.eb-chip[aria-pressed="true"]')).toHaveCount(1);
    await root.getByRole("slider", { name: "Tur" }).fill("2");
    await page.evaluate(() => {
      const w = window as unknown as { gap: number };
      w.gap = 0;
      let last = performance.now();
      const f = (t: number) => {
        w.gap = Math.max(w.gap, t - last);
        last = t;
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    await page.locator("#aw-go").click();
    await expect(page.locator("#aw-go")).toHaveText("■ Durdur");
    await expect(root.locator(".eb-busy")).toContainText("Bitti", { timeout: 120_000 });
    const gap = await page.evaluate(() => (window as unknown as { gap: number }).gap);
    expect(gap).toBeLessThan(500);
    await expect(root.locator(".ei-big")).toContainText("Yalnızca sıklıkla");
    await expect(root.locator(".at-guesses li")).toHaveCount(5);
    // a second training stops at once; the first one's curves stay
    await root.getByRole("button", { name: "Konum yok" }).click();
    await page.evaluate(() => {
      const go = document.getElementById("aw-go") as HTMLButtonElement;
      go.click();
      (document.getElementById("aw-go") as HTMLButtonElement).click();
    });
    await expect(page.locator("#aw-go")).toHaveText("▶ Eğit", { timeout: 30_000 });
    await expect(root.locator(".eb-busy")).toContainText("Durduruldu");
    void errors;
  });

  test("a language switch keeps the chosen sentence and model", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "attention.html#dikkat");
    const root = page.locator("#aa-root");
    await expect(root.locator(".at-model").first()).toContainText("zayıf", { timeout: 60_000 });
    await root.locator("select").selectOption("3");
    await root.getByRole("button", { name: "Dikkat, konumsuz" }).click();
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(root.getByRole("button", { name: "Attention without positions" })).toHaveAttribute("aria-pressed", "true");
    await expect(root.locator(".at-sentence button.selected")).toContainText("[MASK]");
    await expect(root.locator("input[type=text]")).toHaveValue("problem kritik derinlik froude sayısı ve hidrolik sıçrama");
    void errors;
  });

  test("fits a phone: every tab", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page, "attention.html#teori");
    for (const tab of ["theory", "attend", "senses", "train", "inside", "math", "code", "practice"]) {
      await page.locator(`#tab-${tab}`).click();
      await page.waitForTimeout(tab === "senses" || tab === "attend" ? 4000 : 600);
      expect(await overflows(page), tab).toBe(false);
    }
    void errors;
  });
});
