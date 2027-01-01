import {
  Ban,
  CircleCheck,
  CircleDashed,
  CircleHelp,
  ListFilter,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { candidateState, type CandidateState } from "../../lib/candidates";
import type { Category } from "../../types/component";
import type { RunView } from "../../types/cp";
import type { TONES } from "../ui/status";

export interface CandidateView {
  label: string;
  tone: keyof typeof TONES;
  Icon: LucideIcon;
}

export const CANDIDATE_VIEW: Record<CandidateState, CandidateView> = {
  SELECTED: { label: "Pilihan Anda", tone: "info", Icon: UserCheck },
  INFERRED: {
    label: "Satu kandidat tersisa",
    tone: "success",
    Icon: CircleCheck,
  },
  REMAINING: { label: "Tersisa", tone: "neutral", Icon: CircleDashed },
  EXCLUDED: {
    label: "Di luar pilihan Anda",
    tone: "neutral",
    Icon: ListFilter,
  },
  ELIMINATED: { label: "Tereliminasi", tone: "danger", Icon: Ban },
  UNCHECKED: { label: "Belum diperiksa", tone: "warning", Icon: CircleHelp },
};

/** Pilihan pengguna tetap disebut sebagai pilihannya walau tereliminasi atau belum diperiksa. */
export function candidateTags(
  run: RunView,
  category: Category,
  sku: string,
): CandidateView[] {
  const state = candidateState(run, category, sku);
  const chosen = run.input.selections[category] === sku;
  return chosen && state !== "SELECTED"
    ? [CANDIDATE_VIEW.SELECTED, CANDIDATE_VIEW[state]]
    : [CANDIDATE_VIEW[state]];
}
