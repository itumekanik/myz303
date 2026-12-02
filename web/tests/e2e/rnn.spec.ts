import { expect, open, overflows, test } from "./fixtures";

/**
 * Chapter 5, recurrent networks. The record is test record 17 (PGA 0.32 g); every number below is what
 * RNN_Earthquake.py gives in Python for the same record and weights (tests/unit/rnn.test.ts checks the
 * engine against it), so these tests also check that every browser computes what Python computes.
 */
test.describe("chapter 5: rnn", () => {
  test("earthquake: four trained networks on a record, the building, the memory and the damage alarm", async ({ page, errors }) => {
    await open(page, "rnn.html#deprem");
    await expect(page).toHaveTitle("RNN · Bölüm 5");
    await expect(page.locator("#tab-quake")).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#rq-record")).toContainText("Kayıt 17: PGA 0,32 g", { timeout: 30_000 });
    const table = page.locator("#rq-results table");
    await expect(table.locator("tbody tr")).toHaveCount(5);
    await expect(table.locator("tbody tr").first()).toContainText("Gerçek (Newmark)");
    await expect(page.locator("#rq-heat")).toBeVisible();
    // the yielding building has a permanent drift column
    await page.getByRole("button", { name: "Akan bina" }).click();
    await expect(table.locator("thead")).toContainText("Kalıcı ötelenme");
    await page.getByRole("button", { name: "Doğrusal bina" }).click();
    // a stiffness loss of 5 % sets the alarm off on this record
    await page.locator("#rq-alert").waitFor();
    await expect(page.locator("#rq-alert")).toContainText("alarm yok", { timeout: 30_000 });
    await page.getByRole("slider", { name: "Rijitlik kaybı (hasar)" }).fill("0.05");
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
    void errors;
  });

  test("training: a linear RNN trains in this browser and its eigenvalues give the period back", async ({ page, errors }) => {
    test.setTimeout(120_000);
    await open(page, "rnn.html#egitim");
    await expect(page.locator("#rt-start")).toHaveText("Eğitimi başlat");
    await page.getByRole("slider", { name: "Epoch" }).fill("30");
    await page.locator("#rt-start").click();
    await expect(page.locator("#rt-status")).toContainText("Epoch 30:", { timeout: 90_000 });
    // the period comes back within 2 % (0,59–0,61 s; the browsers round Math.exp a little differently)
    await expect(page.locator("#rt-eig-card")).toContainText(/Ağın W'sinden okunan: T = 0,(59|60|61)\d s/);
    await expect(page.locator("#rt-start")).toHaveText("Eğitime devam et");
    expect(await overflows(page)).toBe(false);
    void errors;
  });
});
