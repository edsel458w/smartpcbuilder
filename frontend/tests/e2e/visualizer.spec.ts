import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

interface TraceItem {
  seq: number;
  after_count: number | null;
}
interface Scenario {
  scenario_id: string;
  response: Record<string, unknown>;
  events: TraceItem[];
}
const { scenarios } = JSON.parse(
  readFileSync(
    new URL("../../src/mocks/mock-data.json", import.meta.url),
    "utf8",
  ),
) as { scenarios: Scenario[] };
const scenario = (id: string) => {
  const found = scenarios.find((item) => item.scenario_id === id);
  if (!found) throw new Error(`Skenario ${id} tidak ada`);
  return found;
};

const replay = (page: Page) => page.getByRole("region", { name: "Replay" });
const detail = (page: Page) => page.getByRole("region", { name: "Detail" });
const info = (page: Page) =>
  page.getByRole("region", { name: "Informasi run" });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const nodes = (page: Page) => page.locator(".react-flow__node");
const edges = (page: Page) => page.locator(".react-flow__edge");
const view = (page: Page) =>
  page
    .locator(".react-flow__viewport")
    .evaluate((element) => getComputedStyle(element).transform);
const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
/** Semua permintaan yang bukan GET; replay tidak boleh membuatnya. */
function watchWrites(page: Page) {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") writes.push(request.url());
  });
  return writes;
}

test.describe("visualizer pada mode fixture", () => {
  test.use({ baseURL: "http://localhost:4174" });

  test("dari Builder ke replay AM5 13, 12, 9, lalu kembali dengan rakitan utuh", async ({
    page,
  }) => {
    await page.goto("/builder");
    const budget = page.getByLabel("Anggaran maksimal (rupiah)");
    await budget.fill("10000000");
    await budget.press("Enter");
    await button(page, "Pilih Processor").click();
    await button(page, "Pilih Demo CPU AM5").click();
    await page.getByRole("link", { name: "Lihat proses CP" }).click();

    await expect(info(page)).toContainText("Run aktif");
    await expect(page.getByText("MODE DEMO / DATA SINTETIS")).toBeVisible();
    await expect(replay(page)).toContainText("9 kandidat tersisa");
    await expect(edges(page)).toHaveCount(34);
    await button(page, "Reset").click();
    await expect(replay(page)).toContainText("13 kandidat tersisa");
    await button(page, "Berikutnya").click();
    await expect(replay(page)).toContainText("12 kandidat tersisa");
    // Garis tetap tergambar setelah event mengganti isi node.
    await expect(edges(page)).toHaveCount(34);
    await page.getByLabel("Kecepatan").selectOption("4");
    await button(page, "Putar").click();
    await expect(replay(page)).toContainText("Event 8 dari 8");
    await expect(replay(page)).toContainText("9 kandidat tersisa");
    expect(await overflow(page)).toBe(0);

    await page.getByRole("link", { name: "Kembali ke Rakit PC" }).click();
    await expect(page.getByText("1 dari 8 dipilih")).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Hasil pemeriksaan" }),
    ).toContainText("9 dari 13");
  });

  test("plan COMPLETE: 15 operator, 75 link, PAD lewat keyboard, dan tabel", async ({
    page,
  }) => {
    await page.goto("/visualizer?runId=demo-r2&tab=plan");
    await expect(nodes(page)).toHaveCount(15);
    await expect(edges(page)).toHaveCount(75);
    await page.getByRole("button", { name: /^PrepareBoard/ }).focus();
    await page.keyboard.press("Enter");
    await expect(detail(page)).toContainText("boardReady");
    await expect(detail(page)).toContainText("boardPending");
    await expect(edges(page)).toHaveCount(75);

    await button(page, "Tampilkan tabel").click();
    await expect(
      page
        .getByRole("table", { name: "Ordering dan causal link" })
        .getByRole("row"),
    ).toHaveCount(76);
    expect(await overflow(page)).toBe(0);
  });

  test("zoom, geser lewat keyboard dan seret, lalu sesuaikan tampilan", async ({
    page,
  }) => {
    await page.goto("/visualizer?runId=demo-r1");
    await expect(edges(page)).toHaveCount(34);
    await button(page, "Sesuaikan tampilan").click();
    const canvas = page.locator(".react-flow");
    for (const category of ["CPU", "RAM", "PSU", "GPU", "C11"]) {
      await expect(
        page.locator(`.react-flow__node[data-id="${category}"]`),
      ).toBeInViewport();
      const [inner, outer] = await Promise.all([
        page.locator(`[data-id="${category}"]`).first().boundingBox(),
        canvas.boundingBox(),
      ]);
      if (!inner || !outer) throw new Error("graph tidak tampil");
      expect(inner.x).toBeGreaterThanOrEqual(outer.x);
      expect(inner.x + inner.width).toBeLessThanOrEqual(outer.x + outer.width);
    }
    const fitted = await view(page);
    await button(page, "Perbesar").click();
    await expect.poll(() => view(page)).not.toBe(fitted);
    await button(page, "Sesuaikan tampilan").click();
    await expect.poll(() => view(page)).toBe(fitted);
    await page.getByRole("group", { name: /^Graph domain/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => view(page)).not.toBe(fitted);
    await button(page, "Sesuaikan tampilan").click();
    await expect.poll(() => view(page)).toBe(fitted);

    // Posisi replay tidak menggeser tampilan maupun node.
    const place = () =>
      nodes(page).evaluateAll((all) =>
        all.map((node) => (node as HTMLElement).style.transform),
      );
    const before = await place();
    await button(page, "Reset").click();
    await expect(replay(page)).toContainText("Event 1 dari 8");
    expect(await place()).toEqual(before);
    expect(await view(page)).toBe(fitted);

    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    if (!box) throw new Error("graph tidak tampil");
    await page.mouse.move(box.x + 12, box.y + 12);
    await page.mouse.down();
    await page.mouse.move(box.x + 80, box.y + 40, { steps: 4 });
    await page.mouse.up();
    await expect.poll(() => view(page)).not.toBe(fitted);
  });
});

/** Backend tiruan dengan rekaman; halaman event mengikuti offset dan limit kecil. */
async function serve(
  page: Page,
  change: (events: TraceItem[], id: string) => TraceItem[] = (events) => events,
) {
  await page.route("**/api/v1/cp/runs/**", (route) => {
    const url = new URL(route.request().url());
    // /api/v1/cp/runs/{id}[/events]
    const runId = url.pathname.split("/")[5] ?? "";
    const found = scenario(runId);
    if (!url.pathname.endsWith("/events"))
      return route.fulfill({ json: found.response });
    const offset = Number(url.searchParams.get("offset"));
    const limit = Number(url.searchParams.get("limit"));
    return route.fulfill({
      json: {
        run_id: runId,
        offset,
        limit,
        total: found.events.length,
        items: change(found.events, runId).slice(offset, offset + 5),
      },
    });
  });
}

test.describe("visualizer pada mode HTTP", () => {
  test("PLAN_CONFLICT dengan log bertahap tampil apa adanya", async ({
    page,
  }) => {
    const writes = watchWrites(page);
    await serve(page);
    await page.goto("/visualizer?runId=demo-d2&tab=plan");
    await expect(info(page)).toContainText("Konflik rencana");
    await expect(nodes(page)).toHaveCount(14);
    await expect(edges(page)).toHaveCount(69);
    await expect(page.getByText("Tidak valid, belum lengkap")).toBeVisible();
    await expect(replay(page)).toContainText("Event 37 dari 37");
    await button(page, "Reset").click();
    await expect(
      page.getByText("Belum ada rencana pada event ini"),
    ).toBeVisible();
    await expect(page.getByText("MODE DEMO")).toHaveCount(0);
    expect(writes).toEqual([]);
    expect(await overflow(page)).toBe(0);
  });

  test("DATA_INCOMPLETE tidak mengklaim hasil", async ({ page }) => {
    await serve(page);
    await page.goto("/visualizer?runId=demo-d1");
    await expect(info(page)).toContainText("Data tidak lengkap");
    await expect(page.getByText("Belum diperiksa").first()).toBeVisible();
    await page.getByRole("tab", { name: "Rencana parsial" }).click();
    await expect(page.getByText("Rencana tidak tersedia")).toBeVisible();
  });

  for (const [name, message, change] of [
    [
      "tidak konsisten",
      "Event 3: tercatat 2 → 0",
      (events: TraceItem[]) =>
        events.map((e) => (e.seq === 3 ? { ...e, after_count: 0 } : e)),
    ],
    [
      "terpotong",
      "Log memuat 7 event, sedangkan run mencatat 8",
      (events: TraceItem[]) => events.slice(0, 7),
    ],
  ] as const) {
    test(`log ${name} menghentikan replay, tabel tetap terbaca`, async ({
      page,
    }) => {
      await serve(page, change);
      await page.goto("/visualizer?runId=demo-r1");
      await expect(
        page.getByText("Data trace tidak lengkap atau tidak konsisten"),
      ).toBeVisible();
      await expect(page.getByText(message)).toBeVisible();
      await expect(replay(page)).toHaveCount(0);
      await expect(
        page.getByRole("table", { name: "Log event" }).getByRole("row"),
      ).toHaveCount(name === "terpotong" ? 8 : 9);
      await expect(edges(page)).toHaveCount(34);
      expect(await overflow(page)).toBe(0);
    });
  }

  test("backend gagal menampilkan error tanpa beralih ke fixture", async ({
    page,
  }) => {
    await page.route("**/api/v1/**", (route) =>
      route.fulfill({ status: 404, json: {} }),
    );
    await page.goto("/visualizer?runId=demo-r1");
    await expect(page.getByText("Run tidak ditemukan")).toBeVisible();
    await expect(page.getByText("DEMO-P2")).toHaveCount(0);
    await expect(page.getByText("MODE DEMO")).toHaveCount(0);
  });
});

test("React Flow hanya diunduh saat graph ditampilkan", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (request) => scripts.push(request.url()));
  await serve(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(scripts.filter((url) => /FlowCanvas|BuilderPage/.test(url))).toEqual(
    [],
  );
  await page.goto("/visualizer?runId=demo-r1&tab=plan");
  await expect(page.getByText("Rencana belum lengkap")).toBeVisible();
  expect(scripts.filter((url) => url.includes("FlowCanvas"))).toEqual([]);
  await page.getByRole("tab", { name: "Domain dan constraint" }).click();
  await expect(edges(page)).toHaveCount(34);
  expect(scripts.some((url) => url.includes("FlowCanvas"))).toBe(true);
});
