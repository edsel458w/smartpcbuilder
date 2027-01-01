import {
  Circle,
  CircleAlert,
  CircleCheck,
  Clock,
  LoaderCircle,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { DisplayStatus } from "../../types/cp";

export const TONES = {
  neutral: "bg-surface-muted text-text-secondary",
  info: "bg-info-bg text-info-text",
  warning: "bg-warning-bg text-warning-text",
  success: "bg-success-bg text-success-text",
  danger: "bg-danger-bg text-danger-text",
};

interface StatusView {
  label: string;
  tone: string;
  Icon: LucideIcon;
}

/** Pemetaan status ke tampilan, docs/design.md §6.1. */
export const STATUS_VIEW: Record<DisplayStatus, StatusView> = {
  IDLE: { label: "Belum dihitung", tone: TONES.neutral, Icon: Circle },
  PENDING: {
    label: "Menghitung constraint…",
    tone: TONES.info,
    Icon: LoaderCircle,
  },
  PARTIAL: {
    label: "Perlu pilihan lanjutan",
    tone: TONES.warning,
    Icon: Clock,
  },
  COMPLETE: {
    label: "Konfigurasi tervalidasi",
    tone: TONES.success,
    Icon: CircleCheck,
  },
  CONFLICT: {
    label: "Konflik constraint",
    tone: TONES.danger,
    Icon: CircleAlert,
  },
  PLAN_CONFLICT: {
    label: "Konflik rencana",
    tone: TONES.danger,
    Icon: TriangleAlert,
  },
  DATA_INCOMPLETE: {
    label: "Data tidak lengkap",
    tone: TONES.danger,
    Icon: CircleAlert,
  },
  ERROR: {
    label: "Tidak dapat menghitung",
    tone: TONES.danger,
    Icon: CircleAlert,
  },
};
