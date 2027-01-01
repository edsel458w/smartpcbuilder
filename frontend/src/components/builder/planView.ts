import type { PlanView } from "../../types/plan";

export const PLAN_STATUS: Record<PlanView["status"], string> = {
  VALID: "Valid",
  INVALID: "Tidak valid",
  UNBOUND: "Belum lengkap",
};
