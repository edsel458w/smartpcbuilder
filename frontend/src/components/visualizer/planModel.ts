import type { Edge, Node } from "@xyflow/react";
import type { PlanEdge, PlanNode, PlanView } from "../../types/plan";
import { fixedNode, type Point } from "./fixedNode";

export type OperatorNode = Node<
  {
    operator: string;
    binding: string;
    status: PlanNode["status"];
    threatened: boolean;
  },
  "operator"
>;
export type LinkEdge = Edge<
  {
    kind: PlanEdge["kind"];
    offset: number;
    /** Tinggi jalur di atas semua node, atau null untuk lengkung biasa. */
    over: number | null;
    label: string | null;
  },
  "link"
>;
export type PlanSelection = { kind: "node" | "edge"; id: string };

const COLUMN = 172;
const ROW = 66;
const SIZE: Point = [132, 48];
const FAN = 7;

/** Petunjuk posisi saja. PrepareBoard dan PrepareCase sejajar karena tidak saling bergantung. */
const OPERATOR_AT: Record<string, Point> = {
  START: [0, 3.5],
  ValidateBuild: [2, 3.5],
  PrepareBoard: [3, 1.5],
  PrepareCase: [3, 5.5],
  Integrate: [4, 3.5],
  VerifyPlan: [5, 3.5],
  FINISH: [6, 3.5],
};
/** Variabel README: P M R S H dipakai PrepareBoard; G, U, K oleh Integrate dan PrepareCase. */
const SELECT_ROWS = "PMRSHGUK";
/** Link yang melompati kolom lain dialihkan agar tidak tertutup node di antaranya. */
const ARC: Record<string, number> = { "ValidateBuild>VerifyPlan": -92 };
const OVER: Record<string, number> = { "START>ValidateBuild": -85 };

/** Kotak tetap untuk "sesuaikan tampilan", sama pada setiap tahap replay. */
export const PLAN_BOUNDS = {
  x: -SIZE[0] / 2,
  y: -135,
  width: 6 * COLUMN + SIZE[0],
  height: 7 * ROW + SIZE[1] / 2 + 145,
};

function positions(nodes: PlanNode[]): Map<string, Point> {
  let unplaced = 0;
  return new Map(
    nodes.map(({ id, operator }) => {
      const row = SELECT_ROWS.indexOf(
        /^Select\((\w)\)$/.exec(operator)?.[1] ?? "?",
      );
      const [column, line] =
        OPERATOR_AT[operator] ??
        (row === -1 ? [unplaced++, 8.5] : ([1, row] as const));
      return [id, [column * COLUMN, line * ROW]];
    }),
  );
}

/** Setiap node dan edge dari API menjadi tepat satu elemen; tidak ada yang ditambah atau digabung. */
export function planGraph(
  plan: PlanView,
  shown: Record<PlanEdge["kind"], boolean>,
  showLabels: boolean,
  selected: PlanSelection | null,
): { nodes: OperatorNode[]; edges: LinkEdge[] } {
  const place = positions(plan.nodes);
  const openThreats = plan.threats.filter(({ status }) => status === "OPEN");
  const nodes = plan.nodes.map(
    ({ id, operator, bindings, status }): OperatorNode => ({
      ...fixedNode(id, place.get(id) ?? [0, 0], SIZE, { source: 1, target: 0 }),
      type: "operator",
      selected: selected?.kind === "node" && selected.id === id,
      data: {
        operator,
        // Operator dengan banyak binding menampilkannya di inspector.
        binding:
          Object.keys(bindings).length === 1
            ? Object.values(bindings).join("")
            : "",
        status,
        threatened: openThreats.some(({ nodeId }) => nodeId === id),
      },
    }),
  );

  const operators = new Map(plan.nodes.map((node) => [node.id, node.operator]));
  const edges = plan.edges
    .filter(({ kind }) => shown[kind])
    .map((edge): LinkEdge => {
      const group = plan.edges.filter(
        ({ source, target }) =>
          source === edge.source && target === edge.target,
      );
      const pair = `${operators.get(edge.source)}>${operators.get(edge.target)}`;
      const fan = (group.indexOf(edge) - (group.length - 1) / 2) * FAN;
      const isSelected = selected?.kind === "edge" && selected.id === edge.id;
      const related =
        selected?.kind === "node" &&
        (selected.id === edge.source || selected.id === edge.target);
      const threatened = openThreats.some(
        ({ causalEdgeId }) => causalEdgeId === edge.id,
      );
      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: "link",
        selected: isSelected,
        className: [
          edge.kind === "CAUSAL" && "edge-causal",
          (isSelected || related) && "edge-lit",
          threatened && "edge-threat",
        ]
          .filter(Boolean)
          .join(" "),
        markerEnd: {
          type: "arrowclosed",
          color: isSelected || related ? "var(--link)" : "var(--text-muted)",
        },
        data: {
          kind: edge.kind,
          offset: (ARC[pair] ?? 0) + fan,
          over: pair in OVER ? (OVER[pair] ?? 0) + fan : null,
          label: isSelected || showLabels ? edge.predicate : null,
        },
      };
    });
  return { nodes, edges };
}
