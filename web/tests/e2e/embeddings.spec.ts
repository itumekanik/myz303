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
    for (let i = 0; i < 8; i++) await bpe.locator(".step-next").click();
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

  test("theory: a language switch keeps what the demos were given and learned, and a training goes on", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "embeddings.html");
    await page.locator("#e-text input").fill("Kolon");
    await expect(page.locator("#e-text .rq-readout")).toContainText("5 kod noktası");
    await page.locator("#e-words").getByRole("textbox", { name: "Bir kök" }).fill("kiriş");
    await expect(page.locator("#e-words")).toContainText('"kiriş" ile başlayan', { timeout: 30_000 });
    const bpe = page.locator("#e-bpe");
    for (let i = 0; i < 3; i++) await bpe.locator(".step-next").click();
    await expect(bpe.locator(".rq-readout")).toContainText("3 birleştirme yapıldı");
    await page
      .locator("#e-tfidf")
      .getByRole("button", { name: /Sınıflandırıcıyı eğit/ })
      .click();
    await expect(page.locator("#e-tfidf .rq-readout")).toContainText("%79,4", { timeout: 60_000 });
    await page.locator("#e-count").getByRole("button", { name: "PPMI" }).click();
    await page.locator("#e-space").getByRole("button", { name: "Döndürerek" }).click();
    const reader = page.locator("#e-words .plot-reader").first();
    await reader.locator("summary").click();
    await reader.locator("select").selectOption({ index: 1 });
    await reader.locator("input").fill("2");
    // the Theory tab is built again in English, from where every demo stood (before 1.8.1 they started over)
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(page.locator("#e-text input")).toHaveValue("Kolon");
    await expect(page.locator("#e-text .rq-readout")).toContainText("5 code points, 5 bytes in UTF-8");
    await expect(reader).toHaveJSProperty("open", true);
    await expect(reader.locator("select")).toHaveJSProperty("selectedIndex", 1);
    await expect(reader.locator("input")).toHaveValue("2");
    await expect(page.locator("#e-words").getByRole("textbox", { name: "A root" })).toHaveValue("kiriş");
    await expect(page.locator("#e-words")).toContainText('start with "kiriş"');
    await expect(bpe.locator(".rq-readout")).toContainText("3 merges done");
    await expect(page.locator("#e-tfidf .rq-readout")).toContainText("79.4%");
    await expect(page.locator("#e-tfidf").getByRole("button", { name: /Train the classifier/ })).toHaveCount(0);
    await expect(page.locator("#e-count").getByRole("button", { name: "PPMI" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#e-count .rq-caption")).toContainText("The blocks separate the branches");
    await expect(page.locator("#e-space").getByRole("button", { name: "Rotated" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#e-space .rq-caption")).toContainText("After the single rotation Procrustes finds");
    // word2vec started just before a switch trains on in the new demo: both clicks in one task, so the switch
    // comes while it trains on any machine
    await page.evaluate(() => {
      const go = [...document.querySelectorAll<HTMLButtonElement>("#e-w2v button")].find((b) => b.textContent?.startsWith("▶ Train"));
      if (!go) throw new Error("no Train button");
      go.click();
      document.querySelector<HTMLButtonElement>('#lang-switch [data-lang="tr"]')!.click();
    });
    await expect(page.locator("#e-w2v").getByRole("button", { name: /Eğit/ })).toBeDisabled();
    await expect(page.locator("#e-w2v .rq-readout")).toContainText("Tur 5 / 5", { timeout: 60_000 });
    await expect(page.locator("#e-w2v").getByRole("button", { name: "▶ Yeniden eğit" })).toBeEnabled();
    void errors;
  });

  test("lesson motion: BPE shows weighted counts and can seek to the next merge touching the selected word", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "embeddings.html#teori/e-bpe");
    const player = page.locator("#e-bpe-player");
    const change = page.locator("#e-bpe-change");
    await expect(change).toContainText("169 token");
    await player.locator(".step-next").click();
    await expect(change).toContainText("6 + 4 + 3 = 13");
    await expect(change).toContainText("169 − 13 = 156");
    await expect(page.locator("#e-bpe .eb-toy").first().locator("tr.rq-now")).toHaveCount(3);
    await player.locator(".step-prev").click();
    await expect(change).toContainText("169 token");
    await player.locator(".step-play").click();
    await expect(player).toHaveAttribute("data-playing", "true");
    await page.locator("#tab-tokenizer").click();
    await expect(player).toHaveAttribute("data-playing", "false");
    const corpus = page.locator("#et-merge-player");
    await expect(corpus).toBeVisible({ timeout: 60_000 });
    await corpus.locator(".step-reset").click();
    await page.getByRole("textbox", { name: "Bölünecek kelimeler" }).fill("kolon");
    await page.getByRole("button", { name: "Kelimelerimi değiştiren sonraki adım" }).click();
    await expect(page.locator("#et-merge-note")).toContainText("parça sayısını 1 azalttı");
    await corpus.locator(".step-play").click();
    await expect(corpus.locator(".step-count")).toHaveAttribute("aria-live", "off");
    await page.getByRole("button", { name: "-lar · 84" }).click();
    await expect(corpus).toHaveAttribute("data-playing", "false");
    await expect(corpus.locator(".step-count")).toHaveAttribute("aria-live", "polite");
    await expect(page.getByRole("slider", { name: "Birleştirme sayısı", exact: true })).toHaveValue("84");
    void errors;
  });

  test("lesson motion: word2vec replays stored epochs after training", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "embeddings.html#teori/e-w2v");
    const demo = page.locator("#e-w2v");
    await demo.getByRole("button", { name: /Eğit/ }).click();
    const player = demo.locator("#e-w2v-player");
    await expect(player).toBeVisible({ timeout: 60_000 });
    const out = demo.locator(".rq-readout");
    await expect(out).toContainText("Tur 5 / 5");
    const final = await out.innerText();
    await player.locator(".step-reset").click();
    await expect(out).toContainText("Tur 1 / 5");
    await player.locator(".step-next").press("End");
    await expect(out).toHaveText(final);
    void errors;
  });

  test("theory 2D Word2Vec bridge: one-hot weights become 2D coordinates, plus Skip-gram vs CBOW", async ({ page, errors }) => {
    await open(page, "embeddings.html#teori/e-w2v");
    const toy = page.locator("#e-w2v-toy");
    await expect(toy).toBeVisible();
    await expect(toy.locator(".eb-toy-metrics")).toContainText("0 / 100");
    await expect(toy.locator(".eb-toy-etable tbody tr")).toHaveCount(8);
    // Advance 100 steps via +50 twice and verify unseen-together synonyms converge while domains separate
    const step50 = toy.getByRole("button", { name: "+50 adım" });
    await step50.click();
    await step50.click();
    await expect(toy.locator(".eb-toy-metrics")).toContainText("100 / 100");
    await expect(toy.locator(".eb-toy-metrics")).toContainText("+1,00");
    // Switch to CBOW mode, step +50, and verify language switch preserves step & translates labels
    await toy.getByRole("button", { name: /CBOW/ }).click();
    await expect(toy.locator(".eb-toy-metrics")).toContainText("0 / 100");
    await toy.getByRole("button", { name: "+50 adım" }).click();
    await expect(toy.locator(".eb-toy-metrics")).toContainText("50 / 100");
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(toy.locator(".eb-toy-metrics")).toContainText("50 / 100");
    await expect(toy.locator(".eb-toy-etable")).toContainText("column");
    await expect(toy.locator(".eb-toy-etable")).toContainText("channel");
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
    await expect(page.locator("#em-ppmi .m-widget")).toContainText("İki tekil değer diğerlerinin yaklaşık iki katı");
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
    const context = root.locator('#ei-pair [aria-label="Bağlam"]');
    await context.fill("eğitim");
    await context.blur();
    const step = root.locator("#ei-pair .ei-step");
    await expect(step).toContainText("u_o için 2,8840");
    await expect(step).toContainText("Adımdan sonra kayıp 4,4250");
    await expect(step).toContainText("yalnızca 6 satır");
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
    await expect(rows.nth(0)).toContainText("token");
    await expect(rows.nth(2)).toContainText("kelime başına");
    await expect(rows.nth(3)).toContainText("kelime başına");
    await expect(rows.nth(2).locator(".eb-tok-text").first()).toHaveText("kolon");
    await root.getByRole("button", { name: "Kür ve ekleri" }).click();
    await expect(rows.nth(2).locator(".eb-tok-text")).toHaveText(["kü", "r_", "k", "ür", "ü_", "k", "ür", "ünün_"]);
    await expect(rows.nth(2).locator(".eb-tok-id")).toHaveText(["237", "35", "20", "185", "63", "20", "185", "1074"]);
    await expect(root.locator("#et-suffix-note")).toContainText("İkisinde de kimliği 185");
    await root.getByRole("button", { name: "Sayılar ve seyrek harfler" }).click();
    await expect(root.locator("#et-suffix-note")).toHaveCount(0);
    await expect(root.getByText("Normalleştirilip filtrelenen metin: m αβ 𐐨", { exact: true })).toBeVisible();
    await expect(rows.nth(2).locator('.unknown abbr[title="Bu sözlükte kimliği yok"]').first()).toBeVisible();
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
    const words = root.getByRole("combobox", { name: "Haritadaki etiketli kelimeler" });
    await words.focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowDown");
    const picked = await words.inputValue();
    expect(picked).not.toBe("");
    await expect(root.locator(".eb-near").first().locator("li").first()).toBeVisible();
    await root.getByRole("button", { name: "sayım (PPMI + SVD)" }).click();
    await expect(root.locator(".eb-hits").first().locator("li")).toHaveCount(5);
    await expect(root).toContainText("olmayanlar: paslanırsa");
    // a query with no known word lists nothing, instead of the first paragraphs with a score of 0
    const query = root.getByRole("textbox", { name: "Soru" });
    await query.fill("aashto");
    await query.press("Enter");
    await expect(root.locator(".eb-hits")).toHaveCount(1);
    await expect(root).toContainText("Bu sorgu için kullanılabilir gömme vektörü yok");
    await root.getByText("Kaynak ve tam paragraf", { exact: true }).first().click();
    await expect(root.getByText(/Derlem dosyası/).first()).toBeVisible();
    await query.fill("paslanırsa");
    await query.press("Enter");
    await expect(root.locator(".eb-hits")).toHaveCount(0);
    await expect(root).toContainText("Eşleşen bir şey yok");
    await expect(root.getByRole("link", { name: "RAG laboratuvarı" })).toHaveAttribute("href", "retrieval.html#deneme");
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
    await expect(root.locator(".rq-status")).toContainText("Karşılaştırma tamamlandı.");
    await expect(root.getByRole("button", { name: "Üst üste, hizalayarak" })).toHaveAttribute("aria-pressed", "true");
    void errors;
  });

  test("training: switching language mid-second seed and stopping never exposes an unfinished alignment", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "embeddings.html#egitim");
    const root = page.locator("#ew-root");
    await root.getByRole("slider", { name: "Tur (epoch)" }).fill("4");
    await root.locator("#ew-go").click();
    await expect(root.locator("#ew-again")).toBeVisible({ timeout: 60_000 });
    await root.locator("#ew-again").click();
    await expect(root.locator(".rq-status")).toContainText(/Tohum 1: tur [23] \/ 4/, { timeout: 60_000 });
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(root.getByRole("button", { name: "Together, aligned", exact: true })).toHaveCount(0);
    await root.locator("#ew-go").click();
    await expect(root.locator(".rq-status")).toContainText(/Comparison stopped\. Seed 0 · 4\/4 epochs \/ Seed 1 · \d\/4 epochs/);
    await expect(root.locator("#ew-again")).toBeVisible();
    await page.locator('#lang-switch [data-lang="tr"]').click();
    await expect(root.locator(".rq-status")).toContainText("Karşılaştırma durduruldu");
    void errors;
  });

  test("training: counting 15 branches with a window of 10 keeps the page drawing, and Stop works", async ({ page, errors }) => {
    test.setTimeout(150_000);
    await open(page, "embeddings.html#egitim");
    const root = page.locator("#ew-root");
    await expect(root.getByRole("button", { name: "▶ Eğit" })).toBeVisible({ timeout: 30_000 });
    await root.getByRole("button", { name: "Sayım (PPMI + SVD)" }).click();
    for (const name of [
      "Mekanik",
      "Yapı statiği",
      "Çelik yapılar",
      "Ahşap ve yığma yapılar",
      "Yapı malzemesi",
      "Yapı işletmesi",
      "Zemin mekaniği",
      "Deprem mühendisliği",
      "Su kaynakları",
      "Yol ve demiryolu",
      "İş sağlığı ve güvenliği",
      "Ölçme bilgisi",
    ])
      await root.getByRole("button", { name, exact: true }).click();
    await root.getByRole("slider", { name: "Pencere (her yanda)" }).fill("10");
    await expect(root).toContainText("251.632 kelime.");
    // the longest wait between two frames while it counts (before 1.8.1: 2 s for the co-occurrences, then 0.6 s
    // for each of the SVD's ten products)
    await page.evaluate(() => {
      const w = window as unknown as { gap: number; watching: boolean };
      w.gap = 0;
      w.watching = true;
      let last = performance.now();
      const frame = (t: number) => {
        w.gap = Math.max(w.gap, t - last);
        last = t;
        if (w.watching) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    await root.getByRole("button", { name: "▶ Eğit" }).click();
    await expect(root.locator(".rq-status")).toContainText("sayım bitti", { timeout: 120_000 });
    const gap = await page.evaluate(() => {
      const w = window as unknown as { gap: number; watching: boolean };
      w.watching = false;
      return w.gap;
    });
    expect(gap, "the longest time between two frames, ms").toBeLessThan(500);
    await expect(root.locator(".rq-status")).toContainText("1.949.428 dolu hücre");
    await expect(root.locator(".eb-near li").first()).toBeVisible();
    // Stop while it counts: both clicks in one task, so the second comes while it runs on any machine
    const label = await page.evaluate(() => {
      const go = () => document.querySelector<HTMLButtonElement>("#ew-go")!;
      go().click();
      const text = go().textContent;
      go().click();
      return text;
    });
    expect(label).toBe("■ Durdur");
    await expect(root.getByRole("button", { name: "▶ Eğit" })).toBeVisible();
    await expect(root.locator(".rq-status")).toContainText("Ayarları seçip Eğit'e basın.");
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
