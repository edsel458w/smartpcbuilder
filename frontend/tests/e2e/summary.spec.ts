import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const fixture = JSON.parse(
  readFileSync(
    new URL("../../src/mocks/mock-data.json", import.meta.url),
    "utf8",
  ),
) as {
  components: { version: string; items: { category: string; sku: string }[] };
  scenarios: { scenario_id: string; response: Record<string, unknown> }[];
};
const response = (id: string) =>
  fixture.scenarios.find((item) => item.scenario_id === id)?.response;

const costs = (page: Page) =>
  page.getByRole("region", { name: "Biaya dan daya" });
const validated = (page: Page) => page.getByText("Konfigurasi tervalidasi");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
function watchWrites(page: Page) {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.url());
  });
  return writes;
}

/** Backend tiruan; run yang dijawab boleh berbeda dari rekamannya. */
async function serve(page: Page, run: unknown, status = 200) {
  await page.route("**/api/v1/**", (route) => {
    const url = new URL(route.request().url());
    if (!url.pathname.endsWith("/components"))
      return route.fulfill({ status, json: run });
    const category = url.searchParams.get("category");
    const items = fixture.components.items.filter(
      (item) =>
        item.category === category &&
        item.sku === (url.searchParams.get("q") ?? ""),
    );
    return route.fulfill({
      json: {
        version: fixture.components.version,
        items,
        page: 1,
        limit: 100,
        total: items.length,
      },
    });
  });
}

test.describe("ringkasan pada mode fixture", () => {
  test.use({ baseURL: "http://localhost:4174" });

  test("dari Builder ke ringkasan, rencana, lalu kembali tanpa kehilangan rakitan", async ({
    page,
  }) => {
    await page.goto("/builder");
    const budget = page.getByLabel("Anggaran maksimal (rupiah)");
    await budget.fill("10000000");
    await budget.press("Enter");
    for (const [label, item] of [
      ["Processor", "Demo CPU AM5"],
      ["Power Supply", "Demo PSU 450 W"],
    ]) {
      await button(page, `Pilih ${label}`).click();
      await button(page, `Pilih ${item}`).click();
      await expect(page.getByRole("dialog")).toBeHidden();
    }
    await page.getByRole("link", { name: "Lihat ringkasan" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await expect(validated(page)).toBeVisible();
    await expect(page.getByText("Run aktif", { exact: true })).toBeVisible();
    await expect(page.getByText(/MODE DEMO/)).toBeVisible();
    await expect(costs(page)).toContainText("Total hargaRp9.600.000");
    await expect(costs(page)).toContainText("Sisa anggaranRp400.000");
    await expect(costs(page)).toContainText("Estimasi kebutuhan PSU294W");
    await expect(costs(page)).toContainText("Rating PSU terpilih450 W");
    await expect(costs(page)).toContainText("Aturan lulus13 dari 13");
    await expect(
      page.getByRole("table", { name: "Komponen per kategori" }),
    ).toContainText("Demo Motherboard AM5");
    expect(await overflow(page)).toBe(0);

    await page
      .getByRole("link", { name: "Buka rencana di CP Visualizer" })
      .click();
    await expect(
      page.getByRole("tab", { name: "Rencana parsial" }),
    ).toHaveAttribute("aria-selected", "true");
    await page.goBack();
    await page.getByRole("link", { name: "Ubah build" }).click();
    await expect(page.getByText("2 dari 8 dipilih")).toBeVisible();
  });

  test("run historis PARTIAL dan CONFLICT tanpa klaim final", async ({
    page,
  }) => {
    await page.goto("/summary?runId=demo-r1");
    await expect(page.getByText("Ringkasan sementara")).toBeVisible();
    await expect(costs(page)).toContainText("Kategori belum final1 dari 8");
    // Nominal terpanjang harus tetap di dalam kartunya.
    expect(
      await costs(page)
        .locator("p")
        .evaluateAll((items) =>
          items.every((item) => item.scrollWidth <= item.clientWidth),
        ),
    ).toBe(true);
    await page.goto("/summary?runId=demo-r3");
    await expect(page.getByRole("alert")).toContainText("C13:");
    await expect(costs(page)).toContainText("Batas bawah biaya");
    await expect(costs(page)).not.toContainText("Total harga");
    await expect(validated(page)).toHaveCount(0);
    expect(await overflow(page)).toBe(0);
  });
});

test.describe("ringkasan pada mode HTTP", () => {
  test("COMPLETE dari respons backend tanpa POST dan tanpa label demo", async ({
    page,
  }) => {
    const writes = watchWrites(page);
    await serve(page, response("demo-r2"));
    await page.goto("/summary?runId=demo-r2");
    await expect(costs(page)).toContainText("Total hargaRp9.600.000");
    await expect(costs(page)).toContainText("Rating PSU terpilih450 W");
    await expect(page.getByText("MODE DEMO")).toHaveCount(0);
    expect(writes).toEqual([]);
  });

  test("COMPLETE tanpa 13 PASS ditolak, bukan ditampilkan tervalidasi", async ({
    page,
  }) => {
    const run = structuredClone(response("demo-r2")) as {
      constraints: { state: string }[];
    };
    for (const item of run.constraints.slice(0, 1)) item.state = "UNKNOWN";
    await serve(page, run);
    await page.goto("/summary?runId=demo-r2");
    await expect(page.getByText("Run gagal dimuat")).toBeVisible();
    await expect(validated(page)).toHaveCount(0);
    await expect(costs(page)).toHaveCount(0);
  });

  for (const [id, title] of [
    ["demo-d1", "Data tidak lengkap"],
    ["demo-d2", "Konflik rencana"],
  ] as const)
    test(`${title} tampil dengan alasannya`, async ({ page }) => {
      await serve(page, response(id));
      await page.goto(`/summary?runId=${id}`);
      await expect(page.getByRole("alert")).toContainText(title);
      await expect(costs(page)).not.toContainText("Total harga");
      await expect(validated(page)).toHaveCount(0);
      expect(await overflow(page)).toBe(0);
    });

  test("run 404 tidak diganti data fixture", async ({ page }) => {
    await serve(page, {}, 404);
    await page.goto("/summary?runId=demo-r2");
    await expect(page.getByText("Run tidak ditemukan")).toBeVisible();
    await expect(page.getByText("DEMO-P2")).toHaveCount(0);
  });
});
