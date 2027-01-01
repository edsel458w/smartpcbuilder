import type { Edge, Node } from "@xyflow/react";
import type { Frame } from "../../lib/trace";
import { CATEGORIES, type Category } from "../../types/component";
import type {
  ConstraintResult,
  RuleId,
  RunView,
  TraceEvent,
} from "../../types/cp";
import { fixedNode, type Point } from "./fixedNode";
import { variableState, type VariableState } from "./variableState";

export type VariableNode = Node<
  {
    category: Category;
    initial: number | null;
    current: number | null;
    state: VariableState;
    active: boolean;
  },
  "variable"
>;
export type RuleNode = Node<
  {
    ruleId: RuleId;
    /** Lebih dari dua variabel: satu hub, bukan kumpulan pasangan. */
    hub: boolean;
    /** Hasil akhir run; null selama replay belum sampai akhir. */
    result: ConstraintResult["state"] | null;
    active: boolean;
  },
  "rule"
>;
export type DomainNode = VariableNode | RuleNode;

const COLUMN = 280;
const ROW = 170;
const VARIABLE_SIZE: Point = [176, 88];
const PILL_SIZE: Point = [64, 32];
const HUB_SIZE: Point = [124, 52];

/** Titik tengah tetap (kolom, baris); hanya soal tampilan, tidak membawa arti dependensi. */
const VARIABLE_AT: Record<Category, Point> = {
  CPU: [0, 0],
  MB: [1, 0],
  RAM: [2, 0],
  COOLER: [0, 1],
  STORAGE: [2, 1],
  PSU: [0, 2],
  CASE: [1, 2],
  GPU: [2, 2],
};
const RULE_AT: Record<RuleId, Point> = {
  C01: [0.5, -0.12],
  C02: [0.5, 0.12],
  C03: [1.5, -0.12],
  C04: [1.5, 0.12],
  C05: [1.56, 0.56],
  C06: [0.62, 0.84],
  C07: [1.5, 2],
  C08: [0, 0.5],
  C09: [0.5, 1.7],
  C10: [0.5, 2],
  C11: [-0.62, 1],
  C12: [1.45, 1.35],
  C13: [1, 1],
};
const at = ([column, row]: Point): Point => [column * COLUMN, row * ROW];

/** Satu node per variabel dan per constraint; edge hanya mengikuti `scope` dari API. */
export function domainGraph(
  run: RunView,
  frame: Frame,
  event: TraceEvent | null,
  isFinal: boolean,
  selected: string | null,
): { nodes: DomainNode[]; edges: Edge[] } {
  const variables = CATEGORIES.map((category): VariableNode => ({
    ...fixedNode(category, at(VARIABLE_AT[category]), VARIABLE_SIZE),
    type: "variable",
    selected: selected === category,
    data: {
      category,
      initial: run.initialDomains?.[category].length ?? null,
      current: frame.domains?.[category].length ?? null,
      state: variableState(run, frame, category),
      active: event?.variable === category,
    },
  }));
  const rules = run.constraints.map(({ ruleId, scope, state }): RuleNode => {
    const hub = scope.length > 2;
    return {
      ...fixedNode(ruleId, at(RULE_AT[ruleId]), hub ? HUB_SIZE : PILL_SIZE),
      type: "rule",
      selected: selected === ruleId,
      data: {
        ruleId,
        hub,
        result: isFinal ? state : null,
        active: event?.ruleId === ruleId,
      },
    };
  });
  const edges = run.constraints.flatMap(({ ruleId, scope }) =>
    scope.map((category): Edge => {
      const lit = event?.ruleId === ruleId || selected === ruleId;
      return {
        id: `${ruleId}-${category}`,
        source: ruleId,
        target: category,
        type: "straight",
        selectable: false,
        className: lit
          ? "edge-lit"
          : scope.length === CATEGORIES.length
            ? "edge-global"
            : undefined,
      };
    }),
  );
  return { nodes: [...variables, ...rules], edges };
}
