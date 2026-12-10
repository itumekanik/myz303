import { readFileSync } from "node:fs";
import { expect, open, overflows, test } from "./fixtures";

/**
 * Chapter 6, tokenization and embeddings. The page learns its BPEs and trains its word vectors itself, with
 * engines/text; tests/unit/text.test.ts checks that engine against Embeddings_Corpus.py, so the numbers below
 * are also Python's (the BPE's 2,000 merges, the corpus's 1.78 tokens per word, kolonun as the nearest word to kolon).
 */
test.describe("chapter 6: embeddings", () => {
  test("theory: eight sections, and every demo computes on the page", async ({ page, errors }) => {
    test.setTimeout(180_000);
    await open(page, "embeddings.html");
    await expect(page.locator("#tab-theory")).toHaveAttribute("aria-selected", "true");
    for (const id of ["e-intro", "e-text", "e-words", "e-bpe", "e-cost", "e-tfidf", "e-count", "e-w2v", "e-space", "e-recap"])
      await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator("#panel-theory .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    // 1: code points, bytes and the two lower cases
    await expect(page.locator("#e-text .rq-readout")).toContainText("12 kod noktası, UTF-8'de 16 bayt");
    await expect(page.locator("#e-text .rq-caption")).toContainText("1.901.555 karakter, 2.101.617 bayt", { timeout: 30_000 });
    // 2: the same documents in two languages
    await expect(page.locator("#e-words .rq-readout")).toContainText("8.428 farklı kelime");
    await expect(page.locator("#e-words .rq-readout")).toContainText("3.923 farklı kelime");
    // 3: BPE on the toy corpus, merge by merge
    const bpe = page.locator("#e-bpe");
    for (let i = 0; i < 8; i++) await bpe.getByRole("button", { name: "Bir birleştirme" }).click();
    await expect(bpe.locator(".rq-readout")).toContainText("8 birleştirme yapıldı");
    await expect(bpe.locator(".eb-tok-text", { hasText: /^kolonl$/ }).first()).toBeVisible();
    // 4: what Turkish costs, measured again on the page
    await page.locator("#e-cost").getByRole("button", { name: /Ölç/ }).click();
    await expect(page.locator("#e-cost .rq-readout")).toContainText("0,96 katı token", { timeout: 60_000 });
    await expect(page.locator("#e-cost .rq-readout")).toContainText("2,12 katı");
    // 5: the branch classifier, trained on the page as in Python
    await page
      .locator("#e-tfidf")
      .getByRole("button", { name: /Sınıflandırıcıyı eğit/ })
      .click();
    await expect(page.locator("#e-tfidf .rq-readout")).toContainText("%79,4", { timeout: 60_000 });
    await expect(page.locator("#e-tfidf .rq-readout")).toContainText("18 tanesi Mekanik sanıldı");
    // 6: PPMI shows the branches as blocks
    await page.locator("#e-count").getByRole("button", { name: "PPMI" }).click();
    await expect(page.locator("#e-count .rq-caption")).toContainText("Bloklar dalları ayırıyor");
    // 7: word2vec trains on the page
    await page.locator("#e-w2v").getByRole("button", { name: /Eğit/ }).click();
    await expect(page.locator("#e-w2v .rq-readout")).toContainText("Tur 5 / 5", { timeout: 60_000 });
    // 8: two seeds and a rotation, with Python's numbers
    await expect(page.locator("#e-space .rq-readout")).toContainText("ortalamada -0,07; Procrustes'le hizalandıktan sonra 0,91", {
      timeout: 30_000,
    });
    await page.locator("#e-space").getByRole("button", { name: "Döndürerek" }).click();
    await expect(page.locator("#e-space .rq-caption")).toContainText("Procrustes'in bulduğu tek bir dönmeden");
    await expect(page.locator(".gl-term[data-term=bpe]").first()).toBeVisible();
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("math: eight sections; the widgets compute with the engine, the corpus and the trained model", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "embeddings.html#matematik");
    await expect(page.locator("#em-toc li")).toHaveCount(8);
    await expect(page.locator("#em-notation .m-widget")).toContainText("677.500 parametre");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await open(page, "embeddings.html#matematik/em-zipf");
    await expect(page.locator("#em-zipf .m-widget")).toContainText("0,767", { timeout: 30_000 });
    await open(page, "embeddings.html#matematik/em-bpe");
    await expect(page.locator("#em-bpe .m-widget")).toContainText("13 birleştirme uygulandı", { timeout: 30_000 });
    await open(page, "embeddings.html#matematik/em-ppmi");
    await expect(page.locator("#em-ppmi .m-widget")).toContainText("İki tekil değer öbürlerinin yaklaşık iki katı");
    await open(page, "embeddings.html#matematik/em-bridge");
    await expect(page.locator("#em-bridge .m-widget")).toContainText("Korelasyon 0,90", { timeout: 30_000 });
    await open(page, "embeddings.html#matematik/em-space");
    await expect(page.locator("#em-space .m-widget")).toContainText("Procrustes dönmeyi geri buluyor");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    void errors;
  });

  test("inside: a row of E, a pair's score with the context vectors, one step, and the merges of a word", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "embeddings.html#ic-yapi");
    const root = page.locator("#ei-root");
    await expect(root.locator("#ei-lookup")).toContainText("sözlüğün 48. kelimesi", { timeout: 30_000 });
    await expect(root.locator("#ei-lookup .ei-strip")).toHaveCount(6);
    await expect(root.locator("#ei-pair .ei-big")).toContainText("u·v = 0,901");
    await expect(root.locator("#ei-pair .ei-step")).toContainText("Adımdan sonra kayıp");
    await expect(root.locator("#ei-bpe")).toContainText("13 birleştirme", { timeout: 30_000 });
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("glossary: the chapter's terms lead to its Theory sections, in English too", async ({ page, errors }) => {
    await open(page, "embeddings.html");
    await page.locator("#glossary-btn").click();
    await expect(page.locator("#g-bpe")).toBeAttached();
    await page.evaluate(() => document.querySelector("#g-procrustes")?.scrollIntoView());
    await page.locator("#g-procrustes a.g-place").first().click();
    await expect(page).toHaveURL(/embeddings\.html#teori\/e-space$/);
    await expect(page.locator("#e-space")).toBeVisible();
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(page.locator("#e-space h2")).toContainText("Reading the embedding space");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    void errors;
  });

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
    // a query with no known word lists nothing, instead of the first paragraphs with a score of 0
    const query = root.getByRole("textbox", { name: "Soru" });
    await query.fill("paslanırsa");
    await query.press("Enter");
    await expect(root.locator(".eb-hits")).toHaveCount(0);
    await expect(root).toContainText("Eşleşen bir şey yok");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("training: word2vec learns on the page, a second seed is laid on the first by a rotation", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "embeddings.html#egitim");
    const root = page.locator("#ew-root");
    await expect(root.getByRole("button", { name: "▶ Eğit" })).toBeVisible({ timeout: 30_000 });
    // a branch chip keeps the keyboard focus although the card is rebuilt
    const chip = root.getByRole("button", { name: "Hidrolik", exact: true });
    await chip.focus();
    await page.keyboard.press("Enter");
    await expect(root.getByRole("button", { name: "Hidrolik", exact: true })).toBeFocused();
    await expect(root.getByRole("button", { name: "Hidrolik", exact: true })).toHaveAttribute("aria-pressed", "false");
    await page.keyboard.press("Enter");
    await expect(root.getByRole("button", { name: "Hidrolik", exact: true })).toHaveAttribute("aria-pressed", "true");
    const epochs = root.getByRole("slider", { name: "Tur (epoch)" });
    await epochs.fill("3");
    await root.getByRole("button", { name: "▶ Eğit" }).click();
    await expect(root.locator(".rq-status")).toContainText("tur 3 / 3 bitti", { timeout: 60_000 });
    await expect(root.locator(".eb-near li")).toHaveCount(8);
    // the second seed is trained with the first one's settings, whatever the sliders say now
    await root.getByRole("slider", { name: "Boyut" }).fill("20");
    await root.getByRole("button", { name: /İkinci tohumla eğit .*ilk eğitimin ayarlarıyla/ }).click();
    await expect(root.locator(".rq-readout")).toContainText("Procrustes'le hizalandıktan sonra", { timeout: 60_000 });
    await expect(root.locator(".rq-readout")).not.toContainText("NaN");
    await expect(root.getByRole("button", { name: "Üst üste, hizalayarak" })).toHaveAttribute("aria-pressed", "true");
    void errors;
  });

  test("practice: typical wrong numbers get their own feedback, and an experiment learns the page's BPE", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "embeddings.html#alistirma");
    await expect(page.locator("#px-toc li")).toHaveCount(9);
    await expect(page.locator(".px-count")).toContainText("0 / 33");
    const params = page.locator('[data-q="s-params"]');
    const input = params.locator("input");
    await input.fill("338750");
    await input.press("Enter");
    await expect(params.locator(".px-feedback")).toContainText("bağlam tablosu");
    await input.fill("677.500");
    await input.press("Enter");
    await expect(params).toHaveAttribute("data-state", "correct");
    const idf = page.locator('[data-q="f-idf"]').locator("input");
    await idf.fill("1,65");
    await idf.press("Enter");
    await expect(page.locator('[data-q="f-idf"] .px-feedback')).toContainText("10 tabanında");
    // an experiment: the page learns its Turkish BPE and finds where -ları is born
    const lari = page.locator('[data-q="x-lari"]');
    await lari.locator(".px-opt").nth(2).click();
    await lari.getByRole("button", { name: "Tahmini sına" }).click();
    await expect(lari.locator(".px-run")).toContainText("163. birleştirmede doğdu", { timeout: 60_000 });
    await expect(lari).toHaveAttribute("data-state", "correct");
    await expect(page.locator(".px-count")).toContainText("Doğru: 2");
    void errors;
  });

  test("fits a phone: every tab", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page, "embeddings.html#teori");
    await expect(page.locator("#e-intro")).toBeVisible();
    for (const tab of ["theory", "tokenizer", "space", "train", "inside", "math", "code", "practice"]) {
      await page.locator(`#tab-${tab}`).click();
      await page.waitForTimeout(600);
      expect(await overflows(page), tab).toBe(false);
    }
    void errors;
  });

  test("coding: fifteen steps cut from Embeddings_Corpus.py, and corpus.zip made on the page", async ({ page, errors }) => {
    test.setTimeout(90_000); // about 1,000 highlighted lines of code; all eight browser profiles at once take a while
    const missing: string[] = [];
    page.on("console", (m) => m.text().includes("note not found") && missing.push(m.text()));
    await open(page, "embeddings.html#kodlama");
    await expect(page.locator("#ec-toc li")).toHaveCount(15);
    await expect(page.locator("#ec-main .code-line").first()).toBeVisible();
    await expect(page.locator("#ec-main")).not.toContainText("Kod parçası bulunamadı");
    await expect(page.locator("#ec-main")).not.toContainText("bu derlemede yok");
    await expect(page.locator(".run-box")).toContainText("Embeddings_Corpus.py");
    // the corpus, rebuilt from data/text-corpus.js: 240 documents and a README (text.test.ts checks every byte)
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator(".ec-zip-button").click()]);
    expect(download.suggestedFilename()).toBe("corpus.zip");
    const zip = readFileSync(await download.path());
    expect(zip.subarray(0, 4).toString("latin1")).toBe("PK\x03\x04");
    expect(zip.length).toBeGreaterThan(2_000_000);
    expect(zip.includes(Buffer.from("corpus/betonarme/en/"))).toBe(true);
    await expect(page.locator(".ec-zip-status")).toContainText("240 belge ve README");
    await open(page, "embeddings.html#kodlama/ec-bpe");
    await expect(page.locator("#ec-bpe")).toContainText("def train_bpe(word_list, merges=MERGES):");
    await expect(page.locator("#ec-bpe")).toContainText("-lar merge 84");
    await open(page, "embeddings.html#kodlama/ec-exercises");
    await expect(page.locator("#ec-exercises")).toContainText("def gensim_models(");
    // every note found its line in every step
    for (const id of ["ec-plan", "ec-settings", "ec-corpus", "ec-zipf", "ec-bpe", "ec-hf", "ec-cost", "ec-tfidf"])
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    for (const id of ["ec-classify", "ec-ppmi", "ec-sgns", "ec-gensim", "ec-read", "ec-map"])
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    expect(missing).toEqual([]);
    expect(await overflows(page)).toBe(false);
    void errors;
  });
});
