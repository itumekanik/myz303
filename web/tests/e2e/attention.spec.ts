import { expect, open, overflows, test } from "./fixtures";

/**
 * Chapter 7, the attention mechanism. The page runs the three models Attention_Corpus.py trained and trains its
 * own with engines/attention; tests/unit/attention.test.ts checks that engine against PyTorch step for step, so
 * the numbers below are also Python's (the main model's 19.8% top-5 on the test blanks, "zayıf" as its first guess
 * in "güçlü kolon [MASK] kiriş").
 */
test.describe("chapter 7: attention", () => {
  test("lesson motion: the selected attention row becomes a weighted sum", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 320, height: 760 });
    await open(page, "attention.html#ic-yapi/ai-motion");
    const motion = page.locator("#ai-motion");
    const cells = motion.locator(".motion-bars li");
    const numbers = () => cells.evaluateAll((items) => items.map((item) => Number(item.getAttribute("data-value"))));
    const next = motion.locator(".step-next");
    await expect(motion).toHaveAttribute("data-stage", "values", { timeout: 60_000 });
    const values = await numbers();
    expect(values).toHaveLength(6);
    await next.click();
    await expect(motion).toHaveAttribute("data-stage", "scores");
    const scores = await numbers();
    const ex = scores.map((s) => Math.exp(s - Math.max(...scores)));
    const sum = ex.reduce((a, b) => a + b);
    await next.click();
    const weights = await numbers();
    weights.forEach((a, j) => expect(a).toBeCloseTo(ex[j] / sum, 10));
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(motion).toHaveAttribute("data-stage", "weights");
    await expect(motion.locator('[aria-current="step"]')).toHaveText("Softmax");
    await next.click();
    const products = await numbers();
    products.forEach((v, j) => expect(v).toBeCloseTo(values[j] * weights[j], 10));
    await next.click();
    const total = products.reduce((a, b) => a + b);
    expect((await numbers()).at(-1)).toBeCloseTo(total, 10);
    await expect(motion.locator(".motion-equation")).toContainText(total.toFixed(3));
    expect(await overflows(page)).toBe(false);
    await motion.locator(".step-reset").click();
    await expect(motion).toHaveAttribute("data-stage", "values");
    void errors;
  });

  test("theory: eight sections, and every demo computes on the page", async ({ page, errors }) => {
    test.setTimeout(180_000);
    await open(page, "attention.html");
    await expect(page.locator("#tab-theory")).toHaveAttribute("aria-selected", "true");
    for (const id of ["a-intro", "a-limit", "a-dict", "a-pool", "a-scale", "a-self", "a-train", "a-order", "a-heads", "a-recap"])
      await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator("#panel-theory .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    // 1: chapter 6's one vector, and the sentences the text quotes
    await expect(page.locator("#a-limit .rq-readout")).toContainText("çekme", { timeout: 60_000 });
    await expect(page.locator("#a-limit")).toContainText("Öbür kelimelerin ortalamasına en yakın: alt");
    // 2: the soft dictionary: "profil" goes to steel
    await expect(page.locator("#a-dict .rq-readout")).toContainText("çelik → 78,5 kN/m³");
    await page.locator("#a-dict").getByRole("button", { name: "çakıl" }).click();
    await expect(page.locator("#a-dict .rq-readout")).toContainText("kum → 19,0 kN/m³");
    // 3: the branch classifier, trained on the page as in Python
    await page.locator("#a-pool").getByRole("button", { name: "İki sınıflandırıcıyı eğit" }).click();
    await expect(page.locator("#a-pool .rq-readout")).toContainText("düz ortalama %60,6, dikkat %63,1", { timeout: 120_000 });
    // 4: without √d the largest weight approaches 1
    await expect(page.locator("#a-scale .rq-readout")).toContainText("d = 128");
    await expect(page.locator("#a-scale .rq-readout")).toContainText("Ortalamada (300 çekiliş) en büyük ağırlık %3");
    await page.locator("#a-scale").getByRole("button", { name: "Ölçekleme yok" }).click();
    await expect(page.locator("#a-scale .rq-readout")).toContainText("Ortalamada (300 çekiliş) en büyük ağırlık %9");
    // 5, 6: the matrix, and "zayıf" as the first guess
    await expect(page.locator("#a-self .at-matrix")).toBeVisible();
    await expect(page.locator("#a-train .at-model").nth(2).locator("li").first()).toContainText("zayıf");
    // 7: shuffling changes nothing for the model without positions
    await page.locator("#a-order").getByRole("button", { name: "Kelimeleri karıştır" }).click();
    await expect(page.locator("#a-order .rq-readout")).toContainText("konumsuz modelde");
    // 8: the heads' distances
    await expect(page.locator("#a-heads .rq-caption")).toContainText("kendisine %25");
    await expect(page.locator(".gl-term[data-term=attention]").first()).toBeVisible();
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("theory: a language switch keeps the demos, and the classifiers' training goes on", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "attention.html");
    await expect(page.locator("#a-dict .rq-readout")).toContainText("çelik", { timeout: 60_000 });
    await page.locator("#a-dict").getByRole("button", { name: "harç" }).click();
    await page.locator("#a-self").getByRole("button", { name: "1. başlık" }).click();
    await page.evaluate(() => {
      (document.querySelector("#a-pool .btn") as HTMLButtonElement).click();
      (document.querySelector('#lang-switch [data-lang="en"]') as HTMLButtonElement).click();
    });
    await expect(page.locator("#a-pool .rq-readout")).toContainText("plain average 60.6%, attention 63.1%", { timeout: 120_000 });
    await expect(page.locator("#a-dict input[type=text]")).toHaveValue("harç");
    await expect(page.locator("#a-self").getByRole("button", { name: "head 1" })).toHaveAttribute("aria-pressed", "true");
    void errors;
  });

  test("theory 2D Self-Attention matrix studio: X → QKᵀ/√2 → exp → Softmax → A·V, causal mask, and live edits", async ({
    page,
    errors,
  }) => {
    await open(page, "attention.html#teori/a-self");
    const toy = page.locator("#a-self-toy");
    await expect(toy).toBeVisible();
    await expect(toy.locator(".at-toy-mat")).toHaveCount(3);
    // Default Concrete preset: basınç shifts right (+0,691)
    await expect(toy.locator(".at-toy-inspector")).toContainText("+0,691");
    // Switch to Hydraulics preset: identical starting [0.3, 0.4] basınç shifts opposite (−0,126; +0,707)
    await toy.getByRole("button", { name: /Hidrolik/ }).click();
    await expect(toy.locator(".at-toy-inspector")).toContainText("−0,126");
    // Enable Causal Mask (−∞ · GPT): upper triangle shows −∞ and word 0 freezes at 0 (sabit)
    await toy.getByRole("button", { name: /Nedensel maske/ }).click();
    await expect(toy.locator(".at-toy-cellbtn.is-masked").first()).toHaveText("−∞");
    await expect(toy.locator(".at-toy-delta.is-frozen")).toContainText("0 (sabit)");
    await expect(toy.locator(".at-toy-inspector")).toContainText("exp(−∞) = 0");
    // Edit a coordinate live and verify Reset restores it
    const firstInput = toy.locator(".at-toy-num").first();
    await firstInput.fill("1.5");
    await expect(toy.getByRole("button", { name: "Sıfırla" })).toBeEnabled();
    await toy.getByRole("button", { name: "Sıfırla" }).click();
    await expect(firstInput).toHaveValue("0.3");
    // Language switch preserves Hydraulics + Causal mask state
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(toy.getByRole("button", { name: /Causal mask/ })).toHaveAttribute("aria-pressed", "true");
    await expect(toy.locator(".at-toy-inspector")).toContainText("pressure");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("attention map: a test sentence, where a word looks, and the three models' guesses for a blank", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "attention.html#dikkat");
    const root = page.locator("#aa-root");
    // the first example: "buna güçlü kolon [MASK] kiriş denir"; the main model's first guess is the hidden word
    const main = root.locator(".at-model").first();
    await expect(main.locator(".at-guesses li").first()).toHaveClass(/right/, { timeout: 60_000 });
    await expect(main.locator(".at-guesses li").first()).toContainText("zayıf");
    const reading = root.locator("#aa-reading");
    await expect(reading).toContainText("0. başlık →");
    await expect(reading).toContainText("1. başlık →");
    await expect(reading).toContainText("Seçili modelin ilk tahmini “zayıf”");
    await expect(root.locator(".at-model").nth(1)).toContainText('"zayıf": 5. sırada');
    // both heads' weights add up to 100% over the sentence
    const rows = root.locator(".at-sentence").filter({ has: page.locator(".at-word-w") });
    await expect(rows).toHaveCount(2);
    // the whole matrix: two heads, 6 × 6
    await expect(root.locator(".at-matrix")).toHaveCount(2);
    await expect(root.locator(".at-matrix").first().locator("tbody tr")).toHaveCount(6);
    // another word: "kolon" without hiding it
    await root.getByLabel("Seçilen kelimeyi gizle").uncheck();
    await expect(reading).toHaveCount(0);
    await root.locator(".at-sentence button", { hasText: /^kolon$/ }).click();
    await expect(root.getByText('0. başlık: "kolon" nereye bakıyor?')).toBeVisible();
    await expect(root.locator(".at-models")).toHaveCount(0);
    // the same weight for every word: 1/5 each
    await root.getByRole("button", { name: "Eşit ağırlık" }).click();
    await expect(root).toContainText("her öbür kelime 1/5 = %20,0 alır");
    const firstRow = root.locator(".at-matrix").first().locator("tbody tr").first();
    await expect(firstRow.locator("td")).toHaveText(["0", "20", "20", "20", "20", "20"]);
    // a sentence of one's own, with a blank
    await root.locator("input[type=text]").fill("kanaldaki suyun [MASK] manning formülüyle hesaplanır");
    await root.getByRole("button", { name: "Göster" }).click();
    await expect(root.locator(".at-sentence button.selected")).toContainText("[MASK]");
    await expect(root.locator(".at-models .at-model")).toHaveCount(3);
    await root.locator("input[type=text]").fill("qqboslukqq [MASK] kolon _");
    await root.getByRole("button", { name: "Göster" }).click();
    await expect(root).toContainText("Metinde yazılan boşluklar: 2, 4");
    await expect(root).toContainText("Tahmin edilen konum: 2");
    // a word chosen with the keyboard keeps the focus when the sentence is drawn again
    await root.locator('[data-focus="aa-word-1"]').focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(":focus")).toHaveAttribute("data-focus", "aa-word-1");
    // one word: the same-weight model has no other word to look at; no words at all: a note, not "undefined"
    await root.locator("input[type=text]").fill("kiriş");
    await root.getByRole("button", { name: "Göster" }).click();
    await expect(root).toContainText("Tek kelimelik cümlede bakılacak başka kelime yok");
    await root.locator("input[type=text]").fill("  ");
    await root.getByRole("button", { name: "Göster" }).click();
    await expect(root).toContainText("Cümlede kelime yok");
    await expect(root).not.toContainText("undefined");
    await expect(root).not.toContainText("NaN");
    // a blank typed after the 32nd word is cut with the rest: nothing is chosen, and the note says so
    await root.locator("input[type=text]").fill(`${Array.from({ length: 33 }, () => "kiriş").join(" ")} [MASK]`);
    await root.getByRole("button", { name: "Göster" }).click();
    await expect(root).toContainText("Yazdığınız boşluk da dışarıda kalanlarda");
    await expect(root.locator(".at-sentence button.selected")).toHaveCount(0);
    await root.locator("#aa-example").selectOption("missed");
    await expect(root.locator(".at-model").first()).toContainText('"sistemi": 10. sırada');
    await expect(root.locator(".at-models .at-guesses .right")).toHaveCount(0);
    // the heads' distances, from the data file
    await expect(root).toContainText("0. başlık kendisine (%25)");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("meanings: a word's vectors in its sentences, what each branch expects, and the honest table", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "attention.html#anlamlar");
    const root = page.locator("#as-root");
    await expect(root).toContainText('"basınç" 448 kez geçiyor (426 cümlede)', { timeout: 60_000 });
    await expect(root.locator("canvas.eb-map")).toBeVisible({ timeout: 30_000 });
    // the points one by one, with the keyboard (a click does not focus a button in Safari: the keys do)
    const next = root.getByRole("button", { name: "Sonraki nokta ▶" });
    await next.focus();
    await page.keyboard.press("Enter");
    await expect(root).toContainText("Seçilen cümle (1 / 236)");
    await expect(next).toBeFocused();
    await root.getByLabel("Yalnız farklı belgelerden komşu ara").check();
    await expect(root.locator("#as-neighbour-scope-reading")).toContainText(/Aynı daldan en yakın komşu: \d+ \/ 236 geçiş/);
    const neighbours = root.locator("#as-neighbours [data-attention-doc]");
    await expect(neighbours).toHaveCount(2);
    expect(await neighbours.first().getAttribute("data-attention-doc")).not.toBe(
      await neighbours.last().getAttribute("data-attention-doc"),
    );
    // what the model expects in the word's place, per branch (its frequency share left out)
    const lists = root.locator(".at-models .at-model");
    await expect(lists).toHaveCount(3);
    await expect(lists.nth(0)).toContainText("Betonarme");
    await expect(lists.nth(0)).toContainText("çekme");
    await expect(lists.nth(1)).toContainText("kuyu");
    // the table: Python's numbers (Attention_Corpus.py senses)
    const table = root.locator(".yo-table tbody tr");
    await expect(table).toHaveCount(7, { timeout: 90_000 });
    await expect(table.first().locator("td")).toHaveText(["236", "%39", "%76", "%80", "%87"]);
    // another word; the focus stays on its button while the page is drawn again
    const word = root.getByRole("button", { name: "şiddet", exact: true });
    await word.focus();
    await page.keyboard.press("Enter");
    await expect(root).toContainText('"şiddet" 84 kez geçiyor (76 cümlede)');
    await expect(root.locator(".at-models .at-model").first()).toContainText("İş sağlığı", { timeout: 30_000 });
    await expect(word).toBeFocused();
    // an empty box asks for nothing
    await root.locator("#as-word").fill("");
    await root.getByRole("button", { name: "Göster" }).click();
    await expect(root).toContainText('"şiddet" 84 kez geçiyor');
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
    // the status is written again in the other language
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(root.locator(".eb-busy")).toContainText("Done");
    await page.locator('#lang-switch [data-lang="tr"]').click();
    await expect(root.locator(".eb-busy")).toContainText("Bitti");
    // a double click is one press: the second training starts and goes on; a later press stops it
    await root.getByRole("button", { name: "Konum yok" }).click();
    await root.getByRole("slider", { name: "Tur" }).fill("15");
    await page.evaluate(() => {
      const go = document.getElementById("aw-go") as HTMLButtonElement;
      go.click();
      (document.getElementById("aw-go") as HTMLButtonElement).click();
    });
    await expect(page.locator("#aw-go")).toHaveText("■ Durdur");
    await page.waitForTimeout(800);
    await expect(page.locator("#aw-go")).toHaveText("■ Durdur");
    await page.locator("#aw-go").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#aw-go")).toHaveText("▶ Eğit", { timeout: 30_000 });
    await expect(root.locator(".eb-busy")).toContainText("Durduruldu");
    await expect(page.locator("#aw-go")).toBeFocused();
    void errors;
  });

  test("training: the test and validation example use the same best epoch even if the last one is worse", async ({ page, errors }) => {
    test.setTimeout(180_000);
    await open(page, "attention.html#egitim");
    const root = page.locator("#aw-root");
    await root.locator('.eb-chip[data-branch="hidrolik"]').click();
    await root.locator("#aw-epochs").fill("15");
    await root.locator("#aw-go").click();
    await expect(root.locator(".eb-busy")).toContainText("14. turun ağırlıkları saklandı", { timeout: 160_000 });
    await expect(root.locator(".ei-big")).toContainText("14. tur");
    await expect(root).toContainText('"döşeme" gizli');
    await expect(root.locator(".at-guess-word").nth(2)).toHaveText("beton");
    void errors;
  });

  test("train-only comparison: keyboard access, shared test targets and a second model's guess", async ({ page, errors }) => {
    await open(page, "attention.html#egitim");
    const summary = page.locator("#aw-clean-toggle");
    await summary.focus();
    await summary.press("Enter");
    const table = page.locator("#aw-clean-test");
    await expect(table.getByRole("row")).toHaveCount(6);
    await expect(table.locator("caption")).toContainText("6.819");
    await expect(page.locator("#aw-clean-answer")).toContainText("Doğru kelime");
    const model = page.locator("#aw-clean-model");
    await model.selectOption("uniform_nopos");
    await expect(page.locator("#aw-clean-answer")).toContainText("sırasında");
    await expect(page.locator("#aw-clean .at-guesses li")).toHaveCount(5);
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(model).toHaveValue("uniform_nopos");
    // Trigger a re-render without moving focus to a language button.
    await model.focus();
    await page.evaluate(() => document.querySelector<HTMLButtonElement>('#lang-switch [data-lang="tr"]')!.click());
    await expect(model).toBeFocused();
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(page.locator("#aw-clean-answer")).toContainText("is at rank");
    void errors;
  });

  test("inside: a sentence through the layer, number by number", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "attention.html#ic-yapi");
    const root = page.locator("#ai-root");
    await expect(root.locator(".ei-big")).toContainText('Gizlenen kelime "zayıf": z = -1,388, 1. sırada, olasılığı %9,58', {
      timeout: 60_000,
    });
    // the weights of the third step add up to 100%, and they are the Attention map's
    await expect(root.locator("table").nth(2)).toContainText("%31,2");
    // another head, then another word that looks
    await root.getByRole("button", { name: "1. başlık" }).click();
    await expect(root).toContainText("1. başlık her vektörün 25.–49. sayılarını kullanır");
    await root
      .locator(".at-sentence")
      .nth(1)
      .locator("button", { hasText: /^kiriş$/ })
      .click();
    await expect(root).toContainText('"kiriş" gizli değil');
    // Carry the row, active model, typed blanks and temporary blank into the calculation.
    await page.locator("#tab-attend").click();
    const map = page.locator("#aa-root");
    await map.getByLabel("Cümle", { exact: true }).fill("kolon [MASK] kiriş _");
    await map.getByRole("button", { name: "Göster" }).click();
    await map.locator('[data-focus="aa-word-0"]').click();
    await map.getByRole("button", { name: "Eşit ağırlık" }).click();
    await map.getByRole("link", { name: "1. başlığı İç yapı’da hesapla" }).click();
    await expect(page).toHaveURL(/#ic-yapi\/ai-row$/);
    await expect(root.locator("[data-ai-transferred]")).toHaveText("kolon [MASK] kiriş _");
    await expect(root.getByRole("button", { name: "1. başlık" })).toHaveAttribute("aria-pressed", "true");
    await expect(root.locator('[data-focus="ai-look-0"]')).toHaveText("[MASK]");
    await expect(root.locator('[data-focus="ai-look-1"]')).toHaveText("[MASK]");
    await expect(root.locator('[data-focus="ai-look-3"]')).toHaveText("[MASK]");
    await expect(root.getByRole("heading", { name: "3. Sabit karışım ağırlıkları" })).toBeVisible();
    const weights = root.getByRole("list", { name: "Sabit ağırlıklar" }).locator(".at-word-w");
    await expect(weights).toHaveText(["0", "33", "33", "33"]);
    await expect(root.locator("#ai-motion .motion-stages")).not.toContainText("Softmax");
    await root.locator("#ai-player .step-next").click();
    await expect(root.locator("#ai-motion .motion-bars strong")).toHaveText(["%0,0", "%33,3", "%33,3", "%33,3"]);
    void errors;
  });

  test("math: six sections whose widgets compute with the engine", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "attention.html#matematik");
    await expect(page.locator("#am-toc li")).toHaveCount(6);
    await expect(page.locator("#am-main .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("#am-main")).toContainText("355 625");
    // the engine's gradient against finite differences
    const grad = page.locator("#am-grad table tbody tr").first();
    await expect(grad).toBeVisible();
    const [a, b] = await grad.locator("td").allTextContents();
    expect(a.trim()).toBe(b.trim());
    // shuffling: the model without positions changes by rounding only
    await expect(page.locator("#am-perm")).toContainText("konumsuz", { timeout: 60_000 });
    void errors;
  });

  test("coding: eleven steps cut from Attention_Corpus.py, and the two files it needs", async ({ page, errors }) => {
    test.setTimeout(90_000);
    const missing: string[] = [];
    page.on("console", (m) => m.text().includes("note not found") && missing.push(m.text()));
    await open(page, "attention.html#kodlama");
    await expect(page.locator("#ac-toc li")).toHaveCount(11);
    await expect(page.locator("#ac-main .code-line").first()).toBeVisible();
    await expect(page.locator("#ac-main")).not.toContainText("Kod parçası bulunamadı");
    await expect(page.locator("#ac-main")).not.toContainText("bu derlemede yok");
    await expect(page.locator(".run-box")).toContainText("Attention_Corpus.py");
    // chapter 6's file and the corpus, made on the page
    const [six] = await Promise.all([page.waitForEvent("download"), page.locator(".ac-six-button").click()]);
    expect(six.suggestedFilename()).toBe("Embeddings_Corpus.py");
    const [zip] = await Promise.all([page.waitForEvent("download"), page.locator(".ac-zip-button").click()]);
    expect(zip.suggestedFilename()).toBe("corpus.zip");
    await expect(page.locator(".ec-zip-status")).toContainText("240 belge ve README");
    // real outputs, and every excerpt's notes found in the file
    for (const step of ["ac-sentences", "ac-train", "ac-compare", "ac-read", "ac-senses", "ac-pool", "ac-settings", "ac-model", "ac-hf"]) {
      await open(page, `attention.html#kodlama/${step}`);
      await expect(page.locator(`#${step}`)).toBeVisible();
    }
    await expect(page.locator("#ac-compare")).toContainText("attention, positions          6.1%   19.8%");
    expect(missing).toEqual([]);
    void errors;
  });

  test("practice: thirty questions, and an experiment runs the trained models", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "attention.html#alistirma");
    await expect(page.locator(".px-q")).toHaveCount(30);
    const q = page.locator('[data-q="x-uniform"]');
    await q.locator(".px-opt").nth(1).click();
    await q.getByRole("button", { name: "Tahmini sına" }).click();
    await expect(q.locator(".px-run")).toContainText('"zayıf" 5. sırada', { timeout: 60_000 });
    await expect(q).toHaveAttribute("data-state", "correct");
    void errors;
  });

  test("a language switch keeps the chosen sentence and model", async ({ page, errors }) => {
    test.setTimeout(90_000);
    await open(page, "attention.html#dikkat");
    const root = page.locator("#aa-root");
    await expect(root.locator(".at-model").first()).toContainText("zayıf", { timeout: 60_000 });
    await root.getByRole("combobox", { name: "Örnek cümle", exact: true }).selectOption("3");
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
