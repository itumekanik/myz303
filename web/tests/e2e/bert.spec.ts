import { expect, open, overflows, test } from "./fixtures";

test.describe("chapter 10: dedicated BERT", () => {
  test("theory: architecture surgery morphs 2017 Transformer to BERT and all 6 sections render cleanly", async ({ page, errors }) => {
    await open(page, "bert.html");
    await expect(page).toHaveTitle("BERT: Mimari ve Canlı MLM Eğitimi · Bölüm 10");
    await expect(page.locator("#tab-theory")).toHaveAttribute("aria-selected", "true");
    for (const id of ["bt-intro", "bt-surgery", "bt-bidir", "bt-mlm", "bt-pipeline", "bt-segments", "bt-finetune", "bt-recap"]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(page.locator("#panel-theory .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    // Step through the 5-stage 2017 Transformer -> BERT architecture morph
    const surgery = page.locator("#bt-surgery");
    await expect(surgery.locator(".gp-stage-note")).toContainText("Attention Is All You Need (2017)");
    await surgery.getByRole("tab", { name: /2\. Kod çözücüyü çıkar/ }).click();
    await expect(surgery.locator(".gp-stage-note")).toContainText("Kod Çözücü (Decoder) kulesi çıkarılır");
    await surgery.getByRole("tab", { name: /5\. N× Yığ/ }).click();
    await expect(surgery.locator(".gp-stage-note")).toContainText("N× Bloklu BERT");
    await expect(surgery.locator("table")).toContainText("BERT-Base (2018)");

    // Switch to English and verify translations
    await page.locator('#lang-switch [data-lang="en"]').click();
    await expect(surgery.locator(".gp-stage-note")).toContainText("Result: N× Stacked BERT");
    await expect(page.locator("#bt-intro")).toContainText("Bidirectional Encoder");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("training studio: live mini-BERT trains MLM in Float64, exposes full bidirectional attention, slow-mo and right-context ablation", async ({
    page,
    errors,
  }) => {
    test.setTimeout(60_000);
    await open(page, "bert.html#egitim");
    await expect(page.locator("#tab-train")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#bt-kpis")).toContainText("Adım0");
    await expect(page.locator(".bt-live-svg")).toBeVisible();
    await expect(page.locator("#bt-mlm-table tbody tr")).toHaveCount(6);
    await expect(page.locator(".gp-attn-canvas")).toHaveCount(4); // 2 layers × 2 heads

    // Click an FFN block inside the whole-network SVG to inspect its live weight matrix
    await page.locator(".bt-live-svg .gpl-node.kind-ffn").first().click();
    await expect(page.locator("#bt-inspector h4")).toContainText("FFN (GELU)");

    // Execute real Float64 MLM steps and confirm loss drops
    const initialLossText = await page.locator("#bt-kpis .gp-kpi").nth(1).locator(".gp-kpi-val").innerText();
    const initialLoss = Number(initialLossText.replace(",", "."));
    for (let i = 0; i < 6; i++) {
      await page.locator("#bt-step").click();
    }
    await expect(page.locator("#bt-kpis")).toContainText("Adım6");
    const afterLossText = await page.locator("#bt-kpis .gp-kpi").nth(1).locator(".gp-kpi-val").innerText();
    const afterLoss = Number(afterLossText.replace(",", "."));
    expect(afterLoss).toBeLessThan(initialLoss);

    // Slow-motion 6-phase MLM animation starts and stops cleanly
    await page.locator("#bt-slow").click();
    await expect(page.locator("#bt-phase-banner")).toContainText(/FAZ [1-6]\/6/);
    await page.locator("#bt-slow").click();

    // Toggle right-context ablation on live [MASK] probe
    await page.locator("#bt-studio").getByRole("button", { name: "Sağ bağlamı kapat!" }).click();
    await expect(page.locator("#bt-probe-words")).toContainText("•••");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("math, coding and practice tabs render derivations, PyTorch walkthroughs, widgets and live MLM experiments cleanly", async ({
    page,
    errors,
  }) => {
    await open(page, "bert.html#matematik");
    await expect(page.locator("#btm-toc li")).toHaveCount(5);
    await expect(page.locator("#panel-math .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);

    await open(page, "bert.html#kodlama");
    await expect(page.locator("#btc-toc li")).toHaveCount(5);
    await expect(page.locator("#btc-main .code")).toHaveCount(5);
    await expect(page.locator("#btc-main .run-download")).toContainText("BERT_MLM_Demo.py");

    await open(page, "bert.html#alistirma");
    await expect(page.locator("#px-toc li")).toHaveCount(4);
    const exp = page.locator("#exercise-bt-exp-mlm");
    await exp.locator('input[type="radio"]').first().check();
    await exp.getByRole("button", { name: "Tahmini sına" }).click();
    await expect(exp).toContainText("60 adım sonucu", { timeout: 20_000 });
    void errors;
  });

  test("fits a phone (375px): every tab has zero horizontal overflow in both languages", async ({ page, errors }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    for (const hash of ["#teori", "#egitim", "#matematik", "#kodlama", "#alistirma"]) {
      await open(page, `bert.html${hash}`);
      expect(await overflows(page)).toBe(false);
    }
    await page.locator('#lang-switch [data-lang="en"]').click();
    for (const hash of ["#teori", "#egitim", "#matematik", "#kodlama", "#alistirma"]) {
      await open(page, `bert.html${hash}`);
      expect(await overflows(page)).toBe(false);
    }
    void errors;
  });
});
