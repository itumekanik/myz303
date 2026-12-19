import { expect, open, overflows, test } from "./fixtures";

test("lesson motion: glossary links distinguish retrieval depth from the context window", async ({ page, errors }) => {
  await open(page, "retrieval.html");
  await page.locator("#glossary-btn").click();
  await expect(page.locator("#g-context-window")).toContainText("20 token");
  await expect(page.locator("#g-retrieval-k")).toContainText("k = 3");
  await page.locator("#g-retrieval-k a.g-place").first().click();
  await expect(page).toHaveURL(/retrieval\.html#deneme\/rr-score-trace$/);
  await expect(page.locator("#rr-score-player")).toBeVisible();
  await expect(page.locator(".katex-error")).toHaveCount(0);
  void errors;
});

test("lesson motion: trace real passage scores, replay, and change the search", async ({ page, errors }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "retrieval.html#deneme/rr-score-trace");
  const trace = page.locator("#rr-score-trace");
  const counts = trace.locator(".step-count");
  const play = trace.locator(".step-play");
  const scores = trace.locator(".rr-score-number");
  await expect(counts).toHaveText("Adım 1 / 5");
  await expect(scores).toHaveText([/^0[.,]000$/, /^0[.,]000$/, /^0[.,]000$/]);
  await play.press("ArrowRight");
  await expect(trace.locator("[aria-current]")).toHaveText("k-17");
  await expect(scores.nth(0)).not.toHaveText(/^0[.,]000$/);
  await expect(scores.nth(1)).not.toHaveText(/^0[.,]000$/);
  await expect(scores.nth(2)).toHaveText(/^0[.,]000$/);
  await play.press("End");
  await expect(trace.locator(".rr-included")).toHaveAttribute("data-passage", "P2");
  await expect(scores.nth(2)).toHaveText(/^0[.,]000$/);
  await expect(play).toHaveText("Yeniden oynat");
  await play.click();
  await expect(counts).toHaveText("Adım 1 / 5");
  await expect(counts).toHaveText("Adım 2 / 5", { timeout: 8000 });
  await play.click();
  await expect(play).toHaveText("Oynat");
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(counts).toHaveText("Step 2 of 5");
  await expect(trace.locator("[aria-current]")).toHaveText("k-17");
  await page.locator('#lang-switch [data-lang="tr"]').click();
  await page.getByRole("button", { name: "ikinci okumada yer değiştirdi" }).click();
  await expect(counts).toHaveText("Adım 1 / 6");
  await play.press("End");
  await expect(trace.locator(".rr-included")).toHaveAttribute("data-passage", "P1");
  await page.locator("#rr-query").fill("K-42");
  await page.locator("#rr-query").press("Enter");
  await play.press("ArrowRight");
  await expect(trace).toContainText("dizinde yok");
  await play.press("End");
  await expect(trace.locator(".rr-included")).toHaveCount(0);
  await expect(trace).toContainText("Arama sonuç vermedi");
  await expect(scores).toHaveText(["—", "—", "—"]);
  await play.press("Home");
  await expect(counts).toHaveText("Adım 1 / 3");
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: change the query, quote evidence or report that it is missing", async ({ page, errors }) => {
  await open(page, "retrieval.html");
  await expect(page.getByRole("heading", { name: "Benzer metin ne zaman kanıttır?" })).toBeVisible();
  await page.getByRole("link", { name: "Kaynağı deneyin" }).click();
  const panel = page.locator("#panel-play");
  const results = panel.locator("#rr-results");
  const check = panel.getByRole("button", { name: "Kanıtı kontrol et" });

  await expect(results.getByText("P2 · Saha özeti")).toBeVisible();
  await expect(results.getByText("P1 · Ölçüm fişi")).toHaveCount(0);
  await results.getByRole("radio", { name: /P2 · Saha özeti/ }).check();
  await check.click();
  await expect(results).toContainText("Bu pasajlar iddiayı doğrulamaya veya çürütmeye yetmiyor.");
  await results.getByRole("radio", { name: "Eldeki pasajlar yetersiz" }).check();
  await check.click();
  await expect(results.getByText(/Sorguyu veya k değerini değiştirip/)).toBeVisible();

  await panel.getByRole("button", { name: "ikinci okumada yer değiştirdi" }).click();
  await results.getByRole("radio", { name: /P1 · Ölçüm fişi/ }).check();
  await check.click();
  await expect(results.getByText(/Cevap kaynakla destekleniyor.*18 mm/)).toBeVisible();
  await expect(results.getByRole("radio", { name: /P1 · Ölçüm fişi/ })).toBeChecked();

  await panel.getByLabel("Görev").selectOption({ label: "Eksik belgelendirme" });
  await panel.getByLabel("En çok pasaj (k)").selectOption("3");
  await results.getByRole("radio", { name: "Eldeki pasajlar yetersiz" }).check();
  await check.click();
  await expect(results.getByText(/çalışma derleminde de iddiayı destekleyen bir pasaj yok/)).toBeVisible();

  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(results.getByText(/exercise collection has no passage that supports the claim/)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 780 });
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: a contradicted answer and the model's exact retrieved context", async ({ page, errors }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "retrieval.html#deneme");
  const panel = page.locator("#panel-play");
  await panel.getByLabel("Görev").selectOption({ label: "Çelişen cevap" });
  await panel.getByRole("button", { name: "birinci okumada 12 mm" }).click();
  const results = panel.locator("#rr-results");
  await results.getByRole("radio", { name: /P1 · Ölçüm fişi iddiayla çelişiyor/ }).check();
  await results.getByRole("button", { name: "Kanıtı kontrol et" }).click();
  await expect(results.getByText(/Kaynak aday cevapla çelişiyor.*12 mm/)).toBeVisible();

  const gen = panel.locator("#rr-generation");
  const flow = gen.getByRole("list", { name: "Getirim destekli üretim akışı" });
  await expect(flow.locator('[aria-current="step"]')).toContainText("Getirilen pasajlar");
  await gen.locator("#rr-prediction").selectOption("gold");
  await gen.getByRole("button", { name: "Üç koşulu karşılaştır" }).click();
  await expect(gen.locator(".rag-answer")).toHaveCount(3, { timeout: 60_000 });
  await expect(flow.locator('[aria-current="step"]')).toContainText("Üretilen cevap");
  await expect(flow.locator('[aria-current="step"]')).toHaveCSS("animation-name", "none");
  await expect(gen.locator(".rag-prompt").first()).toHaveText(/Soru: K-17 ilk okumada ne kadar yer değiştirdi\?/);
  await expect(gen.locator(".rag-prompt").first()).not.toContainText("P1:");
  await expect(gen.locator(".rag-prompt").last()).toContainText("P1: K-17 numunesi ikinci okumada 18 mm yer değiştirdi.");
  const retrievedReply = gen.locator('[data-condition="retrieved"] .rag-answer');
  await gen.locator("#rr-budget-compare summary").click();
  const rows = gen.locator("#rr-budget-compare tbody tr");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("k = 1");
  await expect(rows.last()).toContainText("k = 3");
  const review = gen.locator('[data-condition="retrieved"] .rag-evidence-review');
  await review.locator("summary").click();
  await review.getByLabel("Cevabın kaynakla durumu").selectOption("support");
  await review.getByLabel("Karara dayanak olan cümle").selectOption("P1-1");
  for (const language of ["en", "tr"]) {
    await page.locator(`#lang-switch [data-lang="${language}"]`).click();
    await expect(review.locator("select").first()).toHaveValue("support");
    await expect(review.locator("select").last()).toHaveValue("P1-1");
    await expect(review.locator("select").last()).toBeVisible();
    await expect(gen.locator('[data-rag-fit="included"]')).toContainText("P1");
  }
  await expect(gen.locator('[data-condition="gold"] .rag-answer')).toHaveText((await retrievedReply.textContent()) ?? "");
  const sourceKey = gen.locator("#rr-source-key");
  await expect(sourceKey.locator("p")).not.toBeVisible();
  await sourceKey.getByText("Dersin kanıt anahtarını aç", { exact: true }).click();
  await expect(sourceKey.locator("p")).toHaveText(/Birinci okumada 12 mm kaydedildi\./);
  await panel.getByRole("button", { name: "saha özeti" }).click();
  await expect(gen).toContainText("Önceki kaynak kararınız");
  await expect(gen.locator(".rag-answer")).toHaveCount(0);
  await expect(flow.locator('[aria-current="step"]')).toContainText("P2");
  await page.setViewportSize({ width: 320, height: 780 });
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: resubmitting a translated preset keeps the same language, scores and passage order", async ({ page, errors }) => {
  await open(page, "retrieval.html#deneme");
  await page.locator('#lang-switch [data-lang="en"]').click();
  await page.locator("#rr-case").selectOption({ label: "Missing documentation" });
  await page.locator("#rr-limit").selectOption("2");
  await page.getByRole("button", { name: "second reading measurement date" }).click();
  await expect(page.locator("#rr-query")).toHaveValue("ikinci okumada ölçüm günü");
  const found = page.locator("#rr-results .px-opt-text");
  await expect(found).toHaveText([/^P1/, /^P3/]);
  const original = await found.allTextContents();
  await page.locator("#rr-query").press("Enter");
  await expect(found).toHaveText(original);
  await page.locator("#rr-source-lang").selectOption("en");
  await expect(page.locator("#rr-query")).toHaveValue("second reading measurement date");
  await page.getByRole("button", { name: "K-17 field summary" }).click();
  await expect(page.locator("#rr-source-lang")).toHaveValue("en");
  await page.getByRole("button", { name: "second reading measurement date" }).click();
  await expect(found).toHaveText([/^P1/, /^P2/]);
  await page.locator("#rr-query").fill("12 mm");
  await page.locator("#rr-query").press("Enter");
  await expect(page.locator('[data-rag-mention="P1.2"]')).toContainText("12");
  await page.locator('#lang-switch [data-lang="tr"]').click();
  await expect(page.locator("#rr-source-lang")).toHaveValue("en");
  await expect(page.locator("#rr-query")).toHaveValue("12 mm");
  void errors;
});

test("retrieval: direct verified context is independent of search and omitted when no gold passage exists", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "retrieval.html#deneme");
  const panel = page.locator("#panel-play");
  const gen = panel.locator("#rr-generation");
  const forecast = gen.locator("#rr-prediction");
  const compare = gen.getByRole("button", { name: "Üç koşulu karşılaştır" });

  await compare.click();
  await expect(forecast).toBeFocused();
  await expect(gen.locator(".rag-answer")).toHaveCount(0);
  await forecast.selectOption("gold");
  await compare.click();
  await expect(gen.locator(".rag-answer")).toHaveCount(3, { timeout: 60_000 });
  await expect(gen.locator('[data-condition="retrieved"] .rag-prompt')).toContainText("P2:");
  await expect(gen.locator('[data-condition="retrieved"] .rag-prompt')).not.toContainText("P1:");
  const gold = gen.locator('[data-condition="gold"]');
  await expect(gold.locator(".rag-prompt")).toContainText("P1:");
  await expect(gen.locator("#rr-diagnosis")).toContainText("Arama P1 pasajını getirmedi.");
  await gold.getByText("Cevabı kaynakla sınayın", { exact: true }).click();
  await gold.getByLabel("Cevabın kaynakla durumu").selectOption("support");
  await gold.getByLabel("Karara dayanak olan cümle").selectOption("P1-1");
  await expect(gold.getByRole("status")).toContainText("18 mm yer değiştirdi.");
  await gold.getByText("Cevabı kaynakla sınayın", { exact: true }).click();
  await gold.getByText("Cevabı kaynakla sınayın", { exact: true }).click();
  await expect(gold.getByLabel("Karara dayanak olan cümle")).toHaveValue("P1-1");
  expect(await overflows(page)).toBe(false);

  await panel.getByLabel("Görev").selectOption({ label: "Eksik belgelendirme" });
  await expect(gen.locator(".rag-answer")).toHaveCount(0);
  await forecast.selectOption("none");
  await compare.click();
  await expect(gen.locator(".rag-answer")).toHaveCount(2, { timeout: 60_000 });
  await expect(gold).toContainText("Bu koşulda üretim yapılmadı.");
  await expect(gold.locator(".rag-prompt")).toHaveCount(0);
  await expect(gen.locator("#rr-source-key")).not.toBeVisible();
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: the worked training example answers and quotes the verified record", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "retrieval.html#deneme");
  const panel = page.locator("#panel-play");
  const examples = panel.getByRole("group", { name: "İncelemek için iki örnek" });
  await examples.getByRole("button", { name: "Atölye kaydı" }).click();
  await expect(panel.locator('[data-rag-provenance="training"]')).toBeVisible();
  const gen = panel.locator("#rr-generation");
  await gen.locator("#rr-prediction").selectOption("gold");
  await gen.getByRole("button", { name: "Üç koşulu karşılaştır" }).click();
  await expect(gen.locator(".rag-answer")).toHaveCount(3, { timeout: 60_000 });

  const expectedReply = /Yanıt:\s*4(?: bant)?\.\s*Dayanak:\s*Atölyede 4 bant kuruldu\./;
  const plain = gen.locator('[data-condition="plain"]');
  const retrieved = gen.locator('[data-condition="retrieved"]');
  const gold = gen.locator('[data-condition="gold"]');
  await expect(plain.locator(".rag-answer")).not.toHaveText(expectedReply);
  await expect(retrieved.locator(".rag-prompt")).toContainText("P2: Atölye çizelgesi hazırlandı.");
  await expect(retrieved.locator(".rag-answer")).not.toHaveText(expectedReply);
  await expect(gold.locator(".rag-prompt")).toContainText("P1: Atölyede 4 bant kuruldu.");
  await expect(gold.locator(".rag-answer")).toHaveText(expectedReply);
  await expect(gold.locator('[data-quote-match="present"]')).toContainText("P1");
  await gen.locator("#rr-source-key").getByText("Dersin kanıt anahtarını aç", { exact: true }).click();
  await expect(gen.locator("#rr-source-key")).toContainText("Beklenen kısa cevap · 4 bant");
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: the held-out example gives a correct number with an invented quotation", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "retrieval.html#deneme");
  const panel = page.locator("#panel-play");
  const examples = panel.getByRole("group", { name: "İncelemek için iki örnek" });
  await examples.getByRole("button", { name: "Fuar kaydı" }).click();
  await expect(panel.locator('[data-rag-provenance="held-out"]')).toBeVisible();
  const gen = panel.locator("#rr-generation");
  await gen.locator("#rr-prediction").selectOption("gold");
  await gen.getByRole("button", { name: "Üç koşulu karşılaştır" }).click();
  await expect(gen.locator(".rag-answer")).toHaveCount(3, { timeout: 60_000 });

  const retrieved = gen.locator('[data-condition="retrieved"]');
  const gold = gen.locator('[data-condition="gold"]');
  await expect(retrieved.locator(".rag-prompt")).toContainText("P1: Fuar alanında 9 stant kuruldu. Sabah kapılar açıldı.");
  await expect(gold.locator(".rag-prompt")).toHaveText((await retrieved.locator(".rag-prompt").textContent()) ?? "");
  await expect(gold.locator(".rag-answer")).toHaveText("Yanıt: 9. Dayanak: Fırça sayısı 9.");
  await expect(gold.locator('[data-quote-match="absent"]')).toBeVisible();
  await gold.getByText("Cevabı kaynakla sınayın", { exact: true }).click();
  await gold.getByLabel("Cevabın kaynakla durumu").selectOption("support");
  await gold.getByLabel("Karara dayanak olan cümle").selectOption("P1-1");
  await expect(gold.getByRole("status")).toContainText("Fuar alanında 9 stant kuruldu.");
  await gen.locator("#rr-source-key").getByText("Dersin kanıt anahtarını aç", { exact: true }).click();
  await expect(gen.locator("#rr-source-key")).toContainText("Beklenen kısa cevap · 9 stant");
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("retrieval: the sentence ID renders only the actual sentence in the matched source", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "retrieval.html#deneme");
  const panel = page.locator("#panel-play");
  await panel.getByRole("button", { name: "Cümle kimliği örneği · Montaj kaydı" }).click();
  await expect(panel.locator('[data-rag-provenance="pointer-training"]')).toBeVisible();
  const gen = panel.locator("#rr-generation");
  await gen.locator("#rr-prediction").selectOption("gold");
  await gen.getByRole("button", { name: "Üç koşulu karşılaştır" }).click();
  const lab = gen.locator("#rr-pointer");
  const selector = lab.getByRole("combobox", { name: "Karşılaştırma kaynağı" });
  await expect(selector).toHaveValue("gold", { timeout: 60_000 });
  await lab.getByRole("button", { name: "Cümle kimliğiyle çalıştır" }).click();
  const cited = lab.locator("[data-source-id]");
  await expect(cited).toHaveAttribute("data-source-id", "P1.2", { timeout: 60_000 });
  await expect(cited.locator("blockquote")).toHaveText("Montajda 6 kayış takıldı.");
  await expect(lab.locator("[data-pointer-reply]")).toContainText("P1.2");
  await expect(lab.locator(".rag-prompt").first()).toContainText("P1: Kalite notu hazırlandı. Montajda 6 kayış takıldı.");
  await expect(lab.locator(".rag-prompt").last()).toContainText("P1.1: Kalite notu hazırlandı. P1.2: Montajda 6 kayış takıldı.");
  const quote = (await gen.locator('[data-condition="gold"] .rag-answer').textContent()) ?? "";
  await expect(lab.locator("[data-pointer-quote-reply]")).toHaveText(quote);

  const first = lab.locator("#rr-evidence-first");
  await first.getByRole("button", { name: "Kaynak cümlelerini puanla" }).click();
  await expect(first.locator('[data-evidence-first-selected="true"]')).toContainText("Montajda 6 kayış takıldı.");
  await expect(first.locator("[data-evidence-first-answer]")).toHaveCount(0);
  await first.getByRole("button", { name: "Seçilen cümleyle cevapla" }).click();
  await expect(first.locator("[data-evidence-first-answer]")).toHaveText("Yanıt: 6. Dayanak: P1.2.", { timeout: 60_000 });
  await expect(first.locator(".rag-prompt")).toContainText("P1.2: Montajda 6 kayış takıldı.");
  await expect(first.locator(".rag-prompt")).not.toContainText("Kalite notu hazırlandı.");

  const check = first.locator("#rr-answer-check");
  const reveal = check.getByText("Cevabı kaynakla kontrol et", { exact: true });
  await expect(check.locator("[data-source-answer-verdict]")).not.toBeVisible();
  await reveal.focus();
  await page.keyboard.press("Enter");
  await expect(reveal).toBeFocused();
  await expect(check.locator('[data-source-answer-verdict="pass"]')).toBeVisible();
  await expect(check.locator("[data-source-answer-draft-amount]")).toHaveText("6");
  await expect(check.locator("[data-source-answer-source-amounts]")).toHaveText("6");
  await expect(check.locator("blockquote")).toHaveText("Montajda 6 kayış takıldı.");
  await expect(check.locator("[data-source-answer-release]")).toHaveText("6.");
  await expect(check.getByRole("link", { name: "Kanıt kayıtlarında hatalı örnekleri karşılaştır" })).toHaveAttribute(
    "href",
    "#deneme/tc-answer-check",
  );

  expect(await overflows(page)).toBe(false);
  await selector.selectOption("retrieved");
  await expect(cited).toHaveCount(0);
  await expect(first).toHaveCount(0);

  await lab.getByRole("button", { name: "Cümle kimliğiyle çalıştır" }).click();
  await first.getByRole("button", { name: "Kaynak cümlelerini puanla" }).click();
  await expect(first.getByRole("status")).toContainText("Hiçbir cümle seçim eşiğine ulaşmadı.");
  await expect(first.getByRole("button", { name: "Seçilen cümleyle cevapla" })).toBeDisabled();
  await expect(first.locator("[data-evidence-first-answer]")).toHaveCount(0);
  await expect(check).toHaveCount(0);
  void errors;
});

test("retrieval: the run buttons keep focus, and a language switch keeps the replies and the nested labs", async ({ page, errors }) => {
  await open(page, "retrieval.html#deneme");
  const panel = page.locator("#panel-play");
  // the keyboard, since a click does not focus a button in WebKit (as in Safari)
  await panel.getByRole("button", { name: "Cümle kimliği örneği · Montaj kaydı" }).focus();
  await page.keyboard.press("Enter");
  await expect(panel.locator("#rr-pointer-example")).toBeFocused();
  const gen = panel.locator("#rr-generation");
  await gen.locator("#rr-prediction").selectOption("gold");
  await gen.locator("#rr-generate").focus();
  await page.keyboard.press("Enter");
  const lab = gen.locator("#rr-pointer");
  await expect(lab.getByRole("combobox", { name: "Karşılaştırma kaynağı" })).toHaveValue("gold", { timeout: 60_000 });
  await expect(gen.locator("#rr-generate")).toBeFocused();
  await lab.getByRole("button", { name: "Cümle kimliğiyle çalıştır" }).focus();
  await page.keyboard.press("Enter");
  await expect(lab.locator("[data-source-id]")).toHaveAttribute("data-source-id", "P1.2", { timeout: 60_000 });
  await expect(lab.getByRole("button", { name: "Cümle kimliğiyle çalıştır" })).toBeFocused();
  const first = lab.locator("#rr-evidence-first");
  await first.getByRole("button", { name: "Kaynak cümlelerini puanla" }).click();
  await first.getByRole("button", { name: "Seçilen cümleyle cevapla" }).click();
  await expect(first.locator("[data-evidence-first-answer]")).toHaveText("Yanıt: 6. Dayanak: P1.2.", { timeout: 60_000 });

  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(gen.getByRole("button", { name: "Compare the three conditions" })).toBeVisible();
  await expect(gen.locator("#rr-prediction")).toHaveValue("gold");
  await expect(gen.locator("#rr-model-results [data-condition]")).toHaveCount(3);
  await expect(lab.getByRole("heading", { name: "Read the same source using sentence IDs" })).toBeVisible();
  await expect(lab.locator("[data-source-id]")).toHaveAttribute("data-source-id", "P1.2");
  await expect(first.locator("[data-evidence-first-answer]")).toHaveText("Yanıt: 6. Dayanak: P1.2.");
  await expect(first.locator("[data-evidence-first-answer]")).toHaveAttribute("lang", "tr");
  void errors;
});

test("retrieval: math, coding and scored practice tabs work alongside the final experiment without overflow", async ({ page, errors }) => {
  await open(page, "retrieval.html#matematik");
  await expect(page.locator("#rrm-toc li")).toHaveCount(5);
  await expect(page.locator("#panel-math .katex").first()).toBeVisible();
  await expect(page.locator(".katex-error")).toHaveCount(0);

  await open(page, "retrieval.html#kodlama");
  await expect(page.locator("#rrc-toc li")).toHaveCount(4);
  await expect(page.locator("#rrc-main .code")).toHaveCount(4);
  await expect(page.locator("#rrc-main .run-download")).toContainText("RAG_Pipeline_Demo.py");

  await open(page, "retrieval.html#alistirma");
  await expect(page.locator("#px-toc li")).toHaveCount(5);
  await expect(page.locator("#px-summary")).toContainText("0 / 10");
  const bm25Q = page.locator("#exercise-rag-bm25-sat");
  await bm25Q.locator("input").fill("1,5");
  await bm25Q.getByRole("button", { name: "Kontrol et" }).click();
  await expect(bm25Q).toContainText("Doğru");
  await expect(page.locator("#px-summary")).toContainText("1 / 10");
  await expect(page.locator("#rr-course-finish")).toBeVisible();

  await page.setViewportSize({ width: 375, height: 800 });
  for (const hash of ["#teori", "#matematik", "#kodlama", "#alistirma"]) {
    await open(page, `retrieval.html${hash}`);
    expect(await overflows(page)).toBe(false);
  }
  await page.locator('#lang-switch [data-lang="en"]').click();
  for (const hash of ["#teori", "#matematik", "#kodlama", "#alistirma"]) {
    await open(page, `retrieval.html${hash}`);
    expect(await overflows(page)).toBe(false);
  }
  void errors;
});
