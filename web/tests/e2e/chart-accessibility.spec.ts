import { expect, open, test } from "./fixtures";

test("the MLP loss chart exposes the plotted samples and keeps keyboard focus on redraw", async ({ page, errors }) => {
  await open(page, "mlp.html#deneme");
  const panel = page.locator("#panel-play");
  const step = panel.getByRole("button", { name: "Tek epoch" });
  await step.click();
  await step.click();
  const reader = panel.locator(".chart-card .plot-reader");
  await reader.locator("summary").focus();
  await page.keyboard.press("Enter");
  const sample = reader.getByRole("slider", { name: "Örnek · Kayıp" });
  await sample.focus();
  await page.keyboard.press("ArrowRight");
  await expect(sample).toHaveAttribute("aria-valuetext", /Epoch 2.*eğitim kaybı.*doğrulama kaybı/);
  await expect(reader.locator(".plot-reader-value")).toContainText("Epoch 2");
  await page.evaluate(() => document.dispatchEvent(new Event("theme-change")));
  await expect(sample).toBeFocused();
  await expect(sample).toHaveValue("1");
  void errors;
});

test("the Zipf canvas lets the reader change series and inspect both axes", async ({ page, errors }) => {
  await open(page, "embeddings.html#matematik/em-zipf");
  const reader = page.locator("#em-zipf .plot-reader");
  await reader.locator("summary").click();
  const series = reader.getByRole("combobox", { name: /Seri.*Zipf/ });
  await series.selectOption({ label: "Uydurulan doğru" });
  const sample = reader.getByRole("slider", { name: /Örnek.*Zipf/ });
  await sample.focus();
  await page.keyboard.press("End");
  await expect(sample).toHaveAttribute("aria-valuetext", /log₁₀ r 3.*log₁₀ f/);
  void errors;
});

test("the RNN heat map exposes an exact moment, neuron and values without pointer input", async ({ page, errors }) => {
  await open(page, "rnn.html#ic-yapi/ri-signals");
  const time = page.getByRole("slider", { name: "Isı haritası anı" });
  const neuron = page.getByRole("slider", { name: "Isı haritası nöronu" });
  await time.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ri-time input")).toHaveAttribute("aria-valuetext", "0,02 s");
  await neuron.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ri-neuron")).toContainText("Nöron 2");
  await expect(page.locator("#ri-signals .ri-heat-value").first()).toHaveText(/^-?\d+,\d+$/);
  await expect(page.locator(".ri-signal-controls [role=status]")).toContainText("Gizli durum h");
  const guide = page.getByRole("button", { name: "Tepe öncesinde unutma kapısını oku" });
  await guide.focus();
  await page.keyboard.press("Enter");
  await expect(neuron).toHaveValue("1");
  const reading = await page.locator("#ri-forget-result").textContent();
  expect(reading).toContain(await time.getAttribute("aria-valuetext"));
  expect(reading).toMatch(/anında 0,\d{5}, simülasyon tepesinde 0,\d{5}/);
  void errors;
});

test("the Attention context map can select a sentence by number", async ({ page, errors }) => {
  await open(page, "attention.html#anlamlar");
  const field = page.getByRole("spinbutton", { name: "Cümle numarası" });
  await field.fill("3");
  await field.press("Enter");
  await expect(page.getByText(/Seçilen cümle \(3 \/ /)).toBeVisible();
  await expect(field).toBeFocused();
  void errors;
});

test("the CNN digit probabilities use one chart control instead of a tab stop for each bar", async ({ page, errors }) => {
  await open(page, "cnn.html#cikarim");
  await page.locator("#test-samples > button").first().click();
  const chart = page.locator("#prob-chart");
  await expect(chart.locator(".bar-row")).toHaveCount(10);
  await expect(chart.locator(".bar-row[tabindex]")).toHaveCount(0);
  await chart.locator(".plot-reader summary").focus();
  await page.keyboard.press("Enter");
  const sample = chart.getByRole("slider", { name: /Örnek/ });
  await sample.focus();
  await page.keyboard.press("End");
  await expect(sample).toHaveValue("9");
  await expect(sample).toHaveAttribute("aria-valuetext", /9 · .*%/);
  void errors;
});
