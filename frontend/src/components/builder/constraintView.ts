import {
  CircleCheck,
  CircleDashed,
  CircleHelp,
  CircleX,
  type LucideIcon,
} from "lucide-react";
import type { ConstraintResult, RuleId } from "../../types/cp";
import type { TONES } from "../ui/status";

/** Label docs/design.md §8; scope dan alasan selalu dari respons. */
export const RULE_LABELS: Record<RuleId, string> = {
  C01: "Kecocokan socket",
  C02: "Dukungan CPU dan BIOS",
  C03: "Tipe RAM",
  C04: "Kapasitas dan slot RAM",
  C05: "Interface dan form factor storage",
  C06: "Form factor motherboard",
  C07: "Panjang GPU",
  C08: "Socket dan kapasitas cooler",
  C09: "Tinggi cooler",
  C10: "Form factor PSU",
  C11: "Daya minimum PSU (estimasi)",
  C12: "Konektor daya",
  C13: "Total biaya dan anggaran",
};

/** Kondisi docs/api-contract.md §4.2, hanya untuk dibaca; evaluasinya di backend. */
export const RULE_CONDITIONS: Record<RuleId, string> = {
  C01: "Socket CPU dan motherboard sama.",
  C02: "CPU didukung motherboard dan BIOS menurut data katalog.",
  C03: "Tipe RAM cocok dengan motherboard.",
  C04: "Kapasitas dan jumlah modul sesuai slot serta batas motherboard.",
  C05: "Interface dan form factor storage didukung motherboard.",
  C06: "Form factor motherboard didukung casing.",
  C07: "Panjang GPU tidak melebihi ruang casing.",
  C08: "Socket sesuai dan kapasitas cooler memenuhi estimasi kebutuhan CPU.",
  C09: "Tinggi cooler tidak melebihi ruang casing.",
  C10: "Form factor PSU didukung casing.",
  C11: "Rating PSU ≥ ceil(1,25 × (daya CPU + daya GPU + 50)).",
  C12: "Jenis dan jumlah konektor PSU mencukupi GPU dan motherboard.",
  C13: "Total harga satu SKU per kategori tidak melebihi anggaran.",
};

/** `MISSING`: backend tidak mengirim hasil untuk aturan ini. */
export const CONSTRAINT_VIEW: Record<
  ConstraintResult["state"] | "MISSING",
  { label: string; tone: keyof typeof TONES; Icon: LucideIcon }
> = {
  FAIL: { label: "Gagal", tone: "danger", Icon: CircleX },
  PASS: { label: "Lulus", tone: "success", Icon: CircleCheck },
  UNKNOWN: {
    label: "Belum dapat dipastikan",
    tone: "warning",
    Icon: CircleHelp,
  },
  MISSING: { label: "Belum dievaluasi", tone: "neutral", Icon: CircleDashed },
};
