import {
  CircuitBoard,
  Cpu,
  Fan,
  Gpu,
  HardDrive,
  MemoryStick,
  PcCase,
  PlugZap,
  type LucideIcon,
} from "lucide-react";
import { formatNumber } from "../../lib/format";
import { CATEGORIES, type Category } from "../../types/component";

interface SpecField {
  key: string;
  label: string;
  unit?: string;
  /** Pengenal teknis; cukup di halaman detail. */
  detailOnly?: boolean;
}

interface CategoryView {
  label: string;
  /** Yang dibandingkan pada kategori ini; dipakai di kartu kategori. */
  summary: string;
  Icon: LucideIcon;
  /** Atribut docs/api-contract.md §5.1, berurutan dari yang paling sering dibandingkan. */
  specs: SpecField[];
}

/** Satu-satunya sumber label, ikon, dan atribut kategori. */
export const CATEGORY_VIEW: Record<Category, CategoryView> = {
  CPU: {
    label: "Processor",
    summary: "Socket dan daya",
    Icon: Cpu,
    specs: [
      { key: "socket", label: "Socket" },
      { key: "power_w", label: "Daya", unit: "W" },
      { key: "cpu_support_id", label: "ID dukungan CPU", detailOnly: true },
    ],
  },
  MB: {
    label: "Motherboard",
    summary: "Socket, RAM, dan ukuran",
    Icon: CircuitBoard,
    specs: [
      { key: "socket", label: "Socket" },
      { key: "ram_type", label: "Tipe RAM" },
      { key: "form_factor", label: "Form factor" },
      { key: "ram_slots", label: "Slot RAM" },
      { key: "max_ram_gb", label: "RAM maksimal", unit: "GB" },
      {
        key: "max_ram_per_module_gb",
        label: "RAM maksimal per modul",
        unit: "GB",
      },
      { key: "storage_support", label: "Dukungan storage" },
      { key: "required_connectors", label: "Konektor daya yang dibutuhkan" },
      { key: "bios_version", label: "Versi BIOS" },
      { key: "supported_cpu_ids", label: "ID CPU yang didukung" },
    ],
  },
  RAM: {
    label: "RAM",
    summary: "Tipe dan kapasitas",
    Icon: MemoryStick,
    specs: [
      { key: "ram_type", label: "Tipe" },
      { key: "capacity_gb", label: "Kapasitas total", unit: "GB" },
      { key: "module_count", label: "Jumlah modul" },
    ],
  },
  GPU: {
    label: "Graphics Card",
    summary: "Panjang, daya, dan konektor",
    Icon: Gpu,
    specs: [
      { key: "power_w", label: "Daya", unit: "W" },
      { key: "length_mm", label: "Panjang", unit: "mm" },
      { key: "required_connectors", label: "Konektor daya" },
    ],
  },
  PSU: {
    label: "Power Supply",
    summary: "Kapasitas daya dan konektor",
    Icon: PlugZap,
    specs: [
      { key: "wattage_w", label: "Kapasitas", unit: "W" },
      { key: "form_factor", label: "Form factor" },
      { key: "connectors", label: "Konektor" },
    ],
  },
  STORAGE: {
    label: "Storage",
    summary: "Interface dan kapasitas",
    Icon: HardDrive,
    specs: [
      { key: "interface", label: "Interface" },
      { key: "capacity_gb", label: "Kapasitas", unit: "GB" },
      { key: "form_factor", label: "Form factor" },
    ],
  },
  CASE: {
    label: "Casing",
    summary: "Ruang untuk komponen lain",
    Icon: PcCase,
    specs: [
      { key: "supported_mb_form_factors", label: "Motherboard" },
      { key: "max_gpu_length_mm", label: "Panjang GPU maksimal", unit: "mm" },
      {
        key: "max_cooler_height_mm",
        label: "Tinggi cooler maksimal",
        unit: "mm",
      },
      { key: "supported_psu_form_factors", label: "PSU" },
    ],
  },
  COOLER: {
    label: "CPU Cooler",
    summary: "Socket, tinggi, dan kapasitas",
    Icon: Fan,
    specs: [
      { key: "supported_sockets", label: "Socket" },
      { key: "height_mm", label: "Tinggi", unit: "mm" },
      { key: "cooling_capacity_w", label: "Kapasitas pendinginan", unit: "W" },
    ],
  },
};

export const isCategory = (value: unknown): value is Category =>
  CATEGORIES.some((category) => category === value);

/** `specs` belum divalidasi per kategori, jadi bentuk apa pun harus bisa tampil tanpa error. */
function formatSpec(value: unknown, unit?: string): string {
  if (typeof value === "number")
    return [formatNumber(value), unit].filter(Boolean).join(" ");
  if (typeof value === "string" && value !== "") return value;
  if (Array.isArray(value) && value.length > 0)
    return value.map((item) => formatSpec(item)).join(", ");
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    if ("interface" in value && "form_factors" in value)
      return `${formatSpec(value.interface)} (${formatSpec(value.form_factors)})`;
    const entries = Object.entries(value);
    if (entries.length > 0)
      return entries
        .map(([name, amount]) => `${name} × ${formatSpec(amount)}`)
        .join(", ");
  }
  return "Tidak tersedia";
}

/** Atribut kategori beserta nilainya; atribut di luar kontrak ikut tampil dengan nama aslinya. */
export function describeSpecs(
  category: Category,
  specs: Record<string, unknown>,
): { label: string; value: string; detailOnly: boolean }[] {
  const known = CATEGORY_VIEW[category].specs;
  const extra = Object.keys(specs)
    .filter((key) => !known.some((field) => field.key === key))
    .map((key): SpecField => ({ key, label: key }));
  return [...known, ...extra].map(({ key, label, unit, detailOnly }) => ({
    label,
    detailOnly: detailOnly ?? false,
    value: formatSpec(specs[key], unit),
  }));
}
