import { expect, test } from "vitest";
import { formatIdr, formatPercent, parseBudget } from "../../src/lib/format";

test.each([
  ["10000000", 10_000_000],
  ["10.000.000", 10_000_000],
  ["  Rp 9.000.000 ", 9_000_000],
  ["Rp500", 500],
])("anggaran %j dibaca sebagai %i", (text, value) => {
  expect(parseBudget(text)).toEqual({ value });
});

test.each([
  "",
  "   ",
  "0",
  "-1",
  "1.5",
  "10,5",
  "10.00.000",
  "1e7",
  "10 juta",
  "9007199254740993",
])("anggaran %j ditolak dengan pesan", (text) => {
  expect(parseBudget(text)).toEqual({ error: expect.any(String) });
});

test("rupiah ditulis tanpa desimal", () => {
  expect(formatIdr(10_000_000)).toBe("Rp10.000.000");
  expect(formatIdr(0)).toBe("Rp0");
});

test("persentase memakai format Indonesia", () => {
  expect(formatPercent(25)).toBe("25%");
  expect(formatPercent(27.27)).toBe("27,27%");
});
