import { expect, open, overflows, test } from "./fixtures";

test("lesson motion · perceptron rewinds an update and compares two learning rates", async ({ page, errors }) => {
  await open(page, "perceptron.html#teori/p-rule");
  const demo = page.locator("#p-rule");
  await demo.locator("#p-loss-bridge summary").click();
  await expect(demo.locator("#p-loss-bridge p")).toContainText("Doğru sınıfa daha yüksek olasılık");
  await expect(demo.locator("#p-loss-bridge .katex-error")).toHaveCount(0);
  const next = demo.getByRole("button", { name: "Sonraki örnek" });
  const prev = demo.getByRole("button", { name: "Önceki örnek" });
  await next.click();
  await expect(demo.locator(".pc-calc")).toContainText("tahmin 1 → 0");
  await prev.click();
  await expect(prev).toBeDisabled();
  await demo.getByRole("slider", { name: "η" }).fill("0.05");
  await next.click();
  await expect(demo.locator(".pc-calc")).toContainText("tahmin 1 → 1");
  await demo.getByRole("button", { name: "Epoch'u bitir" }).click();
  const after = await demo.locator(".pc-msg").textContent();
  await prev.click();
  await expect(demo.locator(".pc-msg")).toContainText("Epoch 1");
  await next.click();
  await expect(demo.locator(".pc-msg")).toHaveText(after!);
  void errors;
});

test("lesson motion · XOR keeps the current point, truth-table row and gate values together", async ({ page, errors }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await open(page, "perceptron.html#teori/p-xor");
  const demo = page.locator("#p-xor");
  await demo.getByRole("button", { name: "İki katman", exact: true }).click();
  const selected = demo.locator("tr.current td");
  const controls = demo.locator("#p-xor-steps");
  await expect(selected).toHaveText(["0", "0", "0", "1", "0", "0 ✓"]);
  await controls.locator(".step-next").click();
  await expect(selected).toHaveText(["0", "1", "1", "1", "1", "1 ✓"]);
  await expect(demo.locator(".pc-msg")).toContainText("(0, 1) → OR = 1, NAND = 1 → AND = 1");
  const first = demo.locator("tbody tr").first();
  await controls.locator(".step-play").click();
  await first.focus();
  await expect(selected).toHaveText(["1", "0", "1", "1", "1", "1 ✓"], { timeout: 8000 });
  await expect(first).toBeFocused();
  await first.press("Enter");
  await expect(first).toHaveAttribute("aria-current", "true");
  await expect(controls).toHaveAttribute("data-playing", "false");
  await controls.locator(".step-play").press("End");
  await expect(selected).toHaveText(["1", "1", "1", "0", "0", "0 ✓"]);
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(demo.locator(".pc-msg")).toContainText("Both inputs are 1");
  expect(await overflows(page)).toBe(false);
  void errors;
});

test("lesson motion · backpropagation follows both hidden paths and previews the update without committing it", async ({
  page,
  errors,
}) => {
  await open(page, "mlp.html#teori/ml-backprop");
  const demo = page.locator("#ml-backprop");
  const player = demo.locator("#ml-bp-steps");
  const play = player.locator(".step-play");
  const weight = demo.locator(".ml-bp-table tbody tr").first().locator("td").nth(1);
  await expect(weight).toHaveText("0,600");
  await play.click();
  await expect(demo.locator('[data-flow="forward"]')).toHaveCount(4, { timeout: 12000 });
  await play.click();
  await expect(player).toHaveAttribute("data-playing", "false");
  await play.press("End");
  const comparison = demo.locator("#ml-bp-comparison");
  await expect(comparison).toContainText("0,460 → 0,354");
  await expect(comparison).toContainText("0,710 → 0,748");
  await expect(weight).toHaveText("0,600");
  await player.locator(".step-prev").click();
  await expect(demo.locator('[data-flow="backward"]')).toHaveCount(4);
  await play.press("ArrowLeft");
  await play.press("ArrowLeft");
  await expect(demo.locator('[data-flow="backward"]')).toHaveCount(2);
  await play.press("End");
  await demo.getByRole("button", { name: "Uygula ve yeni tur" }).click();
  await expect(weight).toHaveText("0,637");
  await expect(comparison).toBeHidden();
  await demo.getByRole("button", { name: "İlk ağırlıklara dön" }).click();
  await expect(weight).toHaveText("0,600");
  void errors;
});

test("lesson motion · convolution accumulates the selected patch and adds bias once", async ({ page, errors }) => {
  await page.setViewportSize({ width: 375, height: 810 });
  await open(page, "cnn.html#teori/t-conv-products");
  const steps = page.locator("#t-conv-steps");
  const readout = page.locator("#t-conv-step-value");
  await expect(steps).toBeVisible();
  await expect(steps.locator(".step-count")).toContainText("1 / 26");
  await steps.locator(".step-next").click();
  await expect(readout).toContainText("Konum (1, 2)");
  await steps.locator(".step-play").press("End");
  const total = (await page.locator("#t-conv-calc strong").innerText()).replace("= ", "");
  await expect(readout).toContainText("25 çarpımın toplamı + bias");
  await expect(readout).toContainText(`≈ ${total}`);
  await page.locator("#t-conv-kernel-select").selectOption("sobelX");
  await expect(steps.locator(".step-count")).toContainText("1 / 10");
  await steps.locator(".step-play").press("End");
  await expect(readout).toContainText("9 çarpımın toplamı + bias");
  await page.locator("#t-conv-out").press("ArrowRight");
  await expect(readout).toContainText("Konum (1, 1)");
  await page.locator('#lang-switch [data-lang="en"]').click();
  await expect(readout).toContainText("Running sum");
  expect(await overflows(page)).toBe(false);
  void errors;
});
