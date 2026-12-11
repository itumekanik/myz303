import { expect, open, overflows, test } from "./fixtures";

/**
 * Chapter 8, the Transformer. The page runs the GPT and the ViT Transformer_Corpus.py and ViT_MNIST.py trained,
 * and trains the copying toy with engines/transformer; tests/unit/transformer.test.ts checks that engine against
 * PyTorch step for step, so the texts below are also what Python writes (the same beginning, settings and seed).
 */
test.describe("chapter 8: the Transformer", () => {
  test("theory: ten sections, and the demos compute on the page", async ({ page, errors }) => {
    test.setTimeout(180_000);
    await open(page, "transformer.html");
    await expect(page.locator("#tab-theory")).toHaveAttribute("aria-selected", "true");
    for (const id of [
      "gt-intro",
      "gt-block",
      "gt-next",
      "gt-measure",
      "gt-tokens",
      "gt-write",
      "gt-facts",
      "gt-layers",
      "gt-family",
      "gt-pretrain",
      "gt-vit",
      "gt-recap",
    ])
      await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator("#panel-theory .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    // 1: the models with one part missing, and what the one without residual connections writes
    await expect(page.locator("#gt-block")).toContainText("3,08 bit", { timeout: 60_000 });
    // 3: counting against the GPT
    await expect(page.locator("#gt-measure")).toContainText("1,87 bit");
    // 4: a typed text's tokens
    await expect(page.locator("#gt-tokens .rq-readout")).toContainText("27 token");
    // 5: greedy decoding loops
    await expect(page.locator("#gt-write .at-step")).toContainText(
      "eğilme kapasitesine ulaşır. Basit kirişlerde eğilme kapasitesine ulaşır",
    );
    // 6: twenty samples, twenty numbers, none of them 30
    await page.locator("#gt-facts").getByRole("button", { name: "20 kez yazdır" }).click();
    await expect(page.locator("#gt-facts .rq-readout")).toContainText("20 tanesi farklı; doğru değer (30) 0 kez", { timeout: 60_000 });
    // 8: the three families
    await page.locator("#gt-family").getByRole("button", { name: "İkisi birden" }).click();
    await expect(page.locator("#gt-family .rq-readout")).toContainText("çapraz dikkatle");
    // 9: pretraining wins with few labels
    await expect(page.locator("#gt-pretrain")).toContainText("%14,6");
    // 10: the ViT on a test digit, loaded when asked
    await page.locator("#gt-vit").getByRole("button", { name: "Rakamları yükle (2,2 MB)" }).click();
    await expect(page.locator("#gt-vit .rq-readout")).toContainText("ViT'nin cevabı 7", { timeout: 60_000 });
    // recap: the parameters of the chapter's model
    await expect(page.locator("#gt-recap .rq-readout")).toContainText("1.071.232 parametre");
    await expect(page.locator(".gl-term[data-term=transformer]").first()).toBeVisible();
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("generate: Python's text from the same seed, a step's candidates, a greedy loop, copies and a score", async ({ page, errors }) => {
    test.setTimeout(180_000);
    await open(page, "transformer.html#uretim");
    const text = page.locator("#tg-root .tf-text strong");
    await expect(page.locator("#tg-score")).toBeVisible({ timeout: 60_000 });
    // the score of the test sentence, counted and learned
    await expect(page.locator("#tg-root")).toContainText("karakter başına 1,07 bit");
    await expect(page.locator("#tg-root")).toContainText("karakter başına 1,24 bit");
    await page.locator("#tg-go").click();
    await expect(page.locator("#tg-root")).toContainText("40 token yazıldı", { timeout: 60_000 });
    await expect(text).toHaveText(/^ sehim, sehim sınırı sınırı, kesit rijitliğinden doğan sehimleriyle sehim/);
    // a step's candidates: the token that was written is marked
    await page.locator('#tg-root [data-focus="tg-tok-8"]').click();
    await expect(page.locator("#tg-root .at-step")).toContainText("Adım 4:");
    await expect(page.locator("#tg-root .tf-cands li.chosen").first()).toBeVisible();
    await expect(page.locator("#tg-root .tf-cands").first()).toContainText("✓ yazılan");
    // the copy search builds its index once
    await page.locator("#tg-copies").click();
    await expect(page.locator("#tg-root")).toContainText("eğitim metninde aynen geçenlerin payı", { timeout: 60_000 });
    // temperature 0: always the most likely token, a loop
    await page.locator("#tg-temp").focus();
    await page.keyboard.press("Home");
    await expect(page.locator("#tg-root")).toContainText("Henüz token yazılmadı.");
    await page.locator("#tg-go").click();
    await expect(text).toHaveText(/^ eğilme kapasitesine ulaşır\. Basit kirişlerde eğilme kapasitesine ulaşır/, { timeout: 60_000 });
    // another beginning
    await page.getByRole("button", { name: "Kanalda akım", exact: true }).click();
    await page.locator("#tg-go").click();
    await expect(text).toHaveText(/^, akımın akımın akımın akımın/, { timeout: 60_000 });
    void errors;
  });

  test("layers: sixteen heads, where a token looks, the logit lens and the heads' roles", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#katmanlar");
    await expect(page.locator("#tl-root .tf-head")).toHaveCount(16, { timeout: 60_000 });
    await page.locator('[data-focus="tl-head-1-2"]').click();
    await expect(page.locator("#tl-root .eb-h3").first()).toHaveText("Blok 2, başlık 3");
    await expect(page.locator('[data-focus="tl-head-1-2"]')).toBeFocused();
    await page.locator('[data-focus="tl-tok-5"]').click();
    await expect(page.locator('[data-focus="tl-tok-5"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#tl-root .tf-tok.shaded").first()).toBeVisible();
    await expect(page.locator("#tl-root")).toContainText("Doğru tahmin sayısı (18 konum): blok 1: 0, blok 2: 3, blok 3: 4, blok 4: 6");
    await expect(page.locator("#tl-root .tf-lens tbody tr")).toHaveCount(19);
    // the heads' table: a head of the first block looks at the token before
    const roles = page.locator("#tl-root .yo-table").last();
    await expect(roles.locator("tbody tr:not(.tf-even)")).toHaveCount(16);
    await expect(roles.locator("tbody tr.tf-even")).toContainText("Eşit dağıtsa");
    await expect(page.locator("#tl-root")).toContainText("Bu küçük modelde öyle bir başlık yok");
    await expect(page.locator("#tl-root")).toContainText("13,7 ve 13,7 nat");
    // another text
    await page.getByRole("button", { name: "Örnek 2" }).click();
    await expect(page.locator("#tl-text")).toHaveValue(/^Kanalda akım/);
    void errors;
  });

  test("training: two layers learn to copy on the page, and the GPT's training as Python recorded it", async ({ page, errors }) => {
    test.setTimeout(240_000);
    await open(page, "transformer.html#egitim");
    await expect(page.locator("#tw-go")).toBeVisible({ timeout: 60_000 });
    await page.locator("#tw-go").click();
    await expect(page.locator("#tw-go")).toHaveText("Eğit", { timeout: 200_000 });
    await expect(page.locator("#tw-status")).toContainText("%90'ı ilk kez");
    await expect(page.locator("#tw-root")).toContainText("Eğitilen başlıklar ne yapıyor?");
    await expect(page.locator("#tw-root figure.tf-head")).toHaveCount(4);
    // the replay: what the GPT wrote at step 200
    await page.getByRole("group", { name: "Eğitimin anı (adım)" }).getByRole("button", { name: "200", exact: true }).click();
    await expect(page.locator("#tw-root")).toContainText("Adım 200: doğrulama kaybı 5,56");
    await expect(page.locator("#tw-root .yo-table tbody tr")).toHaveCount(16);
    void errors;
  });

  test("vit: a test digit, one it gets wrong, a drawing, the position vectors", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#vit");
    await expect(page.locator("#tv-root")).toContainText("ViT'nin cevabı: 0 (%99,5); doğrusu 0.", { timeout: 60_000 });
    await page.locator('[data-focus="tv-pick-247"]').click();
    await expect(page.locator("#tv-root")).toContainText("ViT'nin cevabı: 6");
    await expect(page.locator("#tv-root")).toContainText("doğrusu 4.");
    // draw a 1
    const pad = page.locator("canvas.tf-pad");
    const box = (await pad.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.15);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.85, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator("#tv-root")).toContainText("ViT'nin cevabı: 1");
    await page.locator('[data-focus="tv-patch-0"]').click();
    await expect(page.locator('[data-focus="tv-patch-0"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#tv-root")).toContainText("%97,7");
    void errors;
  });

  test("inside: a text through a block, number by number", async ({ page, errors }) => {
    await open(page, "transformer.html#ic-yapi");
    await expect(page.locator("#ti-root .at-step")).toHaveCount(7, { timeout: 60_000 });
    await page.getByRole("group", { name: "Blok" }).getByRole("button", { name: "2", exact: true }).click();
    await expect(page.locator("#ti-root")).toContainText("Bloğa giren akış ve normalizasyon (blok 2).");
    await page.locator('[data-focus="ti-tok-3"]').click();
    await expect(page.locator("#ti-root")).toContainText("“·basın” konumunda");
    void errors;
  });

  test("math: eight sections whose widgets compute", async ({ page, errors }) => {
    await open(page, "transformer.html#matematik");
    await expect(page.locator("#gm-toc li")).toHaveCount(8);
    await expect(page.locator("#gm-main .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await expect(page.locator("#gm-main")).toContainText("tanh yaklaşımı bu aralıkta tam GELU'dan en çok");
    void errors;
  });

  test("a language switch keeps what was written and chosen", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#uretim");
    await expect(page.locator("#tg-one")).toBeVisible({ timeout: 60_000 });
    await page.locator("#tg-one").click();
    await page.locator("#tg-one").click();
    await expect(page.locator("#tg-root")).toContainText("2 token yazıldı");
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(page.locator("#tg-root")).toContainText("2 tokens written");
    await expect(page.locator("#tab-generate")).toContainText("Generate");
    void errors;
  });

  test("fits a phone: every tab", async ({ page, errors }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 360, height: 760 });
    for (const [hash, ready] of [
      ["#teori", "#gt-block .eb-bar-row"],
      ["#uretim", "#tg-score"],
      ["#katmanlar", "#tl-root .tf-head"],
      ["#egitim", "#tw-go"],
      ["#vit", "#tv-root .tf-pick"],
      ["#ic-yapi", "#ti-root .at-step"],
      ["#matematik", "#gm-main .katex"],
    ]) {
      await open(page, `transformer.html${hash}`);
      await expect(page.locator(ready).first()).toBeVisible({ timeout: 60_000 });
      expect(await overflows(page), hash).toBe(false);
    }
    void errors;
  });
});
