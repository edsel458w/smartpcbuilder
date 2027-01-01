import { Ban, CircleHelp } from "lucide-react";
import type { Frame } from "../../lib/trace";
import type { Category } from "../../types/component";
import type { RunView } from "../../types/cp";
import { CANDIDATE_VIEW, type CandidateView } from "../builder/candidateView";

export type VariableState =
  "SELECTED" | "INFERRED" | "REMAINING" | "EMPTY" | "UNCHECKED" | "UNAVAILABLE";

export const VARIABLE_VIEW: Record<VariableState, CandidateView> = {
  SELECTED: CANDIDATE_VIEW.SELECTED,
  INFERRED: CANDIDATE_VIEW.INFERRED,
  REMAINING: { ...CANDIDATE_VIEW.REMAINING, label: "Beberapa kandidat" },
  EMPTY: { label: "Domain kosong", tone: "danger", Icon: Ban },
  UNCHECKED: CANDIDATE_VIEW.UNCHECKED,
  UNAVAILABLE: { label: "Tidak tersedia", tone: "neutral", Icon: CircleHelp },
};

/** Dibaca dari domain yang tercatat; tidak menilai kompatibilitas. */
export function variableState(
  run: RunView,
  { domains, bound }: Frame,
  category: Category,
): VariableState {
  const domain = domains?.[category];
  if (!domain) return "UNAVAILABLE";
  if (domain.length === 0) return "EMPTY";
  if (bound[category]) return "SELECTED";
  if (run.status === "DATA_INCOMPLETE") return "UNCHECKED";
  return domain.length === 1 ? "INFERRED" : "REMAINING";
}
