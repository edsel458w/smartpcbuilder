import type { Category, Selections } from "./component";
import type { PlanView } from "./plan";

export const RUN_STATUSES = [
  "PARTIAL",
  "COMPLETE",
  "CONFLICT",
  "PLAN_CONFLICT",
  "DATA_INCOMPLETE",
] as const;
/** Status bisnis dari backend (docs/api-contract.md §5). */
export type RunStatus = (typeof RUN_STATUSES)[number];

/** Status tampilan: menambah keadaan lokal yang tidak pernah dikirim backend. */
export type DisplayStatus = RunStatus | "IDLE" | "PENDING" | "ERROR";

export const RULE_IDS = [
  "C01",
  "C02",
  "C03",
  "C04",
  "C05",
  "C06",
  "C07",
  "C08",
  "C09",
  "C10",
  "C11",
  "C12",
  "C13",
] as const;
export type RuleId = (typeof RULE_IDS)[number];

/** Kandidat SKU per kategori; kedelapan kunci selalu ada, daftar boleh kosong. */
export type Domains = Record<Category, string[]>;

export interface RunInput {
  version: string;
  budgetIdr: number;
  selections: Selections;
  revision: number;
}

export interface RunMetrics {
  initial: number;
  afterBinding: number;
  remaining: number;
  propagationReductionPct: number | null;
  iterations: number | null;
  durationMs: number | null;
}

export interface ConstraintResult {
  ruleId: RuleId;
  scope: Category[];
  state: "PASS" | "FAIL" | "UNKNOWN";
  reason: string;
}

export interface ConflictDetails {
  code: string;
  message: string;
  ruleId: RuleId | null;
  categories: Category[];
  conflictingSkus: string[];
}

/** Hasil satu run. `null` berarti backend tidak menyediakan nilainya, bukan nol. */
export interface RunView {
  runId: string;
  revision: number;
  rulesVersion: string;
  /** Input asli run ini, termasuk versi katalog; bukan input Builder saat ini. */
  input: RunInput;
  synthetic: boolean;
  status: RunStatus;
  initialDomains: Domains | null;
  afterBindingDomains: Domains | null;
  domains: Domains | null;
  metrics: RunMetrics | null;
  constraints: ConstraintResult[];
  conflict: ConflictDetails | null;
  plan: PlanView | null;
  lowerBoundIdr: number | null;
  explicitSubtotalIdr: number | null;
  finalTotalIdr: number | null;
  remainingBudgetIdr: number | null;
  estimatedRequiredPsuW: number | null;
  eventCount: number;
}

export interface TraceEvent {
  seq: number;
  /** Tetap string: jenis yang belum dikenal harus bisa tampil di tabel log. */
  eventType: string;
  passNo: number | null;
  ruleId: RuleId | null;
  variable: Category | null;
  valueSku: string | null;
  beforeCount: number | null;
  afterCount: number | null;
  removedSkus: string[];
  snapshot: Domains | null;
  planSnapshot: PlanView | null;
  reason: string;
}

export interface EventPage {
  runId: string;
  offset: number;
  limit: number;
  total: number;
  items: TraceEvent[];
}
