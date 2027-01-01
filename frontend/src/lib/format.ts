const number = new Intl.NumberFormat("id-ID");
const percent = new Intl.NumberFormat("id-ID", {
  style: "percent",
  maximumFractionDigits: 2,
});
const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "long" });

export const formatNumber = (value: number) => number.format(value);
export const formatIdr = (value: number) => `Rp${number.format(value)}`;
/** `value` sudah dalam persen, misalnya 27.27. */
export const formatPercent = (value: number) => percent.format(value / 100);
export const formatDate = (iso: string) => date.format(new Date(iso));

type ParsedBudget = { value: number } | { error: string };

/**
 * Baca anggaran yang diketik atau ditempel. Hanya digit polos atau titik pemisah ribuan yang
 * lengkap yang diterima, sehingga "1.5" dan "10,5" ditolak alih-alih ditebak.
 */
export function parseBudget(text: string): ParsedBudget {
  const input = text.trim().replace(/^Rp\s*/i, "");
  if (input === "") return { error: "Masukkan anggaran." };
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(input)) {
    return {
      error: "Tulis angka bulat positif tanpa desimal, misalnya 10.000.000.",
    };
  }
  const value = Number(input.replaceAll(".", ""));
  if (value === 0) return { error: "Anggaran harus lebih dari nol." };
  if (!Number.isSafeInteger(value)) return { error: "Anggaran terlalu besar." };
  return { value };
}
