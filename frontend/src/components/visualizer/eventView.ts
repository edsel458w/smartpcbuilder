import type { TraceEvent } from "../../types/cp";

/** Jenis event docs/api-contract.md §10; jenis lain tampil apa adanya. */
const EVENT_LABELS: Record<string, string> = {
  INIT: "Domain awal",
  POST_CONSTRAINT: "Constraint diposting",
  USER_BINDING: "Pilihan pengguna",
  SEPARATION: "Kandidat dieliminasi",
  PASS_END: "Akhir pass",
  STEP_ADDITION: "Operator ditambahkan",
  ESTABLISHMENT: "Causal link ditetapkan",
  PROMOTION: "Urutan ditambahkan",
  THREAT: "Ancaman terdeteksi",
  REPAIR: "Perbaikan rencana",
  RESULT: "Hasil akhir",
};

export const eventLabel = (type: string) =>
  EVENT_LABELS[type] ?? "Jenis tidak dikenal";

/** Perubahan domain yang tercatat, atau null bila event ini tidak mengubah domain. */
export const domainChange = (event: TraceEvent): string | null =>
  event.variable && event.beforeCount !== null && event.afterCount !== null
    ? `${event.variable} ${event.beforeCount} → ${event.afterCount}`
    : null;
