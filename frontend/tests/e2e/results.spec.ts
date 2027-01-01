import { readFileSync } from "node:fs";
import { expect, test, type Page, type Route } from "@playwright/test";

interface Scenario {
  scenario_id: string;
  response: Record<string, unknown> & { run_id: string };
  events: unknown[];
}
const fixture = JSON.parse(
  readFileSync(
    new URL("../../src/mocks/mock-data.json", import.meta.url),
    "utf8",
  ),
) as {
  catalog_versions: unknown;
  components: { version: string; items: { category: string; sku: string }[] };
  scenarios: Scenario[];
};
const scenario = (id: string) => {
  const found = fixture.scenarios.find((item) => item.scenario_id === id);
  if (!found) throw new Error(`Skenario ${id} tidak ada`);
  return found;
};

const panel = (page: Page) =>
  page.getByRole("region", { name: "Hasil pemeriksaan" });
const budget = (page: Page) => page.getByLabel("Anggaran maksimal (rupiah)");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const rule = (page: Page, id: string) =>
  page
    .getByRole("list", { name: "Hasil constraint C01 sampai C13" })
    .getByRole("listitem")
    .filter({ hasText: id });
const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

async function apply(page: Page, value: string) {
  await budget(page).fill(value);
  await budget(page).press("Enter");
}
async function pick(page: Page, label: string, item: string) {
  await page
    .getByRole("button", { name: new RegExp(`^(Pilih|Ganti) ${label}$`) })
    .click();
  await button(page, `Pilih ${item}`).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test.describe("hasil CP pada mode fixture", () => {
  test.use({ baseURL: "http://localhost:4174" });

  test("PARTIAL, COMPLETE, lalu konflik C13 dan pemulihannya", async ({
    page,
  }) => {
    await page.goto("/builder");
    await apply(page, "10000000");
    await pick(page, "Processor", "Demo CPU AM5");
    await expect(panel(page)).toContainText(
      "Awal13Setelah pilihan12Setelah propagasi9",
    );
    await expect(panel(page)).toContainText("Reduksi oleh CP25%");
    await expect(
      page.getByText("C01: Socket AM4 tidak cocok dengan CPU AM5."),
    ).toBeVisible();

    await pick(page, "Power Supply", "Demo PSU 450 W");
    await expect(panel(page)).toContainText("Total finalRp9.600.000");
    await expect(panel(page)).toContainText("Sisa anggaranRp400.000");
    await expect(page.getByText("13 lulus", { exact: true })).toBeVisible();

    await apply(page, "9000000");
    await expect(rule(page, "C13")).toContainText("Gagal");
    await expect(panel(page)).toContainText("Total finalBelum final");
    await button(page, "Ubah anggaran").click();
    await expect(budget(page)).toBeFocused();
    await expect(budget(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByText("2 dari 8 dipilih")).toBeVisible();
    expect(await overflow(page)).toBe(0);
    await apply(page, "10000000");
    await expect(panel(page)).toContainText("Konfigurasi tervalidasi");
  });

  test("kandidat tereliminasi bisa dipilih, lalu konflik C01 diperbaiki manual", async ({
    page,
  }) => {
    await page.goto("/builder");
    await apply(page, "10000000");
    await pick(page, "Processor", "Demo CPU AM5");
    await expect(panel(page)).toContainText("9 dari 13");
    await button(page, "Pilih Motherboard").click();
    const choose = button(page, "Pilih Demo Motherboard AM4");
    await expect(choose).toHaveAccessibleDescription(/Tereliminasi C01:/);
    await choose.click();
    await expect(panel(page)).toContainText("C01:");
    await expect(page.getByText("Terlibat konflik")).toHaveCount(2);
    expect(await overflow(page)).toBe(0);

    await button(page, "Ubah Motherboard").click();
    await expect(
      page.getByRole("dialog", { name: "Pilih Motherboard" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, "Ubah Motherboard")).toBeFocused();
    await button(page, "Hapus Motherboard").click();
    await expect(panel(page)).toContainText("9 dari 13");
  });
});

/** Backend tiruan dengan respons rekaman; `run` menjawab setiap POST. */
async function mockBackend(
  page: Page,
  run: (route: Route, attempt: number) => Promise<void>,
) {
  let attempt = 0;
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/v1", "");
    if (path === "/catalog/versions")
      return route.fulfill({ json: fixture.catalog_versions });
    if (path === "/components") {
      const category = url.searchParams.get("category");
      const q = url.searchParams.get("q") ?? "";
      const items = fixture.components.items.filter(
        (item) =>
          (!category || item.category === category) && item.sku.includes(q),
      );
      return route.fulfill({
        json: {
          version: fixture.components.version,
          items,
          page: Number(url.searchParams.get("page") ?? 1),
          limit: Number(url.searchParams.get("limit") ?? 20),
          total: items.length,
        },
      });
    }
    if (path === "/cp/runs") return run(route, ++attempt);
    const { events } = scenario(path.split("/")[3]?.slice(4) ?? "");
    return route.fulfill({
      json: {
        run_id: path.split("/")[3],
        offset: 0,
        limit: Number(url.searchParams.get("limit")),
        total: events.length,
        items: events,
      },
    });
  });
}
/** Jawaban tercatat untuk input yang dikirim halaman. */
function answer(route: Route, id: string) {
  const input = route.request().postDataJSON() as { revision: number };
  return route.fulfill({
    json: {
      ...scenario(id).response,
      run_id: `run-${id}`,
      revision: input.revision,
      input,
      events_url: `/api/v1/cp/runs/run-${id}/events`,
    },
  });
}

test.describe("hasil CP pada mode HTTP", () => {
  for (const [id, label, text] of [
    ["demo-d1", "Data tidak lengkap", "13 belum dapat dipastikan"],
    ["demo-d2", "Konflik rencana", "13 lulus"],
  ] as const) {
    test(`${label} berasal dari respons backend`, async ({ page }) => {
      await mockBackend(page, (route) => answer(route, id));
      await page.goto("/builder");
      // Input skenario diagnostik: CPU AM5, ditambah PSU 450 W untuk demo-d2.
      await pick(page, "Processor", "Demo CPU AM5");
      if (id === "demo-d2") await pick(page, "Power Supply", "Demo PSU 450 W");
      await apply(page, "10000000");
      await expect(panel(page).getByRole("alert")).toContainText(label);
      await expect(page.getByText(text, { exact: true })).toBeVisible();
      await expect(panel(page)).toContainText("Total finalBelum final");
      await expect(page.getByText("MODE DEMO")).toHaveCount(0);
      expect(await overflow(page)).toBe(0);
    });
  }

  test("503 lalu Coba lagi; draft tetap ada tanpa beralih ke fixture", async ({
    page,
  }) => {
    await mockBackend(page, (route, attempt) =>
      attempt === 1
        ? route.fulfill({ status: 503, json: {} })
        : answer(route, "demo-r0"),
    );
    await page.goto("/builder");
    await apply(page, "10000000");
    await expect(panel(page).getByRole("alert")).toContainText(
      "Server sedang bermasalah",
    );
    await expect(budget(page)).toHaveValue("10.000.000");
    await button(page, "Coba lagi").click();
    await expect(panel(page)).toContainText("13 dari 13");
  });

  test("jawaban lama yang tiba terakhir tidak menimpa hasil terbaru", async ({
    page,
  }) => {
    let releaseFirst = () => {};
    const first = new Promise<void>((done) => (releaseFirst = done));
    let firstSettled = false;
    await mockBackend(page, async (route, attempt) => {
      if (attempt > 1) return answer(route, "demo-r1");
      await first;
      // Browser sudah membatalkan permintaan ini, jadi pengirimannya boleh gagal.
      await answer(route, "demo-r0").catch(() => undefined);
      firstSettled = true;
    });
    await page.goto("/builder");
    await apply(page, "10000000");
    await expect(panel(page)).toContainText("Menghitung constraint");
    await pick(page, "Processor", "Demo CPU AM5");
    await expect(panel(page)).toContainText("9 dari 13");
    releaseFirst();
    await expect.poll(() => firstSettled).toBe(true);
    await expect(panel(page)).toContainText("9 dari 13");
  });
});
