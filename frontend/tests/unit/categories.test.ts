import { expect, test } from "vitest";
import {
  CATEGORY_VIEW,
  describeSpecs,
} from "../../src/components/catalog/categories";
import fixture from "../../src/mocks/mock-data.json";
import { CATEGORIES, type Category } from "../../src/types/component";

test("registri mencakup semua atribut katalog dengan label dan nilai terbaca", () => {
  const items = fixture.components.items;
  expect(new Set(items.map(({ category }) => category)).size).toBe(8);
  for (const { category, specs } of items) {
    const rows = describeSpecs(category as Category, specs);
    expect(rows).toHaveLength(Object.keys(specs).length);
    for (const { label, value } of rows) {
      expect(Object.keys(specs)).not.toContain(label);
      expect(value).not.toMatch(/Tidak tersedia|object Object|undefined/);
    }
  }
});

test("bentuk bersarang dan satuan", () => {
  const rows = describeSpecs("MB", {
    max_ram_gb: 1024,
    storage_support: [{ interface: "NVMe", form_factors: ["M.2 2280"] }],
    required_connectors: { ATX24: 1, EPS8: 2 },
  });
  const value = (label: string) => rows.find((r) => r.label === label)?.value;
  expect(value("RAM maksimal")).toBe("1.024 GB");
  expect(value("Dukungan storage")).toBe("NVMe (M.2 2280)");
  expect(value("Konektor daya yang dibutuhkan")).toBe("ATX24 × 1, EPS8 × 2");
  expect(value("Socket")).toBe("Tidak tersedia");
});

test("nilai tak terduga tidak membuat halaman gagal dan nol tidak dianggap kosong", () => {
  for (const category of CATEGORIES)
    for (const value of [null, "", [], {}, [null], { a: null }, true]) {
      const key = CATEGORY_VIEW[category].specs[0]?.key ?? "";
      expect(describeSpecs(category, { [key]: value })[0]?.value).toContain(
        "Tidak tersedia",
      );
    }
  expect(describeSpecs("CPU", { power_w: 0, baru: "x" })).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ label: "Daya", value: "0 W" }),
      expect.objectContaining({ label: "baru", value: "x" }),
    ]),
  );
});
