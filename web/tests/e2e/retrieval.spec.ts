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
  await gen.getByRole("button", { name: "Pasajsız ve pasajla üret" }).click();
  await expect(gen.locator(".rag-answer")).toHaveCount(2, { timeout: 60_000 });
  await expect(flow.locator('[aria-current="step"]')).toContainText("Üretilen cevap");
  await expect(flow.locator('[aria-current="step"]')).toHaveCSS("animation-name", "none");
  await expect(gen.locator(".rag-prompt").first()).toHaveText(/Soru: K-17 ilk okumada ne kadar yer değiştirdi\?/);
  await expect(gen.locator(".rag-prompt").first()).not.toContainText("P1:");
  await expect(gen.locator(".rag-prompt").last()).toContainText("P1: K-17 numunesi ikinci okumada 18 mm yer değiştirdi.");
  await panel.getByRole("button", { name: "saha özeti" }).click();
  await expect(gen.locator(".rag-answer")).toHaveCount(0);
  await expect(flow.locator('[aria-current="step"]')).toContainText("P2");
  await page.setViewportSize({ width: 320, height: 780 });
  expect(await overflows(page)).toBe(false);
  void errors;
});
