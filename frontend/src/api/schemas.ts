import { z } from "zod";
import { CATEGORIES } from "../types/component";
import { RULE_IDS, RUN_STATUSES } from "../types/cp";

/*
 * Wire schema untuk docs/api-contract.md v0.1.0 (usulan). Tipe DTO diturunkan dari schema
 * agar keduanya tidak bisa berbeda. Field tambahan dari backend diabaikan, sesuai §2.
 * Pemeriksaan di sini hanya konsistensi kontrak, bukan evaluasi C01–C13.
 */

const text = z.string().min(1);
const count = z.int().nonnegative();
const unique = (values: readonly string[]) =>
  new Set(values).size === values.length;
const skuList = z.array(text).refine(unique, "SKU berulang");
const category = z.enum(CATEGORIES);
const ruleId = z.enum(RULE_IDS);
const domains = z.record(category, skuList);
const httpUrl = z.url({ protocol: /^https?$/ });
const localPath = z.string().regex(/^\/(?!\/)/);

// --- Request ---

const BUDGET_MESSAGE = "Anggaran harus berupa integer positif.";

export const runRequestSchema = z.object({
  version: z.string().min(1, "Versi katalog wajib diisi."),
  budget_idr: z.int(BUDGET_MESSAGE).positive(BUDGET_MESSAGE),
  selections: z.partialRecord(category, text),
  revision: count,
});
export type RunRequest = z.infer<typeof runRequestSchema>;

export const componentsQuerySchema = z.object({
  version: z.string().min(1, "Versi katalog wajib diisi."),
  category: category.optional(),
  q: z.string().trim().max(200, "Pencarian maksimal 200 karakter.").default(""),
  page: z.int().positive().default(1),
  limit: z.int().min(1).max(100).default(20),
});
export type ComponentsQuery = z.infer<typeof componentsQuerySchema>;

export const eventsQuerySchema = z.object({
  offset: count.default(0),
  limit: z.int().min(1).max(200).default(50),
});
export type EventsQuery = z.infer<typeof eventsQuerySchema>;

// --- Katalog ---

export const catalogVersionsSchema = z.object({
  items: z.array(
    z.object({
      version: text,
      label: z.string(),
      created_at: z.iso.datetime(),
      synthetic: z.boolean(),
      component_count: count,
    }),
  ),
  default_version: text.nullable(),
});
export type CatalogVersionsDto = z.infer<typeof catalogVersionsSchema>;

export const componentSchema = z.object({
  sku: text,
  category,
  name: text,
  brand: z.string().optional(),
  price_idr: count,
  specs: z.record(z.string(), z.unknown()),
  source_url: httpUrl.nullish(),
  checked_at: z.iso.datetime().nullish(),
  image_url: z.union([httpUrl, localPath]).nullish(),
  synthetic: z.boolean(),
});
export type ComponentDto = z.infer<typeof componentSchema>;

export const componentPageSchema = z.object({
  version: text,
  items: z
    .array(componentSchema)
    .refine((items) => unique(items.map(({ sku }) => sku)), "SKU berulang"),
  page: z.int().positive(),
  limit: z.int().positive(),
  total: count,
});
export type ComponentPageDto = z.infer<typeof componentPageSchema>;

// --- Plan ---

const planSchema = z.object({
  status: z.enum(["UNBOUND", "VALID", "INVALID"]),
  complete: z.boolean(),
  nodes: z.array(
    z.object({
      id: text,
      operator: text,
      preconditions: z.array(z.string()),
      add: z.array(z.string()),
      delete: z.array(z.string()),
      bindings: z.record(z.string(), z.string()),
      status: z.enum(["UNBOUND", "BOUND", "INVALID"]),
    }),
  ),
  edges: z.array(
    z.object({
      id: text,
      source: text,
      target: text,
      kind: z.enum(["ORDERING", "CAUSAL"]),
      predicate: z.string().nullable(),
    }),
  ),
  open_goals: z.array(z.string()),
  threats: z.array(
    z.object({
      id: text,
      node_id: text,
      causal_edge_id: text,
      predicate: z.string(),
      status: z.enum(["OPEN", "RESOLVED"]),
      reason: z.string(),
    }),
  ),
  repairs: z.array(
    z.object({ threat_id: text, action: z.string(), reason: z.string() }),
  ),
});
export type PlanDto = z.infer<typeof planSchema>;

// --- Run ---

const runShape = z.object({
  run_id: text,
  revision: count,
  version: text,
  rules_version: text,
  input: runRequestSchema,
  synthetic: z.boolean(),
  status: z.enum(RUN_STATUSES),
  initial_domains: domains.nullable(),
  after_binding_domains: domains.nullable(),
  domains: domains.nullable(),
  metrics: z
    .object({
      initial: count,
      after_binding: count,
      remaining: count,
      propagation_reduction_pct: z.number().min(0).max(100).nullable(),
      iterations: count.optional(),
      duration_ms: z.number().nonnegative().optional(),
    })
    .nullable(),
  constraints: z.array(
    z.object({
      rule_id: ruleId,
      scope: z.array(category),
      state: z.enum(["PASS", "FAIL", "UNKNOWN"]),
      reason: z.string(),
    }),
  ),
  conflict: z
    .object({
      code: text,
      message: z.string(),
      rule_id: ruleId.nullable(),
      categories: z.array(category),
      conflicting_skus: z.array(text),
    })
    .nullable(),
  plan: planSchema.nullable(),
  lower_bound_idr: count.nullable(),
  explicit_subtotal_idr: count.nullable(),
  final_total_idr: count.nullable(),
  remaining_budget_idr: count.nullable(),
  estimated_required_psu_w: count.nullable(),
  events_url: z.string(),
  event_count: count,
});
export type RunResponse = z.infer<typeof runShape>;

/** Ketidakkonsistenan yang membuat hasil tidak boleh dipercaya (kontrak §8.1–8.3, §11). */
function findContradictions(run: RunResponse): string[] {
  const problems: string[] = [];
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(message);
  };
  const { plan, status } = run;

  check(
    run.input.revision === run.revision,
    "revision berbeda dari input.revision",
  );
  check(
    run.input.version === run.version,
    "version berbeda dari input.version",
  );
  check(unique(run.constraints.map((c) => c.rule_id)), "rule_id berulang");

  if (plan) {
    const nodeIds = plan.nodes.map(({ id }) => id);
    check(unique(nodeIds), "ID node plan berulang");
    check(unique(plan.edges.map(({ id }) => id)), "ID edge plan berulang");
    for (const edge of plan.edges) {
      check(
        nodeIds.includes(edge.source) && nodeIds.includes(edge.target),
        `edge ${edge.id} merujuk node yang tidak ada`,
      );
      check(
        (edge.kind === "CAUSAL") === (edge.predicate !== null),
        `predicate edge ${edge.id} tidak sesuai jenisnya`,
      );
    }
  }

  if (status !== "DATA_INCOMPLETE") {
    check(
      run.domains !== null && run.metrics !== null,
      `${status} tanpa domains atau metrics`,
    );
    check(
      run.constraints.length === RULE_IDS.length,
      `${status} tanpa 13 hasil constraint`,
    );
  }

  if (status !== "COMPLETE") {
    check(
      run.final_total_idr === null && run.remaining_budget_idr === null,
      `${status} membawa total final`,
    );
    check(
      status === "PARTIAL" || run.conflict !== null,
      `${status} tanpa conflict`,
    );
    return problems;
  }

  check(
    CATEGORIES.every((key) => {
      const selected = run.input.selections[key];
      const values = run.domains?.[key];
      return (
        values?.length === 1 &&
        (selected === undefined || values[0] === selected)
      );
    }),
    "COMPLETE tanpa 8 domain tunggal yang sesuai pilihan pengguna",
  );
  check(
    run.constraints.every(({ state }) => state === "PASS"),
    "COMPLETE tanpa 13 PASS",
  );
  check(
    plan !== null &&
      plan.status === "VALID" &&
      plan.complete &&
      plan.open_goals.length === 0 &&
      plan.threats.every((threat) => threat.status === "RESOLVED"),
    "COMPLETE tanpa plan valid dan lengkap",
  );
  check(
    plan?.nodes.some(({ add }) => add.includes("VerifiedBuild")) ?? false,
    "COMPLETE tanpa operator yang mencapai goal VerifiedBuild",
  );
  check(run.conflict === null, "COMPLETE membawa conflict");
  check(
    run.final_total_idr !== null &&
      run.remaining_budget_idr === run.input.budget_idr - run.final_total_idr,
    "COMPLETE tanpa total final dan sisa anggaran yang cocok",
  );
  return problems;
}

export const runResponseSchema = runShape.superRefine((run, ctx) => {
  for (const message of findContradictions(run))
    ctx.addIssue({ code: "custom", message });
});

// --- Trace ---

// Gap seq dan selisih count tidak ditolak di sini: log yang cacat harus tetap bisa dibaca
// sebagai tabel, hanya replay yang dihentikan (kontrak §10.2).
export const eventPageSchema = z.object({
  run_id: text,
  offset: count,
  limit: z.int().positive(),
  total: count,
  items: z.array(
    z.object({
      seq: z.int().positive(),
      event_type: text,
      pass_no: count.nullable(),
      rule_id: ruleId.nullable(),
      variable: category.nullable(),
      value_sku: text.nullable(),
      before_count: count.nullable(),
      after_count: count.nullable(),
      removed_skus: skuList,
      snapshot: domains.nullable(),
      plan_snapshot: planSchema.nullable(),
      reason: z.string(),
    }),
  ),
});
export type EventPageDto = z.infer<typeof eventPageSchema>;

// --- Build tersimpan (Should) dan error ---

export const buildResponseSchema = z.object({
  build_id: text,
  name: z.string().trim().min(1).max(100),
  run_id: text,
  version: text,
  status: z.enum(RUN_STATUSES),
  created_at: z.iso.datetime(),
});

export const errorResponseSchema = z.object({
  error: z.object({
    code: text,
    message: text,
    details: z.array(
      z.object({ field: z.string().optional(), message: z.string() }),
    ),
    request_id: z.string(),
  }),
});
