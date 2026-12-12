import { statSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { expect, open, overflows, test } from "./fixtures";

/**
 * A stroke on the ViT's drawing pad from one point to another (fractions of its size). With the mouse; in the
 * iPhone project with touch pointer events, since there a mouse press after a tap sends no pointerdown (on a real
 * iPhone a finger does).
 */
async function stroke(page: Page, pad: Locator, from: [number, number], to: [number, number], touch: boolean): Promise<void> {
  const b = (await pad.boundingBox())!;
  if (!touch) {
    await page.mouse.move(b.x + b.width * from[0], b.y + b.height * from[1]);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * to[0], b.y + b.height * to[1], { steps: 12 });
    await page.mouse.up();
    return;
  }
  await pad.evaluate(
    (c, { from, to }) => {
      const r = c.getBoundingClientRect();
      const send = (type: string, f: number) =>
        c.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            isPrimary: true,
            pointerId: 7,
            pointerType: "touch",
            clientX: r.left + r.width * (from[0] + (to[0] - from[0]) * f),
            clientY: r.top + r.height * (from[1] + (to[1] - from[1]) * f),
          }),
        );
      send("pointerdown", 0);
      for (let k = 1; k <= 12; k++) send("pointermove", k / 12);
      send("pointerup", 1);
    },
    { from, to },
  );
}

/**
 * Chapter 8, the Transformer. The page runs the GPT and the ViT Transformer_Corpus.py and ViT_MNIST.py trained,
 * and trains the copying toy with engines/transformer; tests/unit/transformer.test.ts checks that engine against
 * PyTorch step for step, so the texts below are also what Python writes (the same beginning, settings and seed).
 */
test.describe("chapter 8: the Transformer", () => {
  test("lesson motion: the next target becomes the input as the causal mask advances", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 320, height: 760 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "transformer.html#teori/gt-next-motion");
    const motion = page.locator("#gt-next-motion");
    const play = motion.locator(".step-play");
    const current = motion.locator(".tf-tok.selected");
    await expect(current).toHaveText("[DOC]", { timeout: 60_000 });
    const target = (await motion.locator("#gt-next-target").innerText()).split(" · ")[0];
    await expect(motion.locator(".tf-mask tr.mark td:not(.tf-masked)")).toHaveCount(2);
    await play.click();
    await expect(play).toHaveText("Duraklat");
    await expect(current).toHaveText(target, { timeout: 12_000 });
    await play.click();
    await expect(play).toHaveText("Oynat");
    await expect(motion.locator(".tf-mask tr.mark td:not(.tf-masked)")).toHaveCount(3);
    await expect(motion.locator("#gt-next-reading")).toContainText("−ln(p)");
    await expect(motion.locator("#gt-next-guess")).toContainText("%");
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(current).toHaveText(target);
    await motion.locator(".step-next").press("End");
    await expect(motion.locator(".tf-mask tr.mark td.tf-masked")).toHaveCount(0);
    await expect(motion.locator("#gt-next-target")).toHaveText(/^\. · /);
    await expect(play).toHaveText("Replay");
    await motion.locator(".step-reset").click();
    await expect(current).toHaveText("[DOC]");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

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
    await expect(page.locator("#gt-intro")).toContainText("2.171 token, [DOC] ve [?] dahil");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    // 1: the models with one part missing, and what the one without residual connections writes
    await expect(page.locator("#gt-block")).toContainText("3,08 bit", { timeout: 60_000 });
    await expect(page.locator("#gt-next .rq-readout")).toContainText("Hedefleri bir adım kaydırınca", { timeout: 60_000 });
    // 3: counting against the GPT
    await expect(page.locator("#gt-measure")).toContainText("1,87 bit");
    await expect(page.locator("#gt-measure")).toContainText("129.381 hedefi");
    await page.locator("#gt-measure summary").filter({ hasText: "Önceki ölçüm düzeni" }).click();
    await expect(page.locator("#gt-measure details[open]").filter({ hasText: "Önceki ölçüm düzeni" })).toContainText("129.280");
    await expect(page.locator("#gt-fixed-targets")).toContainText("Aynı 250 test hedefinde");
    await expect(page.locator("#gt-fixed-targets")).toContainText("3,68");
    // 4: a typed text's tokens (the corpus is read first: slower in Firefox and Safari)
    await expect(page.locator("#gt-tokens .rq-readout")).toContainText("27 token", { timeout: 60_000 });
    // 5: greedy decoding loops
    await expect(page.locator("#gt-write .at-step")).toContainText(
      "eğilme kapasitesine ulaşır. Basit kirişlerde eğilme kapasitesine ulaşır",
    );
    // 6: twenty samples, no readable number matches the reference
    await page.locator("#gt-facts").getByRole("button", { name: "20 kez yazdır" }).click();
    await expect(page.locator("#gt-facts .rq-readout")).toContainText("Referans sayı 30 ile 0 eşleşme", { timeout: 60_000 });
    const family = page.locator("#gt-family");
    await family.getByRole("button", { name: "İkisi birden" }).click();
    await expect(family.getByRole("status")).toContainText("çapraz dikkatle 4 kaynak temsilini");
    await family.getByRole("button", { name: "Sonraki adım" }).click();
    await expect(family.getByRole("status")).toContainText("2 hedef konumunu");
    await expect(family.getByRole("list", { name: "Sıradaki hedef", exact: true })).toHaveText("column");
    await family.getByRole("button", { name: "BERT", exact: true }).click();
    await expect(family.getByRole("list", { name: "Görünen metin", exact: true })).toContainText("[MASK]");
    await family.getByRole("slider", { name: "Saklanacak parçanın konumu" }).press("ArrowRight");
    await expect(family.getByRole("status")).toContainText("taşır");
    await family.getByRole("button", { name: "GPT", exact: true }).click();
    await expect(family.getByRole("list", { name: "Görünen metin", exact: true })).toHaveText("[BAŞLA]");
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
    await page.locator("#tg-score-text").fill("  \n  ");
    await page.locator("#tg-score").click();
    await expect(page.locator("#tg-root")).toContainText("Puanlamak için bir metin girin.");
    await expect(page.locator("#tg-root")).not.toContainText("karakter başına 0,00 bit");
    // A long beginning is not a run of generated tokens.
    await page.locator("#tg-prompt").fill("Ahşap, ağaç gövdesinden elde edilen doğal bir yapı malzemesidir.");
    await page.locator("#tg-use").click();
    await expect(page.locator("#tg-root")).toContainText("Belge başlangıcı [DOC] da sayılır.");
    await page.locator("#tg-one").click();
    await expect(page.locator("#tg-copies")).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("#tg-root")).toContainText("en az 8 ardışık üretilen token");
    await page.getByRole("button", { name: "Betonarme kirişlerde", exact: true }).click();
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
    await page.locator("#tg-settings summary").click();
    await page.locator("#tg-temp").focus();
    await page.keyboard.press("Home");
    await expect(page.locator("#tg-root")).toContainText("Henüz token yazılmadı.");
    await page.locator("#tg-go").click();
    await expect(text).toHaveText(/^ eğilme kapasitesine ulaşır\. Basit kirişlerde eğilme kapasitesine ulaşır/, { timeout: 60_000 });
    await expect(page.locator("#tg-root .at-step")).toContainText("seçilme olasılığı %100,00 oldu");
    // another beginning
    await page.getByRole("button", { name: "Kanalda akım", exact: true }).click();
    await page.locator("#tg-go").click();
    await expect(text).toHaveText(/^, akımın akımın akımın akımın/, { timeout: 60_000 });
    void errors;
  });

  test("generate: a press for a new beginning is never taken for a double click", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#uretim");
    await expect(page.locator("#tg-go")).toBeVisible({ timeout: 60_000 });
    // in one task, as on a fast machine: a short writing ends, then within half a second another beginning is
    // chosen and the button pressed again (a double click on the same writing is still one press)
    await page.evaluate(async () => {
      const length = document.querySelector<HTMLInputElement>("#tg-length")!;
      length.value = "10";
      length.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector<HTMLButtonElement>("#tg-go")!.click();
      while (!/10 token yazıldı/.test(document.querySelector("#tg-root")!.textContent!)) await new Promise((r) => setTimeout(r, 5));
      [...document.querySelectorAll<HTMLButtonElement>("#tg-root button")].find((x) => x.textContent === "Kanalda akım")!.click();
      document.querySelector<HTMLButtonElement>("#tg-go")!.click();
    });
    await expect(page.locator("#tg-root .tf-text strong")).not.toHaveText("", { timeout: 30_000 });
    await expect(page.locator("#tg-root .tf-text .eb-muted")).toHaveText("Kanalda akım");
    void errors;
  });

  test("generate: a double click on Write all is one press, not a start and a stop", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#uretim");
    await expect(page.locator("#tg-go")).toBeVisible({ timeout: 60_000 });
    await page.evaluate(() => {
      const length = document.querySelector<HTMLInputElement>("#tg-length")!;
      length.value = "20";
      length.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.locator("#tg-go").dblclick();
    await expect(page.locator("#tg-root")).toContainText("20 token yazıldı", { timeout: 60_000 });
    void errors;
  });

  test("layers: sixteen heads, where a token looks, the logit lens and the heads' roles", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#katmanlar");
    await expect(page.locator("#tl-root .tf-head")).toHaveCount(16, { timeout: 60_000 });
    // with the keyboard (a click does not focus a button in Safari: the keys do)
    await page.locator('[data-focus="tl-head-1-2"]').focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#tl-root .eb-h3").first()).toHaveText("Blok 2, başlık 3");
    await expect(page.locator('[data-focus="tl-head-1-2"]')).toBeFocused();
    await page.locator('[data-focus="tl-tok-5"]').click();
    await expect(page.locator('[data-focus="tl-tok-5"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#tl-root .tf-tok.shaded").first()).toBeVisible();
    await expect(page.locator("#tl-weight-readout")).toContainText("Konum 6"); // the sixth token, counted from 1 as in the selects
    await page.getByRole("combobox", { name: "Bakan token (satır)" }).selectOption("0");
    await page.getByRole("combobox", { name: "Bakılan token (sütun)" }).selectOption("1");
    await expect(page.locator("#tl-cell-readout")).toContainText("gelecekte kaldığı için maskeli");
    await page.getByRole("combobox", { name: "Bakan token (satır)" }).selectOption("1");
    await expect(page.locator("#tl-cell-readout")).toContainText("dikkat ağırlığı");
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

  test("training objectives: the question stays in context and only the reply is scored in chat", async ({ page, errors }) => {
    await open(page, "transformer.html#egitim/tw-chat-training");
    const objective = page.locator("#tw-chat-training");
    const summary = objective.getByRole("status");
    await expect(summary).toContainText(/\d+ \/ \d+ hedef kayıpta/);
    const mask = (await summary.innerText()).match(/(\d+) \/ (\d+)/)!;
    expect(Number(mask[1])).toBeLessThan(Number(mask[2]));
    const tokens = objective.getByRole("list", { name: "Eğitim hedefleri" });
    await expect(tokens.getByText("[SON]", { exact: false })).toHaveCount(1);
    await objective.getByRole("button", { name: "Ön eğitim hedefi" }).click();
    await expect(summary).toContainText(`${mask[2]} / ${mask[2]} hedef kayıpta`);
    await objective.getByRole("link", { name: "Sohbet sekmesini aç" }).click();
    await expect(page.locator("#tab-chat")).toHaveAttribute("aria-selected", "true");
    void errors;
  });

  test("training: two layers learn to copy on the page, and the GPT's training as Python recorded it", async ({ page, errors }) => {
    test.setTimeout(600_000); // 1,500 steps: under a minute in Chrome, longer in Firefox and Safari beside other tests
    await open(page, "transformer.html#egitim");
    await expect(page.locator("#tw-go")).toBeVisible({ timeout: 60_000 });
    await page.locator("#tw-go").click();
    await expect(page.locator("#tw-go")).toHaveText("Eğit", { timeout: 500_000 });
    await expect(page.locator("#tw-status")).toContainText("%90'ı ilk kez");
    await expect(page.locator("#tw-root")).toContainText("Eğitilen başlıklar ne yapıyor?");
    await expect(page.locator("#tw-root figure.tf-head")).toHaveCount(4);
    // the replay: what the GPT wrote at step 200
    await page.getByRole("group", { name: "Eğitimin anı (adım)" }).getByRole("button", { name: "200", exact: true }).click();
    await expect(page.locator("#tw-root")).toContainText("Adım 200: doğrulama kaybı 5,56");
    const variants = page.locator("#tw-root .card").filter({ has: page.getByRole("heading", { name: "Bir parçası eksik modeller" }) });
    await expect(variants.locator("tbody tr")).toHaveCount(16);
    void errors;
  });

  test("vit: a test digit, one it gets wrong, a drawing, the position vectors", async ({ page, errors }, info) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#vit");
    await expect(page.locator("#tv-root")).toContainText("ViT'nin cevabı: 0 (%99,5); doğrusu 0.", { timeout: 60_000 });
    await page.locator('[data-focus="tv-pick-247"]').click();
    await expect(page.locator("#tv-root")).toContainText("ViT'nin cevabı: 6");
    await expect(page.locator("#tv-root")).toContainText("doğrusu 4.");
    // draw a 1
    await stroke(page, page.locator("canvas.tf-pad"), [0.5, 0.15], [0.5, 0.85], info.project.name === "iphone");
    await expect(page.locator("#tv-root")).toContainText("ViT'nin cevabı: 1");
    await expect(page.locator("#tv-result .tf-vit-maps canvas")).toHaveCount(5);
    await page.getByRole("combobox", { name: "İncelenecek yama" }).selectOption("24");
    await expect(page.locator("#tv-patch-weights")).toContainText("Satır 4, sütun 4");
    await page.getByRole("button", { name: "Yamayı boşalt ve karşılaştır" }).click();
    await expect(page.locator("#tv-patch-trial")).toContainText("Yama sıfırlanınca");
    await expect(page.locator("#tv-result")).toContainText("ViT'nin cevabı: 1");
    await page.locator("#tv-clear").click();
    await expect(page.locator("#tv-root")).toContainText("Yeni bir rakam çizin ya da test kümesinden seçin.");
    await expect(page.locator("#tv-result canvas")).toHaveCount(0);
    await expect(page.locator("#tv-result")).not.toContainText("ViT'nin cevabı");
    await page.locator('[data-focus="tv-pick-247"]').click();
    await expect(page.locator("#tv-result")).toContainText("doğrusu 4");
    await page.getByRole("button", { name: "İki yamanın yerini değiştir" }).click();
    await expect(page.locator("#tv-patch-exchange")).toContainText("konum vektörleri çıkarılınca");
    await expect(page.locator("#tv-patch-exchange")).not.toContainText("null"); // replaceChildren(null) wrote "null" (reviews/13)
    await expect(page.locator("#tv-patch-exchange canvas")).toBeVisible();
    await page.locator('[data-focus="tv-patch-0"]').click();
    await expect(page.locator('[data-focus="tv-patch-0"]')).toHaveAttribute("aria-pressed", "true");
    await page.locator('[data-focus="tv-patch-0"]').focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator('[data-focus="tv-patch-1"]')).toBeFocused();
    await expect(page.locator('[data-focus="tv-patch-1"]')).toHaveAccessibleName(/Satır 1, sütun 2/);
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-focus="tv-patch-1"]')).toHaveAttribute("aria-pressed", "true");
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

  test("code: thirteen steps with real outputs, the files and the page's model to download", async ({ page, errors }) => {
    test.setTimeout(120_000);
    const missing: string[] = [];
    page.on("console", (m) => m.text().includes("note not found") && missing.push(m.text()));
    await open(page, "transformer.html#kodlama");
    await expect(page.locator("#gc-toc li")).toHaveCount(13);
    await expect(page.locator("#gc-main .code-line").first()).toBeVisible();
    await expect(page.locator(".run-box").first()).toContainText("Transformer_Corpus.py");
    const [six] = await Promise.all([
      page.waitForEvent("download"),
      page.locator('#gc-plan .gc-file[data-file="Embeddings_Corpus.py"]').click(),
    ]);
    expect(six.suggestedFilename()).toBe("Embeddings_Corpus.py");
    // every step: its excerpts are found in the files
    for (const step of [
      "gc-settings",
      "gc-tokens",
      "gc-model",
      "gc-train",
      "gc-generate",
      "gc-ngram",
      "gc-read",
      "gc-toy",
      "gc-finetune",
      "gc-vit",
      "gc-hf",
      "gc-exercises",
    ]) {
      await open(page, `transformer.html#kodlama/${step}`);
      await expect(page.locator(`#${step}`)).toBeVisible();
      await expect(page.locator(`#${step}`)).not.toContainText("Kod parçası bulunamadı");
    }
    // a real output: Python writes the page's text from the same seed
    await open(page, "transformer.html#kodlama/gc-generate");
    await expect(page.locator("#gc-generate")).toContainText("Betonarme kirişlerde⟨ sehim, sehim sınırı sınırı");
    // the page's model, made in the browser for Python's page command
    await open(page, "transformer.html#kodlama/gc-train");
    const [npz] = await Promise.all([page.waitForEvent("download"), page.locator(".gc-npz-button").click()]);
    expect(npz.suggestedFilename()).toBe("gpt_page.npz");
    expect(statSync(await npz.path()).size).toBe(4_327_440);
    await expect(page.locator("#gc-train .gc-status")).toContainText("4,3 MB");
    expect(missing).toEqual([]);
    void errors;
  });

  test("practice: thirty-six questions, and an experiment runs the page's ViT", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "transformer.html#alistirma");
    await expect(page.locator(".px-q")).toHaveCount(36);
    await expect(page.locator("#px-main .katex-error")).toHaveCount(0);
    const q = page.locator('[data-q="x-vit"]');
    await q.locator(".px-opt").nth(2).click();
    await q.getByRole("button", { name: "Tahmini sına" }).click();
    await expect(q.locator(".px-run")).toContainText("ViT 6 diyor", { timeout: 60_000 });
    await expect(q).toHaveAttribute("data-state", "correct");
    void errors;
  });

  test("the page keeps what the reader is doing: typed text, a dragged slider, a drawing", async ({ page, errors }, info) => {
    test.setTimeout(180_000);
    await open(page, "transformer.html#uretim");
    await expect(page.locator("#tg-one")).toBeVisible({ timeout: 60_000 });
    // text typed but not applied survives a redraw of the tab
    await page.locator("#tg-prompt").fill("Kolonlar");
    await page.locator("#tg-one").click();
    await expect(page.locator("#tg-prompt")).toHaveValue("Kolonlar");
    // a slider follows the pointer all the way (it applies its value when let go)
    await page.locator("#tg-settings summary").click();
    await page.locator("#tg-temp").scrollIntoViewIfNeeded();
    const box = (await page.locator("#tg-temp").boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.97, box.y + box.height / 2, { steps: 12 });
    await page.mouse.up();
    await expect(page.locator("#tg-temp")).toHaveValue("2");
    await expect(page.locator("#tg-root")).toContainText("Henüz token yazılmadı.");
    // the Layers box too, across a click on a head
    await open(page, "transformer.html#katmanlar");
    await expect(page.locator('[data-focus="tl-head-1-2"]')).toBeVisible({ timeout: 60_000 });
    await page.locator("#tl-text").fill("Kazık temeller yükü taşır.");
    await page.locator('[data-focus="tl-head-1-2"]').click();
    await expect(page.locator("#tl-text")).toHaveValue("Kazık temeller yükü taşır.");
    // a drawing in the ViT pad survives a language switch
    await open(page, "transformer.html#vit");
    const pad = page.locator("#tv-root .tf-pad");
    await expect(pad).toBeVisible({ timeout: 60_000 });
    await stroke(page, pad, [0.5, 0.2], [0.5, 0.8], info.project.name === "iphone");
    await expect(page.locator("#tv-root")).toContainText("ViT'nin cevabı", { timeout: 30_000 });
    await page.locator('#lang-switch [data-lang="en"]').click();
    const ink = await page.locator("#tv-root .tf-pad").evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 128) n++;
      return n;
    });
    expect(ink).toBeGreaterThan(500);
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
      ["#kodlama", "#gc-main .code-line"],
      ["#alistirma", "#px-main .px-q"],
    ]) {
      await open(page, `transformer.html${hash}`);
      await expect(page.locator(ready).first()).toBeVisible({ timeout: 60_000 });
      expect(await overflows(page), hash).toBe(false);
    }
    void errors;
  });
});
