import { expect, open, overflows, test } from "./fixtures";

test.describe("chapter 9: dedicated GPT", () => {
  test("theory: architecture surgery morphs 2017 Transformer to GPT and all 6 sections render cleanly", async ({ page, errors }) => {
    await open(page, "gpt.html");
    await expect(page).toHaveTitle("GPT: Mimari ve Canlı Eğitim · Bölüm 9");
    await expect(page.locator("#tab-theory")).toHaveAttribute("aria-selected", "true");
    for (const id of [
      "gp-intro",
      "gp-surgery",
      "gp-causal",
      "gp-pipeline",
      "gp-preln",
      "gp-lifecycle",
      "gp-inference",
      "gp-kvcache",
      "gp-modern",
      "gp-recap",
    ]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(page.locator("#panel-theory .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Step through the 5-stage Attention Is All You Need -> GPT architecture morph
    const surgery = page.locator("#gp-surgery");
    await expect(surgery.locator(".gp-stage-note")).toContainText("Attention Is All You Need (2017)");
    await surgery.getByRole("tab", { name: /2\. Kodlayıcıyı çıkar/ }).click();
    await expect(surgery.locator(".gp-stage-note")).toContainText("Kodlayıcı (Encoder) kulesi çıkarılır");
    await surgery.getByRole("tab", { name: /5\. N× Yığ/ }).click();
    await expect(surgery.locator(".gp-stage-note")).toContainText("N× Özdeş Bloklu GPT");
    await expect(surgery.locator("table")).toContainText("GPT-3 (2020)");

    // Switch language to English and verify morph stage & demos translate
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(surgery.locator(".gp-stage-note")).toContainText("Result: N× Stacked GPT");
    await expect(page.locator("#gp-intro")).toContainText("Attention Is All You Need");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("theory inference & 2D embedding space: network flows bottom-to-top, evolves in 2D PCA, and loops with temperature", async ({
    page,
    errors,
  }) => {
    await open(page, "gpt.html#teori/gp-inference");
    const studio = page.locator("#gp-inf-studio");
    await expect(studio).toBeVisible();
    await expect(studio.locator("#gp-inf-io")).toContainText("GİRDİ (PROMPT)");
    await expect(studio.locator("#gp-inf-io")).toContainText("ÇIKTI (SONRAKİ TOKEN)");
    await expect(studio.locator("#gp-inf-pca-hint")).toContainText("PCA");
    await expect(studio.locator("#gp-inf-top3 .gp-mini-cand")).toHaveCount(3);
    await expect(studio.locator(".gp-inf-svg")).toHaveCount(2);
    // Progressive disclosure: expand 16D vector strips and full 6-row candidate table on demand
    await studio.locator("#gp-inf-emb-details summary").click();
    await expect(studio.locator("#gp-inf-embeds .gp-vec-strip").first()).toBeVisible();
    await studio.locator("#gp-inf-table-details summary").click();
    await expect(studio.locator(".gp-inf-twrap .gp-inf-table tbody tr")).toHaveCount(6);
    await expect(studio.locator(".gp-inf-stats")).toContainText("[BAŞLA] kolon");
    // Step 1 token forward and confirm the generated token appends to the prompt sequence
    await studio.getByRole("button", { name: "1 Token üret & ekle →" }).click();
    await expect(studio.locator(".gp-inf-stats")).toContainText("3 token");
    // Click Layer +1 to cycle from stage 5 -> 6 (Sample & Append)
    await studio.getByRole("button", { name: "Katman +1" }).click();
    await expect(studio.locator(".gp-inf-note")).toContainText("Aşama 7");
    // Click step pill "2. B1 Dikkat", verify live Attention head weights appear, and open the Pop-up dialog
    await studio.getByRole("button", { name: "2. B1 Dikkat" }).click();
    await expect(studio.locator("#gp-inf-math-card")).toContainText("Kafa 0");
    await studio.getByRole("button", { name: /Ayrıntılı hesap/ }).click();
    await expect(page.locator("#gp-inf-dialog")).toBeVisible();
    await expect(page.locator("#gp-inf-dialog")).toContainText("MaskedMHA");
    await page.locator("#gp-inf-dialog").getByRole("button", { name: /Kapat/ }).click();
    await expect(page.locator("#gp-inf-dialog")).toBeHidden();
    // Raise Temperature slider to 2.0 and verify z / 2,0 column & higher entropy
    const tempInput = studio.getByRole("slider", { name: "Sıcaklık T" });
    await tempInput.fill("2");
    await expect(studio.locator(".gp-inf-twrap .gp-inf-table thead")).toContainText("z / 2,0");
    // Switch to English and verify labels & 2D map translate cleanly without overflow
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(studio.locator(".gp-inf-stats")).toContainText("[START]");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("training studio: live mini-GPT trains in Float64, exposes whole-network state, slow-mo phases and module X-ray", async ({
    page,
    errors,
  }) => {
    test.setTimeout(60_000);
    await open(page, "gpt.html#egitim");
    await expect(page.locator("#tab-train")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#gp-kpis")).toContainText("Adım0");
    await expect(page.locator(".gp-live-svg")).toBeVisible();
    await expect(page.locator("#gp-pred-table tbody tr")).toHaveCount(6);
    await expect(page.locator(".gp-attn-canvas")).toHaveCount(4); // 2 layers × 2 heads

    // Click a module inside the whole-network SVG to inspect its live weight matrix
    await page.locator(".gp-live-svg .gpl-node.kind-ffn").first().click();
    await expect(page.locator("#gp-inspector h4")).toContainText("FFN (GELU)");

    // Execute real Float64 training steps and confirm loss drops and gradients populate
    const initialLossText = await page.locator("#gp-kpis .gp-kpi").nth(1).locator(".gp-kpi-val").innerText();
    const initialLoss = Number(initialLossText.replace(",", "."));
    for (let i = 0; i < 6; i++) {
      await page.locator("#gp-step").click();
    }
    await expect(page.locator("#gp-kpis")).toContainText("Adım6");
    const afterLossText = await page.locator("#gp-kpis .gp-kpi").nth(1).locator(".gp-kpi-val").innerText();
    const afterLoss = Number(afterLossText.replace(",", "."));
    expect(afterLoss).toBeLessThan(initialLoss);

    // Trigger slow-motion 6-phase animation
    await page.locator("#gp-slow").click();
    await expect(page.locator("#gp-phase-banner")).toContainText(/FAZ [1-6]\/6/);
    await page.locator("#gp-slow").click(); // stop slow-mo cleanly

    // Live generation probe exposes Temperature slider and first-step distribution
    await expect(page.locator("#gp-gen-probs .gp-gen-prow")).toHaveCount(4);
    await page.locator("#gp-studio").getByRole("slider", { name: "Sıcaklık T" }).fill("1.2");
    await page.locator("#gp-studio").getByRole("button", { name: "🎲 Örnekle" }).click();

    // Toggle to Post-LN and 1 block cleanly
    await page.locator("#gp-studio").getByRole("button", { name: "Post-LN (GPT-1)" }).click();
    await expect(page.locator("#gp-kpis")).toContainText("Adım0");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("math, coding and practice tabs render derivations, code walkthroughs, widgets and live experiments cleanly", async ({
    page,
    errors,
  }) => {
    await open(page, "gpt.html#matematik");
    await expect(page.locator("#gpm-toc li")).toHaveCount(7);
    await expect(page.locator("#panel-math .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await open(page, "gpt.html#kodlama");
    await expect(page.locator("#gpc-toc li")).toHaveCount(5);
    await expect(page.locator("#gpc-main .code")).toHaveCount(5);
    await expect(page.locator("#gpc-main .run-download")).toContainText("Transformer_Corpus.py");

    await open(page, "gpt.html#alistirma");
    await expect(page.locator("#px-toc li")).toHaveCount(8);
    const exp = page.locator("#exercise-gp-exp-converge");
    await exp.locator('input[type="radio"]').first().check();
    await exp.getByRole("button", { name: "Tahmini sına" }).click();
    await expect(exp).toContainText("Gerçek sonuç (50 adım", { timeout: 20_000 });
    void errors;
  });

  test("fits a phone (375px): every tab has zero horizontal overflow in both languages", async ({ page, errors }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    for (const hash of ["#teori", "#egitim", "#uretim", "#sohbet", "#katmanlar", "#matematik", "#kodlama", "#alistirma"]) {
      await open(page, `gpt.html${hash}`);
      expect(await overflows(page)).toBe(false);
    }
    await page.locator('#lang-switch [data-lang="en"]').click();
    for (const hash of ["#teori", "#egitim", "#uretim", "#sohbet", "#katmanlar", "#matematik", "#kodlama", "#alistirma"]) {
      await open(page, `gpt.html${hash}`);
      expect(await overflows(page)).toBe(false);
    }
    void errors;
  });
});
