import { expect, open, overflows, test } from "./fixtures";

test("source route carries a written beginning into Chat and a chosen claim into RAG", async ({ page, errors }) => {
  test.setTimeout(120_000);
  await open(page, "transformer.html#uretim");

  const pilot = page.locator("#tg-pilot");
  await pilot.locator("summary").click();
  await pilot.getByRole("button", { name: "Pilotu başlat" }).click();
  await expect(pilot.getByRole("status")).toContainText("Süre başladı");

  const beginning = page.getByRole("textbox", { name: "Başlangıç metni" });
  await beginning.fill("Kolon donatısında");
  await beginning.press("Enter");
  await page.locator("#tg-one").click();
  await page.getByRole("link", { name: "Bu başlangıcı soruya dönüştür" }).click();

  const question = page.getByRole("textbox", { name: "Başlangıç veya soru" });
  await expect(question).toHaveValue("Kolon donatısında", { timeout: 40_000 });
  await question.fill("Kolon donatısı nedir?");
  await page.getByRole("button", { name: "İki modeli çalıştır" }).click();
  const route = page.locator("#tc-route-task");
  await route.locator("summary").click({ timeout: 60_000 });
  const claim = "Kolon donatısı / paslanma %12?";
  await route.getByRole("textbox", { name: "Sınayacağınız tek iddia" }).fill(claim);
  await route.getByRole("button", { name: "RAG’de iddiayı sınamaya geç" }).click();

  await expect(page).toHaveURL(/retrieval\.html#deneme\/rr-claim$/);
  const worksheet = page.locator("#rr-claim");
  await expect(worksheet).toContainText("Kolon donatısı nedir?");
  await expect(worksheet.getByRole("textbox", { name: "Denetlenecek iddia" })).toHaveValue(claim);
  const summary = worksheet.getByRole("textbox", { name: "Kopyalanabilir pilot özeti" });
  await expect(summary).toHaveValue(/Üretimden Sohbet’e · \d+:\d{2}[\s\S]*Henüz tamamlanmadı/);
  const query = worksheet.getByRole("textbox", { name: "Ders derlemi sorgusu" });
  await expect(query).toHaveValue(claim);
  await query.fill("kolon donatısı");
  await worksheet.getByRole("button", { name: "Derlemde ara" }).click();
  const results = worksheet.locator("#rr-claim-results");
  await expect(results.locator("details").first()).toBeVisible({ timeout: 35_000 });
  await results.locator("summary").first().click();
  await results.getByRole("button", { name: "Bu kaynağı kanıt alanına al" }).first().click();
  const source = worksheet.getByRole("textbox", { name: "Kaynak adı veya belge adresi" });
  await expect(source).not.toHaveValue("");
  await worksheet.getByRole("radio", { name: "Eldeki kaynaklar yetersiz" }).check();
  await worksheet.getByRole("button", { name: "Değerlendirmemi göster" }).click();
  await expect(worksheet.locator("#rr-claim-feedback")).toContainText("Eldeki kaynaklar yetersiz");
  await worksheet.getByRole("textbox", { name: "En çok nerede duraksadınız?" }).fill("Sorguyu ikinci kez yazdım.");
  await expect(summary).toHaveValue(/RAG’de ilk kanıt değerlendirmesine dek · \d+:\d{2}[\s\S]*Son karar · Eldeki kaynaklar yetersiz/);
  await expect(summary).toHaveValue(/Gözlem · Sorguyu ikinci kez yazdım\./);
  expect(await summary.inputValue()).not.toContain(claim);

  const sourceCheck = worksheet.locator("#rr-pilot-source-check");
  await sourceCheck.getByRole("radio", { name: "P1.1 cevabı destekliyor" }).check();
  await sourceCheck.getByRole("button", { name: "Dayanağı değerlendir" }).click();
  await expect(sourceCheck.getByRole("status")).toContainText("ikinci okumayı anlatıyor");
  await sourceCheck.getByRole("radio", { name: "P1.1 başka okumayı anlatıyor" }).check();
  await sourceCheck.getByRole("button", { name: "Dayanağı değerlendir" }).click();
  await expect(sourceCheck.getByRole("status")).toContainText("P1.2 cümlesidir");
  await expect(summary).toHaveValue(/Cümle kontrolünde ilk seçim · P1\.1 cevabı destekliyor/);

  await page.setViewportSize({ width: 320, height: 800 });
  expect(await overflows(page)).toBe(false);
  void errors;
});
