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
