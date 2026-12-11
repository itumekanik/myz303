import { expect, open, overflows, test } from "./fixtures";

test("retrieval: change the query, quote evidence or report that it is missing", async ({ page, errors }) => {
  await open(page, "retrieval.html");
  await expect(page.getByRole("heading", { name: "Benzer metin ne zaman kanıttır?" })).toBeVisible();
  await page.getByRole("link", { name: "Kaynağı deneyin" }).click();
  const panel = page.locator("#panel-play");
  const results = panel.locator("#rr-results");
  const check = panel.getByRole("button", { name: "Kanıtı kontrol et" });

  await expect(results.getByText("P2 · Saha özeti")).toBeVisible();
  await expect(results.getByText("P1 · Ölçüm fişi")).toHaveCount(0);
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
  await expect(gen.locator('[data-condition="gold"] .rag-answer')).toHaveText((await retrievedReply.textContent()) ?? "");
  const sourceKey = gen.locator("#rr-source-key");
  await expect(sourceKey.locator("p")).not.toBeVisible();
  await sourceKey.getByText("Dersin kanıt anahtarını aç", { exact: true }).click();
  await expect(sourceKey.locator("p")).toHaveText(/Birinci okumada 12 mm kaydedildi\./);
  await panel.getByRole("button", { name: "saha özeti" }).click();
  await expect(gen.locator(".rag-answer")).toHaveCount(0);
  await expect(flow.locator('[aria-current="step"]')).toContainText("P2");
  await page.setViewportSize({ width: 320, height: 780 });
  expect(await overflows(page)).toBe(false);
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
  await expect(check.getByRole("link", { name: "Sohbet’te hatalı örnekleri karşılaştır" })).toHaveAttribute(
    "href",
    "transformer.html#sohbet/tc-answer-check",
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
