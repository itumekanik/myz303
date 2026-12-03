import { expect, open, overflows, test } from "./fixtures";

/**
 * Chapter 5, recurrent networks. The record is test record 17 (PGA 0.32 g); every number below is what
 * RNN_Earthquake.py gives in Python for the same record and weights (tests/unit/rnn.test.ts checks the
 * engine against it), so these tests also check that every browser computes what Python computes.
 */
test.describe("chapter 5: rnn", () => {
  test("theory: eight sections, and every demo computes on the page", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "rnn.html");
    await expect(page.locator("#tab-theory")).toHaveAttribute("aria-selected", "true");
    for (const id of ["r-intro", "r-seq", "r-cell", "r-physics", "r-eigen", "r-bptt", "r-vanish", "r-lstm", "r-read", "r-recap"])
      await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.locator("#panel-theory .katex").first()).toBeVisible();
    await expect(page.locator(".katex-error")).toHaveCount(0);
    // 1: the same ground acceleration, different displacements; the MLP with a window
    await expect(page.locator("#r-seq .rq-caption")).toContainText("A anında (6,92 s)");
    await expect(page.locator("#r-seq .rq-readout")).toContainText("2.721 parametre");
    await page.locator("#r-seq .seg button", { hasText: "5 s" }).click();
    await expect(page.locator("#r-seq .rq-readout")).toContainText("NRMSE 0,094");
    // 2: the cell, step by step
    await page.locator("#r-cell").getByRole("button", { name: "Bir adım" }).click();
    await expect(page.locator("#r-cell tr.rq-now th")).toHaveText("2");
    // 3: the exact discrete building is an RNN
    await expect(page.locator("#r-physics .rq-caption")).toContainText("yuvarlama kadar");
    // 4: a linear RNN trained on the page finds the period
    await page.locator("#r-eigen").getByRole("button", { name: "Ağı eğit (birkaç saniye)" }).click();
    await expect(page.locator("#r-eigen .rq-readout")).toContainText("Epoch 40", { timeout: 60_000 });
    await expect(page.locator("#r-eigen .rq-readout")).toContainText(/T = 0,(59|60|61)\d\d s/);
    // 5, 7, 8: the trained models
    await expect(page.locator("#r-bptt .rq-readout")).toContainText("LSTM: 1 s geriye");
    await expect(page.locator("#r-lstm .rq-readout")).toContainText("gerçek -1,01 cm");
    await expect(page.locator("#r-lstm .rq-readout")).toContainText("GRU -1,05");
    await expect(page.locator("#r-read .rq-readout")).toContainText("TP 50, FN 0");
    await page.locator("#r-read .seg button", { hasText: "gürültü yok" }).click();
    await expect(page.locator("#r-read .rq-readout")).toContainText("Eşik: 0,004");
    // 6: |λ| above 1 explodes
    await page.locator("#r-vanish .seg button", { hasText: "1,01" }).click();
    await expect(page.locator("#r-vanish .rq-readout")).toContainText("gradyan patlar");
    await expect(page.locator(".gl-term[data-term=lstm]").first()).toBeVisible();
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("math: eight sections; the widgets compute with the engine and the trained models", async ({ page, errors }) => {
    await open(page, "rnn.html#matematik");
    await expect(page.locator("#rm-toc li")).toHaveCount(8);
    await expect(page.locator("#rm-notation")).toContainText("1216 + 17 = 1233");
    await expect(page.locator(".katex-error")).toHaveCount(0);
    await open(page, "rnn.html#matematik/rm-eigen");
    await expect(page.locator("#rm-eigen .m-widget")).toContainText("0,6001", { timeout: 30_000 });
    await expect(page.locator("#rm-eigen .m-widget")).toContainText("0,0500");
    await open(page, "rnn.html#matematik/rm-bptt");
    await expect(page.locator("#rm-bptt .m-widget")).toContainText("0,06363");
    await open(page, "rnn.html#matematik/rm-lstm");
    await expect(page.locator("#rm-lstm .m-widget")).toContainText("0,9972", { timeout: 30_000 });
    await expect(page.locator(".katex-error")).toHaveCount(0);
    void errors;
  });

  test("coding: fourteen steps cut from RNN_Earthquake.py, with real outputs", async ({ page, errors }) => {
    await open(page, "rnn.html#kodlama");
    await expect(page.locator("#rc-toc li")).toHaveCount(14);
    await expect(page.locator("#rc-main .code-line").first()).toBeVisible();
    await expect(page.locator("#rc-main")).not.toContainText("bu derlemede yok");
    await expect(page.locator("#rc-main")).not.toContainText("Kod parçası bulunamadı");
    await open(page, "rnn.html#kodlama/rc-linear");
    await expect(page.locator("#rc-linear")).toContainText("class LinearRNN(nn.Module):");
    await open(page, "rnn.html#kodlama/rc-exercises");
    await expect(page.locator("#rc-exercises")).toContainText("def own_record(");
    await expect(page.locator("#rc-main")).not.toContainText("⟪");
    void errors;
  });

  test("practice: typical wrong numbers get their own feedback, and an experiment runs the trained models", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "rnn.html#alistirma");
    await expect(page.locator("#px-toc li")).toHaveCount(9);
    await expect(page.locator(".px-count")).toContainText("0 / 27");
    const params = page.locator('[data-q="c-params"]');
    const input = params.locator("input");
    await input.fill("304");
    await input.press("Enter");
    await expect(params.locator(".px-feedback")).toContainText("Çıkış katmanı");
    await input.fill("321");
    await input.press("Enter");
    await expect(params).toHaveAttribute("data-state", "correct");
    const period = page.locator('[data-q="e-damage"]').locator("input");
    await period.fill("19");
    await period.press("Enter");
    await expect(page.locator('[data-q="e-damage"] .px-feedback')).toContainText("karekök");
    // an experiment: on strong earthquakes the linear RNN stays right
    const strong = page.locator('[data-q="x-strong"]');
    await strong.locator(".px-opt").nth(0).click();
    await strong.getByRole("button", { name: "Tahmini sına" }).click();
    await expect(strong.locator(".px-run")).toContainText("NRMSE: aktivasyonsuz RNN", { timeout: 60_000 });
    await expect(strong).toHaveAttribute("data-state", "correct");
    await expect(page.locator(".px-count")).toContainText("Doğru: 2");
    void errors;
  });

  test("fits a phone", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page, "rnn.html#deprem");
    await expect(page.locator("#rq-results table")).toBeVisible({ timeout: 30_000 });
    expect(await overflows(page)).toBe(false);
    for (const tab of ["theory", "train", "math", "code", "practice"]) {
      await page.locator(`#tab-${tab}`).click();
      await page.waitForTimeout(400);
      expect(await overflows(page), tab).toBe(false);
    }
    void errors;
  });

  test("earthquake: four trained networks on a record, the building, the memory and the damage alarm", async ({ page, errors }) => {
    await open(page, "rnn.html#deprem");
    await expect(page).toHaveTitle("RNN · Bölüm 5");
    await expect(page.locator("#tab-quake")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#rq-record")).toContainText("Kayıt 17: PGA 0,32 g", { timeout: 30_000 });
    const table = page.locator("#rq-results table");
    await expect(table.locator("tbody tr")).toHaveCount(5);
    await expect(table.locator("tbody tr").first()).toContainText("Gerçek (Newmark)");
    await expect(page.locator("#rq-heat")).toBeVisible();
    // the yielding building has a permanent drift column
    await page.getByRole("button", { name: "Akan bina" }).click();
    await expect(table.locator("thead")).toContainText("Kalıcı ötelenme");
    await page.getByRole("button", { name: "Doğrusal bina" }).click();
    // a stiffness loss of 5 % sets the alarm off on this record
    await page.locator("#rq-alert").waitFor();
    await expect(page.locator("#rq-alert")).toContainText("alarm yok", { timeout: 30_000 });
    await page.getByRole("slider", { name: "Rijitlik kaybı (hasar)" }).fill("0.05");
    await expect(page.locator("#rq-alert")).toContainText("ALARM");
    await expect(page.locator("#rq-alert")).toContainText("0,616 s");
    // stronger earthquakes than in training
    await page.getByRole("button", { name: "Güçlü (0,6–0,8 g)" }).click();
    await expect(page.locator("#rq-alert")).toContainText("dışkestirim");
    // play a few frames
    await page.getByRole("button", { name: "Oynat" }).click();
    await expect(page.getByRole("button", { name: "Durdur" })).toBeVisible();
    await page.getByRole("button", { name: "Durdur" }).click();
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("earthquake: a random earthquake of no set, made stronger with its PGA", async ({ page, errors }) => {
    await open(page, "rnn.html#deprem");
    await expect(page.locator("#rq-results table")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Rastgele" }).click();
    const line = page.locator("#rq-record");
    await expect(line).toContainText("Rastgele deprem (tohum");
    await expect(line).toContainText("PGA 0,30 g");
    await expect(line).toContainText("ground_motion(");
    const first = await line.textContent();
    await page.getByRole("button", { name: "Yeni deprem" }).click();
    await expect(line).not.toHaveText(first!);
    await expect(page.locator("#rq-alert")).not.toContainText("dışkestirim");
    await page.getByRole("slider", { name: "En büyük yer ivmesi (PGA)" }).fill("0.8");
    await expect(line).toContainText("PGA 0,80 g");
    await expect(page.locator("#rq-alert")).toContainText("dışkestirim");
    await expect(page.locator("#rq-results table tbody tr")).toHaveCount(5);
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("training: a linear RNN trains in this browser and its eigenvalues give the period back", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "rnn.html#egitim");
    await expect(page.locator("#rt-start")).toHaveText("Eğitimi başlat");
    await page.getByRole("slider", { name: "Epoch" }).fill("30");
    await page.locator("#rt-start").click();
    await expect(page.locator("#rt-status")).toContainText("Epoch 30:", { timeout: 90_000 });
    // the period comes back within 2 % (0,59–0,61 s; the browsers round Math.exp a little differently)
    await expect(page.locator("#rt-eig-card")).toContainText(/Ağın W'sinden okunan: T = 0,(59|60|61)\d s/);
    await expect(page.locator("#rt-start")).toHaveText("Eğitime devam et");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("training: stopped before its first epoch ends, the network counts as untrained", async ({ page, errors }) => {
    await open(page, "rnn.html#egitim");
    await page.getByRole("group", { name: "Model" }).getByRole("button", { name: "GRU" }).click();
    await page.locator("#rt-start").click();
    await expect(page.locator("#rt-start")).toHaveText("Durdur");
    await page.locator("#rt-start").click();
    await expect(page.locator("#rt-start")).toHaveText("Eğitimi başlat");
    await expect(page.locator("#rt-reset")).toBeDisabled();
    await expect(page.locator("#rt-status")).toContainText("Hazır");
    void errors;
  });

  test("theory 4: another building while the network trains stops it, and the ring is the new building's", async ({ page, errors }) => {
    await open(page, "rnn.html#teori/r-eigen");
    const demo = page.locator("#r-eigen");
    await demo.getByRole("button", { name: "Ağı eğit (birkaç saniye)" }).click();
    await expect(demo.getByRole("button", { name: "Durdur" })).toBeVisible();
    await demo.getByRole("group", { name: "Bina" }).getByRole("button", { name: "−%30" }).click();
    await expect(demo.getByRole("button", { name: "Yeniden eğit" })).toBeVisible();
    await expect(demo.locator(".rq-readout")).toContainText("T = 0,7171 s");
    await expect(demo.locator(".rq-readout")).toContainText("henüz eğitilmedi");
    void errors;
  });
});
