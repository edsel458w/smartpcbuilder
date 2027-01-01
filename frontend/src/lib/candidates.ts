import type { Category } from "../types/component";
import type { RunView, TraceEvent } from "../types/cp";

export type CandidateState =
  | "SELECTED"
  | "INFERRED"
  | "REMAINING"
  /** Pengguna memilih SKU lain; bukan hasil constraint. */
  | "EXCLUDED"
  | "ELIMINATED"
  | "UNCHECKED";

/** Membaca domain yang dikirim backend; tidak menilai kompatibilitas. */
export function candidateState(
  run: RunView,
  category: Category,
  sku: string,
): CandidateState {
  const domain = run.domains?.[category];
  const selected = run.input.selections[category];
  if (!domain) return "UNCHECKED";
  if (domain.includes(sku)) {
    // Bertahan di domain belum berarti lolos bila pemeriksaannya dihentikan.
    if (run.status === "DATA_INCOMPLETE") return "UNCHECKED";
    if (sku === selected) return "SELECTED";
    return domain.length === 1 ? "INFERRED" : "REMAINING";
  }
  if (!run.initialDomains?.[category].includes(sku)) return "UNCHECKED";
  return selected !== undefined && selected !== sku ? "EXCLUDED" : "ELIMINATED";
}

/** Event constraint yang mencatat SKU ini dihapus dari domain kategorinya. */
export const findElimination = (
  events: TraceEvent[],
  category: Category,
  sku: string,
): TraceEvent | undefined =>
  events.find(
    (event) =>
      event.eventType !== "USER_BINDING" &&
      event.variable === category &&
      event.removedSkus.includes(sku),
  );
