import { expect, open, overflows, test } from "./fixtures";

/**
 * Chapter 6, tokenization and embeddings. The page learns its BPEs and trains its word vectors itself, with
 * engines/text; tests/unit/text.test.ts checks that engine against Embeddings_Corpus.py, so the numbers below
 * are also Python's (the BPE's 2,000 merges, the corpus's 1.78 tokens per word, kolonun as the nearest word to kolon).
 */
test.describe("chapter 6: embeddings", () => {
  test("tokenizer: BPE learned on the page splits a sentence; merges, suffixes and the corpus's numbers", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "embeddings.html#tokenizer");
    const root = page.locator("#et-root");
    await expect(root.locator(".eb-row").first()).toBeVisible({ timeout: 30_000 });
    const rows = root.locator(".eb-row");
    await expect(rows.nth(0)).toContainText("12 token");
    await expect(rows.nth(2)).toContainText("kelime başına 1,83");
    await expect(rows.nth(3)).toContainText("kelime başına 3,83");
    await expect(rows.nth(2).locator(".eb-tok-text").first()).toHaveText("kolon");
    await expect(root.locator(".rq-readout").first()).toContainText("2.000 birleştirme");
    await expect(root.locator(".rq-readout").first()).toContainText("ortalama 1,78 token");
    await root.getByRole("button", { name: "-lar · 84" }).click();
    await expect(root.locator(".rq-readout").first()).toContainText("84 birleştirme");
    await expect(root.locator(".eb-merges li").last()).toContainText("lar_");
    await expect(root.locator(".eb-diff").first()).toBeVisible(); // toLowerCase turns IŞIK into işik
    await expect(root).toContainText("28.081 farklı kelime");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("embedding space: neighbours, a map, analogies and search with the trained models", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "embeddings.html#gomme-uzayi");
    const root = page.locator("#es-root");
    await expect(root.locator(".eb-near li").first()).toContainText("kolonun", { timeout: 30_000 });
    await expect(root.locator(".eb-analogy-q")).toContainText("beton : basınç = donatı : ?");
    await expect(root.locator(".eb-analogies summary").first()).toContainText("Üç modelde de birinci (7)");
    const answers = root.locator(".eb-near").nth(1);
    await expect(answers.locator("li").first()).toContainText("çekme");
    await root.getByRole("button", { name: "şerit", exact: true }).click();
    await expect(root.locator(".eb-near li").first()).toContainText("şeridin");
    await expect(root.locator(".eb-map")).toBeVisible();
    await root.getByRole("button", { name: "sayım (PPMI + SVD)" }).click();
    await expect(root.locator(".eb-hits").first().locator("li")).toHaveCount(5);
    await expect(root).toContainText("olmayanlar: paslanırsa");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("training: word2vec learns on the page, a second seed is laid on the first by a rotation", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "embeddings.html#egitim");
    const root = page.locator("#ew-root");
    await expect(root.getByRole("button", { name: "▶ Eğit" })).toBeVisible({ timeout: 30_000 });
    const epochs = root.getByRole("slider", { name: "Tur (epoch)" });
    await epochs.fill("3");
    await root.getByRole("button", { name: "▶ Eğit" }).click();
    await expect(root.locator(".rq-status")).toContainText("tur 3 / 3 bitti", { timeout: 60_000 });
    await expect(root.locator(".eb-near li")).toHaveCount(8);
    await root.getByRole("button", { name: /İkinci tohumla eğit/ }).click();
    await expect(root.locator(".rq-readout")).toContainText("Bir dönmeden sonra", { timeout: 60_000 });
    await expect(root.getByRole("button", { name: "Üst üste, döndürerek" })).toHaveAttribute("aria-pressed", "true");
    void errors;
  });
});
