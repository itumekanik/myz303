import { expect, open, overflows, test } from "./fixtures";

test("course finish compares two retrieval methods and records an evidence observation", async ({ page, errors }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "retrieval.html#alistirma/rr-course-finish");
  const finish = page.locator("#rr-course-finish");
  await expect(finish.getByRole("heading", { name: "Bitirme deneyi" })).toBeInViewport();
  const ranks = finish.locator("[data-finish-ranking]");
  const runs = finish.locator("[data-finish-reply]");
  const query = finish.getByLabel("Türkçe arama sorgusu");
  const limit = finish.getByLabel("En çok pasaj (k)");
  await expect(query).toHaveValue("numune ölçüm");
  await finish.getByRole("button", { name: "İki aramayı karşılaştır" }).click();
  await expect(finish.locator('[data-finish-ranking="lexical"] [data-finish-recalled]')).toHaveAttribute("data-finish-recalled", "false");
  await expect(finish.locator('[data-finish-ranking="semantic"] [data-finish-recalled]')).toHaveAttribute("data-finish-recalled", "true");
  await expect(finish.locator('[data-finish-ranking="semantic"]')).toContainText("P3");
  await limit.selectOption("3");
  await finish.getByRole("button", { name: "İki aramayı karşılaştır" }).click();
  await expect(finish.locator('[data-finish-ranking="lexical"] [data-finish-recalled]')).toHaveAttribute("data-finish-recalled", "true");
  await finish.getByRole("button", { name: "Aynı GPT’yi üç koşulda çalıştır" }).click();
  await expect(finish.locator('[data-finish-reply="lexical"] [data-finish-omitted]')).toContainText("P3", { timeout: 60_000 });
  await limit.selectOption("1");
  await query.fill("kinikrupluxq");
  await finish.getByRole("button", { name: "İki aramayı karşılaştır" }).click();
  await expect(ranks).toHaveCount(2);
  await expect(ranks).toHaveText([/Sözcük araması.*Pozitif benzerlikte sonuç yok/s, /Gömme araması.*Pozitif benzerlikte sonuç yok/s]);

  await finish.locator("#rr-finish-case").selectOption({ label: "Fuar kaydı" });
  await query.fill("fuar alanında stant kuruldu");
  await expect(ranks).toHaveCount(0);
  await finish.getByRole("button", { name: "İki aramayı karşılaştır" }).click();
  await expect(finish.locator('[data-finish-ranking="lexical"] [data-finish-recalled]')).toHaveAttribute("data-finish-recalled", "true");
  await expect(ranks).toHaveCount(2);
  await finish.getByRole("button", { name: "Aynı GPT’yi üç koşulda çalıştır" }).click();
  await expect(runs).toHaveCount(3, { timeout: 60_000 });
  await expect(finish.locator('[data-finish-reply="plain"]')).toContainText("pasajlar · yok");
  await expect(finish.locator('[data-finish-reply="lexical"]')).toContainText("pasajlar · P1");
  await expect(finish.locator('[data-finish-reply="lexical"] pre')).toContainText("Fuar alanında 9 stant kuruldu.");

  const observation = "Arama pasajı buldu. GPT'nin gösterdiği cümleyi ayrıca okudum.";
  await finish.locator("#rr-finish-observation").fill(observation);
  await finish.getByRole("button", { name: "Deney özetimi hazırla" }).click();
  await expect(finish.getByLabel("Deney özeti")).toHaveValue(new RegExp("Arama pasajı buldu"));
  expect(await overflows(page)).toBe(false);

  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(finish.getByRole("heading", { name: "Final experiment" })).toBeVisible();
  await expect(finish.locator("#rr-finish-observation")).toHaveValue(observation);
  await expect(runs).toHaveCount(3);
  expect(await overflows(page)).toBe(false);
  void errors;
});
