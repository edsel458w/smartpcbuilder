import type { CatalogVersions, ComponentPage } from "../types/component";
import type { EventPage, RunInput, RunView } from "../types/cp";
import type { PlanView } from "../types/plan";
import type {
  CatalogVersionsDto,
  ComponentPageDto,
  EventPageDto,
  PlanDto,
  RunRequest,
  RunResponse,
} from "./schemas";

export function toRunRequest(input: RunInput): RunRequest {
  return {
    version: input.version,
    budget_idr: input.budgetIdr,
    selections: input.selections,
    revision: input.revision,
  };
}

export function toCatalogVersions(dto: CatalogVersionsDto): CatalogVersions {
  return {
    items: dto.items.map((item) => ({
      version: item.version,
      label: item.label,
      createdAt: item.created_at,
      synthetic: item.synthetic,
      componentCount: item.component_count,
    })),
    defaultVersion: dto.default_version,
  };
}

export function toComponentPage(dto: ComponentPageDto): ComponentPage {
  return {
    ...dto,
    items: dto.items.map((item) => ({
      sku: item.sku,
      category: item.category,
      name: item.name,
      brand: item.brand ?? null,
      priceIdr: item.price_idr,
      specs: item.specs,
      sourceUrl: item.source_url ?? null,
      checkedAt: item.checked_at ?? null,
      imageUrl: item.image_url ?? null,
      synthetic: item.synthetic,
    })),
  };
}

function toPlanView(dto: PlanDto): PlanView {
  return {
    status: dto.status,
    complete: dto.complete,
    nodes: dto.nodes,
    edges: dto.edges,
    openGoals: dto.open_goals,
    threats: dto.threats.map((threat) => ({
      id: threat.id,
      nodeId: threat.node_id,
      causalEdgeId: threat.causal_edge_id,
      predicate: threat.predicate,
      status: threat.status,
      reason: threat.reason,
    })),
    repairs: dto.repairs.map((repair) => ({
      threatId: repair.threat_id,
      action: repair.action,
      reason: repair.reason,
    })),
  };
}

/** `events_url` sengaja tidak diteruskan: event selalu diambil lewat ApiPort memakai runId. */
export function toRunView(dto: RunResponse): RunView {
  const { metrics, conflict } = dto;
  return {
    runId: dto.run_id,
    revision: dto.revision,
    rulesVersion: dto.rules_version,
    input: {
      version: dto.input.version,
      budgetIdr: dto.input.budget_idr,
      selections: dto.input.selections,
      revision: dto.input.revision,
    },
    synthetic: dto.synthetic,
    status: dto.status,
    initialDomains: dto.initial_domains,
    afterBindingDomains: dto.after_binding_domains,
    domains: dto.domains,
    metrics: metrics && {
      initial: metrics.initial,
      afterBinding: metrics.after_binding,
      remaining: metrics.remaining,
      propagationReductionPct: metrics.propagation_reduction_pct,
      iterations: metrics.iterations ?? null,
      durationMs: metrics.duration_ms ?? null,
    },
    constraints: dto.constraints.map((constraint) => ({
      ruleId: constraint.rule_id,
      scope: constraint.scope,
      state: constraint.state,
      reason: constraint.reason,
    })),
    conflict: conflict && {
      code: conflict.code,
      message: conflict.message,
      ruleId: conflict.rule_id,
      categories: conflict.categories,
      conflictingSkus: conflict.conflicting_skus,
    },
    plan: dto.plan && toPlanView(dto.plan),
    lowerBoundIdr: dto.lower_bound_idr,
    explicitSubtotalIdr: dto.explicit_subtotal_idr,
    finalTotalIdr: dto.final_total_idr,
    remainingBudgetIdr: dto.remaining_budget_idr,
    estimatedRequiredPsuW: dto.estimated_required_psu_w,
    eventCount: dto.event_count,
  };
}

export function toEventPage(dto: EventPageDto): EventPage {
  return {
    runId: dto.run_id,
    offset: dto.offset,
    limit: dto.limit,
    total: dto.total,
    items: dto.items.map((event) => ({
      seq: event.seq,
      eventType: event.event_type,
      passNo: event.pass_no,
      ruleId: event.rule_id,
      variable: event.variable,
      valueSku: event.value_sku,
      beforeCount: event.before_count,
      afterCount: event.after_count,
      removedSkus: event.removed_skus,
      snapshot: event.snapshot,
      planSnapshot: event.plan_snapshot && toPlanView(event.plan_snapshot),
      reason: event.reason,
    })),
  };
}
