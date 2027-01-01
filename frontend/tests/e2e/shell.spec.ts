import { expect, test } from "@playwright/test";

const PATHS = [
  "/",
  "/builder",
  "/visualizer",
  "/summary",
  "/catalog",
  "/tidak-ada",
];

for (const path of PATHS) {
  test(`${path} dapat dibuka langsung tanpa overflow horizontal`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("skip link menjadi fokus pertama dan menuju konten", async ({ page }) => {
  await page.goto("/");
  // React merender setelah event load; Tab sebelum itu tidak menemukan tautannya.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Lewati ke konten" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("navigasi memindahkan fokus ke judul dan memperbarui title", async ({
  page,
}, info) => {
  await page.goto("/");
  if (info.project.name.startsWith("mobile")) {
    await page.getByRole("button", { name: "Buka menu" }).click();
  }
  await page
    .getByRole("navigation", { name: "Navigasi utama" })
    .getByRole("link", { name: "Katalog" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Katalog komponen" }),
  ).toBeFocused();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveTitle("Katalog komponen · Smart PC Builder");
});

test("menu mobile dapat ditutup dengan Escape, klik luar, dan tombol kembali", async ({
  page,
}, info) => {
  test.skip(
    !info.project.name.startsWith("mobile"),
    "Menu hanya ada pada layar sempit.",
  );
  await page.goto("/");
  await page.goto("/summary");
  const trigger = page.getByRole("button", { name: "Buka menu" });
  const drawer = page.getByRole("dialog", { name: "Menu" });

  await trigger.click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(drawer).toBeVisible();
  await page.mouse.click(10, 400);
  await expect(drawer).toBeHidden();

  await page.getByRole("link", { name: "Buka Rakit PC" }).click();
  await trigger.click();
  await expect(drawer).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { level: 1, name: "Ringkasan" }),
  ).toBeVisible();
  await expect(drawer).toBeHidden();
});
