import { hashKey } from "@tanstack/react-query";
import { CATEGORIES, type Selections } from "../types/component";
import type { Domains, RunView, TraceEvent } from "../types/cp";
import type { PlanView } from "../types/plan";

/** Keadaan yang ditampilkan sesudah satu event. */
export interface Frame {
  domains: Domains | null;
  /** Pilihan eksplisit yang sudah diterapkan sampai event ini. */
  bound: Selections;
  plan: PlanView | null;
}

export type Replay =
  | { events: TraceEvent[]; frames: Frame[]; problem: null }
  /** Log tidak dapat dipercaya untuk diputar; event mentahnya tetap boleh ditampilkan. */
  | { problem: string };

/** Hasil akhir dari run itu sendiri, tanpa memerlukan log. */
export const finalFrame = (run: RunView): Frame => ({
  domains: run.domains,
  bound: run.input.selections,
  plan: run.plan,
});

const sameDomains = (a: Domains, b: Domains) =>
  CATEGORIES.every(
    (key) =>
      a[key].length === b[key].length &&
      a[key].every((sku) => b[key].includes(sku)),
  );

const byId = <T extends { id: string }>(items: T[]) =>
  [...items].sort((a, b) => (a.id < b.id ? -1 : 1));
const planKey = (plan: PlanView) =>
  hashKey([{ ...plan, nodes: byId(plan.nodes), edges: byId(plan.edges) }]);

/** ID berulang atau edge tanpa node tidak bisa digambar; plan tidak diperbaiki di sini. */
function planIsDrawable({ nodes, edges }: PlanView): boolean {
  const ids = new Set(nodes.map(({ id }) => id));
  return (
    ids.size === nodes.length &&
    new Set(edges.map(({ id }) => id)).size === edges.length &&
    edges.every(({ source, target }) => ids.has(source) && ids.has(target))
  );
}

/**
 * Proyeksi log sesuai docs/api-contract.md §10.2: menerapkan `removed_skus` yang tercatat dan
 * mencocokkannya dengan angka, snapshot, dan hasil run. Tidak mengevaluasi constraint apa pun.
 */
export function buildReplay(run: RunView, received: TraceEvent[]): Replay {
  const events: TraceEvent[] = [];
  for (const event of [...received].sort((a, b) => a.seq - b.seq)) {
    const last = events.at(-1);
    if (last?.seq !== event.seq) events.push(event);
    else if (hashKey([last]) !== hashKey([event]))
      return {
        problem: `Event ${event.seq} tercatat dua kali dengan isi berbeda.`,
      };
  }

  const gap = events.findIndex(({ seq }, index) => seq !== index + 1);
  if (gap !== -1) return { problem: `Event ${gap + 1} tidak ada pada log.` };
  if (events.length !== run.eventCount)
    return {
      problem: `Log memuat ${events.length} event, sedangkan run mencatat ${run.eventCount}.`,
    };

  const initial = events[0]?.eventType === "INIT" ? events[0].snapshot : null;
  if (!initial)
    return { problem: "Log tidak diawali INIT yang membawa snapshot domain." };
  if (run.initialDomains && !sameDomains(initial, run.initialDomains))
    return { problem: "Snapshot INIT berbeda dari domain awal run." };
  const resultAt = events.findIndex(({ eventType }) => eventType === "RESULT");
  if (resultAt !== events.length - 1)
    return { problem: "Log tidak diakhiri oleh satu event RESULT." };

  let domains = initial;
  let bound: Selections = {};
  let plan: PlanView | null = null;
  const frames: Frame[] = [];
  for (const event of events) {
    const { seq, variable, valueSku, removedSkus } = event;
    const problem = (message: string) => ({
      problem: `Event ${seq}: ${message}`,
    });

    if (variable) {
      const before = domains[variable];
      if (valueSku !== null && !initial[variable].includes(valueSku))
        return problem(`${valueSku} tidak ada pada domain awal ${variable}.`);
      const unknown = removedSkus.find((sku) => !before.includes(sku));
      if (unknown)
        return problem(`${unknown} sudah tidak ada pada domain ${variable}.`);
      const after = before.filter((sku) => !removedSkus.includes(sku));
      const counted =
        removedSkus.length > 0 ||
        event.beforeCount !== null ||
        event.afterCount !== null;
      if (
        counted &&
        (event.beforeCount !== before.length ||
          event.afterCount !== after.length)
      )
        return problem(
          `tercatat ${event.beforeCount ?? "N/A"} → ${event.afterCount ?? "N/A"} kandidat ${variable}, seharusnya ${before.length} → ${after.length} menurut SKU yang dihapus.`,
        );
      if (removedSkus.length > 0) domains = { ...domains, [variable]: after };
      if (event.eventType === "USER_BINDING") {
        if (valueSku === null || run.input.selections[variable] !== valueSku)
          return problem(`pilihan ${variable} berbeda dari input run.`);
        bound = { ...bound, [variable]: valueSku };
      }
    } else if (removedSkus.length > 0) {
      return problem("SKU dihapus tanpa menyebut kategorinya.");
    }

    if (event.snapshot && !sameDomains(event.snapshot, domains))
      return problem("snapshot domain tidak cocok dengan event sebelumnya.");
    if (event.planSnapshot) {
      if (!planIsDrawable(event.planSnapshot))
        return problem("snapshot rencana merujuk node atau ID yang tidak sah.");
      plan = event.planSnapshot;
    }
    frames.push({ domains, bound, plan });
  }

  if (run.domains && !sameDomains(domains, run.domains))
    return { problem: "Domain pada RESULT berbeda dari hasil run." };
  if (plan && (!run.plan || planKey(plan) !== planKey(run.plan)))
    return { problem: "Rencana pada RESULT berbeda dari hasil run." };
  // Rencana yang hanya ada pada hasil run tampil di akhir, bukan dianimasikan.
  frames[frames.length - 1] = {
    domains,
    bound: run.input.selections,
    plan: run.plan,
  };
  return { events, frames, problem: null };
}
