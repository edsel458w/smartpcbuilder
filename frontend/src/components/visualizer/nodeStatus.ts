import {
  CircleCheck,
  CircleDashed,
  CircleX,
  TriangleAlert,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { PlanNode } from "../../types/plan";
import type { TONES } from "../ui/status";

/** "Terikat" berarti binding sudah ada, bukan langkah fisik yang sudah dikerjakan. */
export const NODE_STATUS: Record<
  PlanNode["status"] | "THREATENED",
  { label: string; tone: keyof typeof TONES; Icon: LucideIcon }
> = {
  BOUND: { label: "Terikat", tone: "info", Icon: CircleCheck },
  UNBOUND: { label: "Belum terikat", tone: "neutral", Icon: CircleDashed },
  INVALID: { label: "Tidak valid", tone: "danger", Icon: CircleX },
  THREATENED: { label: "Terancam", tone: "danger", Icon: TriangleAlert },
};
