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
    await page.locator("#r-cell-player .step-next").click();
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

  test("lesson motion: the same RNN gives two outputs with zero current input after different histories", async ({ page, errors }) => {
    await open(page, "rnn.html#teori/r-cell");
    const player = page.locator("#r-cell-player");
    const comparison = page.locator("#r-cell-comparison");
    await expect(comparison).toContainText("t = 1");
    await player.locator(".step-play").click();
    await expect(comparison).not.toContainText("t = 1");
    await player.locator(".step-reset").click();
    await expect(player).toHaveAttribute("data-playing", "false");
    for (let i = 0; i < 4; i++) await player.locator(".step-next").click();
    await expect(page.locator("#r-cell tr.rq-now td").first()).toHaveText("0,0");
    await expect(page.locator("#r-cell .rq-formula")).toContainText("t = 5");
    await expect(page.locator("#r-cell .rq-formula")).toContainText(
      "h₁ = tanh(z) ≈ " + (await page.locator("#r-cell tr.rq-now td").nth(1).innerText()),
    );
    await expect(comparison).toContainText("t = 5 · Sarsıntılı dizide y = -0,850, sıfır girdili dizide y = -0,450");
    await page.locator("#lang-switch [data-lang=en]").click();
    await expect(comparison).toContainText("t = 5 · With the jolt");
    await player.locator(".step-prev").click();
    await expect(comparison).toContainText("t = 4");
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
    await expect(page.locator(".px-count")).toContainText("0 / 31");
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
    for (const tab of ["theory", "inside", "train", "math", "code", "practice"]) {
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
    await expect(table.locator("tbody tr").first()).toContainText("Simülasyon (Newmark)");
    await expect(page.locator("#rq-heat")).toBeVisible();
    const comparison = page.locator("#rq-compare");
    await comparison.getByRole("button", { name: "A · 6,92 s · 0,106 g → 2,95 cm" }).click();
    await expect(page.locator("#rq-moment")).toContainText("6,92 s · Simülasyon 2,95 cm");
    await comparison.getByRole("button", { name: "B · 8,56 s · 0,104 g → -3,83 cm" }).click();
    await expect(page.locator("#rq-moment")).toContainText("8,56 s · Simülasyon -3,83 cm");
    // the yielding building has a permanent drift column
    await page.getByRole("button", { name: "Akan bina" }).click();
    await expect(table.locator("thead")).toContainText("Kalıcı ötelenme");
    await page.getByRole("button", { name: "Doğrusal bina" }).click();
    // a stiffness loss of 5 % sets the alarm off on this record
    await page.locator("#rq-alert").waitFor();
    await expect(page.locator("#rq-alert")).toContainText("alarm yok", { timeout: 30_000 });
    await expect(page.locator("#rq-alert")).toContainText("0,004181");
    await expect(page.locator("#rq-alert")).toContainText("0,004431");
    await page.getByRole("slider", { name: "Rijitlik kaybı (hasar)" }).fill("0.05");
    await expect(page.locator("#rq-description")).toContainText("0,616 s");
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
    // A change of tabs carries the strong record, the actual displayed moment and the damaged reference building.
    await page.locator("#rq-memory-pick").getByRole("button", { name: "LSTM" }).click();
    const moment = (await page.locator("#rq-building-note").textContent())?.match(/(\d+,\d+ s) anında/)?.[1];
    expect(moment).toBeTruthy();
    await page.getByRole("link", { name: "Bu anı İç yapı’da incele" }).click();
    await expect(page).toHaveURL(/#ic-yapi\/ri-cell$/);
    await expect(page.locator("#ri-record")).toContainText("Güçlü kayıt 17");
    await expect(page.getByRole("group", { name: "Model", exact: true }).getByRole("button", { name: "LSTM" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("slider", { name: "Rijitlik kaybı (hasar)" })).toHaveValue("0.05");
    await expect(page.locator("#ri-time output")).toHaveText(moment!);
    void errors;
  });

  test("inside: a cell from the inside, step by step, with the trained weights", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "rnn.html#ic-yapi");
    await expect(page).toHaveTitle("RNN · Bölüm 5");
    await expect(page.locator("#tab-inside")).toHaveAttribute("aria-selected", "true");
    // the LSTM first: its drawing, one equation per gate, every signal over time
    await expect(page.locator("#ri-diagram svg")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("#ri-eq")).toContainText("c₁,ₜ = f₁ c₁,ₜ₋₁ + i₁ g₁");
    await expect(page.locator("#ri-rows .layer-row")).toHaveCount(8);
    await expect(page.locator("#ri-strips .ri-strip")).toHaveCount(8);
    // another neuron, another moment
    await page.getByRole("button", { name: "Sonraki nöron" }).click();
    await expect(page.locator("#ri-neuron")).toHaveText("Nöron 2 / 16");
    await expect(page.locator("#ri-eq")).toContainText("c₂,ₜ");
    await page.getByRole("slider", { name: "An", exact: true }).fill("100");
    await expect(page.locator("#ri-time output")).toHaveText("2,00 s");
    // playing, then moving the moment: it plays on from where it was moved
    await page.getByRole("button", { name: "Oynat" }).click();
    await page.getByRole("slider", { name: "An", exact: true }).fill("100");
    await page.waitForTimeout(300);
    await expect(page.locator("#ri-time output")).toHaveText(/^[23],\d\d s$/);
    await page.getByRole("button", { name: "Durdur" }).click();
    // the weights' blocks add up to the model's parameters; the forget gate's bias
    await expect(page.locator("#ri-weights .ri-total")).toContainText("1.233");
    await expect(page.locator("#ri-weights")).toContainText("Unutma kapısının biası");
    await expect(page.locator("#ri-sat figure")).toHaveCount(2);
    // the GRU, chosen with the keyboard: three gates, and the focus stays on its button
    await page.getByRole("group", { name: "Model" }).getByRole("button", { name: "GRU" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#ri-eq")).toContainText("(1 − z₂) n₂");
    await expect(page.locator(":focus")).toHaveText("GRU");
    await expect(page.locator("#ri-rows .layer-row")).toHaveCount(6);
    // the linear RNN: its two neurons are the building's displacement and velocity
    await page.getByRole("group", { name: "Model" }).getByRole("button", { name: "Aktivasyonsuz RNN" }).click();
    await expect(page.locator("#ri-state")).toContainText("1. nöron ölçeklenmiş yer değiştirmenin kendisi");
    await expect(page.locator("#ri-state")).toContainText("yer değiştirmenin NRMSE'si 0,004");
    await expect(page.locator("#ri-sat")).toContainText("hiçbir giriş doymaz");
    // before training the same structure carries no building
    await page.getByRole("group", { name: "Ağırlıklar" }).getByRole("button", { name: "Eğitim öncesi" }).click();
    await expect(page.locator("#ri-state")).toContainText("nöronlar binanın durumunu taşımaz");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("theory: the network unrolled in time, trained and before training, leads to its sections", async ({ page, errors }) => {
    await open(page, "rnn.html#teori/r-schematic");
    const card = page.locator("#r-schematic");
    await expect(card.locator("svg")).toBeVisible({ timeout: 30_000 });
    await expect(card.locator("figcaption")).toContainText("Tahmin gerçeğe yakın");
    await card.getByRole("group", { name: "Hücre" }).getByRole("button", { name: "LSTM" }).click();
    await expect(card.locator("figcaption")).toContainText("hücre durumu c");
    await card.getByRole("group", { name: "Ağırlıklar" }).getByRole("button", { name: "Eğitim öncesi" }).click();
    await expect(card.locator("figcaption")).toContainText("yapı tek başına yetmez");
    await card.locator("a[data-go='theory:r-lstm']").first().click();
    await expect(page.locator("#r-lstm")).toBeInViewport();
    void errors;
  });

  test("theory diagram → inside: a hidden state opens the Inside tab on the same model and record", async ({ page, errors }) => {
    await open(page, "rnn.html#teori/r-schematic");
    const card = page.locator("#r-schematic");
    await expect(card.locator("svg")).toBeVisible({ timeout: 30_000 });
    await card.getByRole("group", { name: "Hücre" }).getByRole("button", { name: "GRU" }).click();
    await card.locator("a[data-go='inside:ri-cell']").nth(3).click();
    await expect(page.locator("#tab-inside")).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("group", { name: "Model" }).getByRole("button", { name: "GRU" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#ri-record")).toContainText("Kayıt 17");
    await expect(page.locator("#ri-eq")).toContainText("(1 − z₁) n₁");
    void errors;
  });

  test("earthquake: a random earthquake of no set, made stronger with its PGA", async ({ page, errors }) => {
    await open(page, "rnn.html#deprem");
    await expect(page.locator("#rq-results table")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Rastgele" }).click();
    const line = page.locator("#rq-record");
    await expect(line).toContainText("Rastgele deprem (tohum");
    await expect(line).toContainText("PGA 0,30 g");
    const note = page.locator("#rq-building-note");
    await expect(note).toContainText("Otomatik ölçek");
    await page.locator("#rq-fixed-scale").check();
    await expect(note).toContainText("Sabit ölçek 2,00 px/cm");
    await expect(line).toContainText("ground_motion(");
    const first = await line.textContent();
    await page.getByRole("button", { name: "Yeni deprem" }).click();
    await expect(line).not.toHaveText(first!);
    await expect(page.locator("#rq-alert")).not.toContainText("dışkestirim");
    await page.getByRole("slider", { name: "En büyük yer ivmesi (PGA)" }).fill("0.05");
    await expect(page.locator("#rq-compare button")).toHaveCount(2);
    await page.getByRole("slider", { name: "En büyük yer ivmesi (PGA)" }).fill("0.8");
    await expect(line).toContainText("PGA 0,80 g");
    await expect(note).toContainText("Sabit ölçek 2,00 px/cm");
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
    await expect(page.locator("#rt-status")).toContainText("doğrulama kaydı 17");
    // the period comes back within 2 % (0,59–0,61 s; the browsers round Math.exp a little differently)
    await expect(page.locator("#rt-eig-card")).toContainText(/Ağın W'sinden okunan: T = 0,(59|60|61)\d s/);
    await expect(page.locator("#rt-start")).toHaveText("Eğitime devam et");
    expect(await overflows(page)).toBe(false);
    void errors;
  });

  test("training: plot readers show the untruncated validation and log-gradient measurements", async ({ page, errors }) => {
    await open(page, "rnn.html#egitim");
    const root = page.locator("#rt-root");
    await page.getByRole("slider", { name: "Epoch" }).fill("5");
    await root.locator("#rt-start").click();
    await expect(root.locator("#rt-status")).toContainText("Epoch 5:");
    const plots = root.locator("details.plot-reader");
    await plots.first().locator("summary").click();
    await plots.first().locator("input").fill("1");
    await expect(plots.first().locator(".plot-reader-value")).toContainText("1,14043 NRMSE");
    await page.locator("#rt-advanced summary").click();
    await page.getByRole("slider", { name: "Öğrenme oranı" }).fill("-1");
    await page.getByRole("slider", { name: /Gradyan kırpma/ }).fill("0");
    await root.locator("#rt-start").click();
    await expect(root.locator("#rt-status")).toContainText("Epoch 5:");
    await plots.last().locator("summary").click();
    await plots.last().locator("input").fill("250");
    await expect(plots.last().locator(".plot-reader-value")).toContainText("-60,37960");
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
    // On a fast machine the 40 epochs end in well under a second, before the test can look again (CI, 1.8.0):
    // both clicks are made in one task, so the second one comes while the network trains, on any machine.
    const during = await demo.evaluate((el) => {
      const button = (scope: Element | null, name: string) => {
        const b = [...(scope ?? el).querySelectorAll("button")].find((x) => x.textContent === name);
        if (!b) throw new Error(`no button "${name}"`);
        return b;
      };
      const start = button(el, "Ağı eğit (birkaç saniye)");
      start.click();
      const label = start.textContent;
      button(el.querySelector('[role=group][aria-label="Bina"]'), "−%30").click();
      return label;
    });
    expect(during).toBe("Durdur");
    await expect(demo.getByRole("button", { name: "Yeniden eğit" })).toBeVisible();
    await expect(demo.locator(".rq-readout")).toContainText("T = 0,7171 s");
    await expect(demo.locator(".rq-readout")).toContainText("henüz eğitilmedi");
    void errors;
  });
});
