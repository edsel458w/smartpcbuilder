import { useQuery } from "@tanstack/react-query";
import { queries } from "../api/queries";
import { findElimination } from "../lib/candidates";
import type { Category } from "../types/component";
import type { RunView } from "../types/cp";

/** Alasan eliminasi persis seperti tercatat pada log run. */
export function useEliminations(run: RunView | null) {
  const { data, isError, refetch } = useQuery({
    ...queries.trace(run?.runId ?? ""),
    enabled: run !== null,
  });
  return {
    failed: isError,
    reload: () => void refetch(),
    explain: (category: Category, sku: string): string => {
      if (isError) return "Alasan gagal dimuat.";
      if (!data) return "Memuat alasan…";
      const event = findElimination(data, category, sku);
      if (!event) return "Alasan tidak tercatat pada log.";
      return event.ruleId ? `${event.ruleId}: ${event.reason}` : event.reason;
    },
  };
}
export type Eliminations = ReturnType<typeof useEliminations>;
