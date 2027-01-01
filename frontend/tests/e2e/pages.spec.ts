import { expect, test, type Page } from "@playwright/test";

const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
const panel = (page: Page) =>
  page.getByRole("region", { name: "Hasil pemeriksaan" });
const budget = (page: Page) => page.getByLabel("Anggaran maksimal (rupiah)");
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function pick(page: Page, label: string, item: string) {
  await button(page, `Pilih ${label}`).click();
  await button(page, `Pilih ${item}`).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test.describe("mode fixture", () => {
  test.use({ baseURL: "http://localhost:4174" });

  test("Home menuju katalog kategori lalu Builder dengan dialog terbuka", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText("MODE DEMO / DATA SINTETIS")).toBeVisible();
    await page.getByRole("link", { name: /Motherboard/ }).click();
    await expect(page).toHaveURL(/\/catalog\?category=MB$/);
    await expect(page.getByText("2 komponen", { exact: true })).toBeVisible();

    await button(page, "Detail spesifikasi Demo Motherboard AM4").click();
    const link = page.getByRole("link", {
      name: "Pilih Motherboard di Rakit PC",
    });
    // Aksi utama terlihat tanpa menggulir isi dialog.
    await expect(link).toBeInViewport({ ratio: 1 });
    await link.click();
    await expect(
      page.getByRole("dialog", { name: "Pilih Motherboard" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/builder$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  });

  test("katalog: cari, filter, halaman, dan tombol kembali", async ({
    page,
  }) => {
    await page.goto("/catalog");
    await expect(page.getByText("13 komponen, halaman 1")).toBeVisible();
    await button(page, "Berikutnya").click();
    await expect(page.getByText("13 komponen, halaman 2")).toBeFocused();
    await expect(page.getByRole("listitem").getByRole("heading")).toHaveCount(
      1,
    );

    await page.getByLabel("Kategori").selectOption("CPU");
    await expect(page).toHaveURL(/\/catalog\?category=CPU$/);
    await page.getByLabel("Cari nama, merek, atau SKU").fill("am5");
    await expect(page.getByText("1 komponen", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/category=CPU&q=am5$/);
    expect(await overflow(page)).toBe(0);

    await page.getByLabel("Cari nama, merek, atau SKU").fill("zzz");
    await button(page, "Hapus filter").click();
    await expect(page.getByText("13 komponen, halaman 1")).toBeVisible();
    await expect(page.getByLabel("Cari nama, merek, atau SKU")).toHaveValue("");
    await page.goBack();
    await expect(page.getByLabel("Kategori")).toHaveValue("CPU");
  });

  test("Builder mengikuti skenario demo dari PARTIAL sampai reset", async ({
    page,
  }) => {
    await page.goto("/builder");
    await budget(page).fill("1.5");
    await button(page, "Terapkan").click();
    await expect(budget(page)).toBeFocused();
    await expect(budget(page)).toHaveAttribute("aria-invalid", "true");
    await expect(panel(page)).toContainText("Belum dihitung");

    await budget(page).fill("10000000");
    await budget(page).press("Enter");
    await expect(panel(page)).toContainText("13 dari 13");
    await pick(page, "Processor", "Demo CPU AM5");
    await expect(panel(page)).toContainText("9 dari 13");
    await pick(page, "Power Supply", "Demo PSU 450 W");
    await expect(panel(page)).toContainText("Konfigurasi tervalidasi");

    await budget(page).fill("9000000");
    await budget(page).press("Enter");
    await expect(panel(page)).toContainText("C13:");
    await expect(page.getByText("2 dari 8 dipilih")).toBeVisible();
    expect(await overflow(page)).toBe(0);

    await budget(page).fill("10000000");
    await budget(page).press("Enter");
    await expect(panel(page)).toContainText("Konfigurasi tervalidasi");
    await button(page, "Hapus Processor").click();
    await expect(button(page, "Pilih Processor")).toBeFocused();
    await expect(panel(page)).toContainText("12 dari 13");

    await button(page, "Reset pilihan").click();
    await expect(button(page, "Batal")).toBeFocused();
    await button(page, "Hapus semua pilihan").click();
    await expect(page.getByText("0 dari 8 dipilih")).toBeVisible();
    await expect(panel(page)).toContainText("13 dari 13");
    await expect(budget(page)).toHaveValue("10.000.000");
    // Tombol Reset kini nonaktif, jadi fokus kembali ke judul halaman.
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  });

  test("komponen dapat dipilih hanya dengan keyboard", async ({ page }) => {
    await page.goto("/builder");
    const trigger = button(page, "Pilih Processor");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Pilih Processor" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press("Enter");
    const choose = button(page, "Pilih Demo CPU AM5");
    await expect(choose).toBeVisible();
    for (let i = 0; i < 6; i++) {
      if (await choose.evaluate((el) => el === document.activeElement)) break;
      await page.keyboard.press("Tab");
    }
    await expect(choose).toBeFocused();
    await expect(choose).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(button(page, "Ganti Processor")).toBeFocused();
  });
});

test.describe("mode HTTP tanpa backend", () => {
  for (const path of ["/catalog", "/builder"]) {
    test(`${path} menampilkan error, bukan data fixture`, async ({ page }) => {
      const requests: string[] = [];
      await page.route("**/api/v1/**", (route) => {
        requests.push(new URL(route.request().url()).pathname);
        return route.abort("connectionrefused");
      });
      await page.goto(path);
      const alert = page.getByRole("alert");
      await expect(alert).toBeVisible({ timeout: 15_000 });
      await expect(
        alert.getByRole("button", { name: "Coba lagi" }),
      ).toBeVisible();
      await expect(page.getByText("MODE DEMO")).toHaveCount(0);
      await expect(page.getByText(/DEMO-|Demo CPU/)).toHaveCount(0);
      expect(new Set(requests)).toEqual(new Set(["/api/v1/catalog/versions"]));
      const before = requests.length;
      await alert.getByRole("button", { name: "Coba lagi" }).click();
      await expect.poll(() => requests.length).toBeGreaterThan(before);
    });
  }
});
