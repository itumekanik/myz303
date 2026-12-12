import { expect, open, overflows, test } from "./fixtures";

test("Perceptron: the boundary handle's arrow keys stay on the slider's grid", async ({ page, errors }) => {
  await open(page, "perceptron.html");
  const handle = page.getByRole("button", { name: "Sınırı kaydır (ok tuşları)" });
  await handle.focus();
  // b from -0.2 to -0.5 in six presses: -0.49999999999999994 used to put two corners on z = 0 (reviews/13)
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowDown");
  await expect(page.locator(".pc-ok", { hasText: "AND: her nokta doğru tarafta" })).toBeVisible();
  void errors;
});

test("Perceptron replays the same order and starts a fresh comparison when the rate changes", async ({ page, errors }) => {
  await open(page, "perceptron.html#deneme");
  const panel = page.locator("#panel-play");
  const run = panel.locator("#pc-run-info");
  const tiles = panel.locator(".pg-tile-value");
  const step = panel.getByRole("button", { name: "Tek örnek" });
  await step.click();
  const firstInfo = await run.textContent();
  const firstTiles = await tiles.allTextContents();
  await expect(run).toContainText("son örnek");
  await panel.getByRole("button", { name: "Aynı koşuyu baştan al" }).click();
  await step.click();
  await expect(run).toHaveText(firstInfo!);
  await expect(tiles).toHaveText(firstTiles);
  await panel.getByRole("button", { name: "Yeni örnek sırası" }).click();
  await expect(run).toContainText("veri tohumu 3 · sıra tohumu 2");
  await step.click();
  await panel.getByRole("slider", { name: "η" }).press("ArrowUp");
  await expect(tiles.first()).toHaveText("0");
  await expect(run).not.toContainText("son örnek");
  void errors;
});

test("MLP can repeat the same epoch, lock a separate test and reset after an edit", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await open(page, "mlp.html#deneme");
  const panel = page.locator("#panel-play");
  const tiles = panel.locator(".pg-tile-value");
  const epoch = panel.getByRole("button", { name: "Tek epoch" });
  const finish = panel.getByRole("button", { name: "Modeli sabitle ve son testi aç" });
  const add = panel.getByRole("button", { name: "Nokta ekle" });
  await expect(finish).toBeDisabled();
  await expect(panel.locator(".pg-tile", { hasText: "Doğrulama doğruluğu" })).toContainText(/\(\d+\/40\)/);
  await epoch.click();
  const first = await tiles.allTextContents();
  await panel.getByRole("button", { name: "Aynı başlangıca dön" }).click();
  await expect(tiles.first()).toHaveText("0");
  await epoch.click();
  await expect(tiles).toHaveText(first);

  await finish.click();
  await expect(panel.locator(".pg-side .pc-msg")).toContainText(/Son test: \d+\/160 doğru/);
  await expect(tiles).toHaveText(first);
  await expect(epoch).toBeDisabled();
  await expect(add).toBeDisabled();

  await panel.getByRole("button", { name: "Yeniden üret" }).click();
  await expect(tiles.first()).toHaveText("0");
  await expect(panel.locator(".pg-side .pc-msg")).not.toContainText("Son test");
  await epoch.click();
  await add.click();
  await expect(tiles.first()).toHaveText("0");
  await expect(panel.locator(".pg-tile", { hasText: "Eğitim kaybı" })).toContainText("—");
  await expect(panel.locator(".pg-tile", { hasText: "Eğitim doğruluğu" })).toContainText(/\(\d+\/121\)/);
  await expect(finish).toBeHidden();
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("MLP reads the selected activation and preserves a pixel computation when both orders move", async ({ page, errors }) => {
  await open(page, "mlp.html#deneme");
  const panel = page.locator("#panel-play");
  const form = panel.locator(".point-editor");
  const selected = panel.getByRole("combobox", { name: "Düzlemde gösterilen nöron" });
  await selected.selectOption({ label: "Katman 1, nöron 2" });
  await form.getByLabel("x₁", { exact: true }).fill("0.3");
  await form.getByRole("button", { name: "Değeri oku" }).press("Enter");
  const probe = form.locator("output");
  await expect(probe).toContainText(/Epoch 0 · Aktivasyon \(Katman 1, nöron 2\) = -?\d,\d{3} · ŷ: sınıf 1 olasılığı = 0,\d{3}/);
  await expect(panel.locator(".ml-focus-note")).toContainText("−1 ile 1");
  await selected.selectOption({ label: "Ağın çıktısı" });
  await form.getByRole("button", { name: "Değeri oku" }).press("Enter");
  await expect(probe).not.toContainText("Aktivasyon");
  await expect(panel.locator(".ml-focus-note")).toContainText("0,5 sınırı");

  await page.getByRole("tab", { name: "Teori" }).click();
  const swap = page.locator("#ml-pixel-swap");
  await swap.locator("summary").press("Enter");
  const readout = swap.locator("output");
  await expect(readout).toContainText("z = 0,9 · ŷ = 0,711");
  await swap.getByRole("checkbox", { name: "Piksellerin yerini değiştir" }).check();
  await expect(readout).toContainText("z = -0,3 · ŷ = 0,426");
  await swap.getByRole("checkbox", { name: "Ağırlık sütunlarının yerini değiştir" }).check();
  await expect(readout).toContainText("z = 0,9 · ŷ = 0,711");
  void errors;
});
