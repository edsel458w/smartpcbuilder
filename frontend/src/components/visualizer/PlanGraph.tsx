import {
  BaseEdge,
  Handle,
  Position,
  type EdgeProps,
  type NodeProps,
} from "@xyflow/react";
import { memo, useMemo, useState, type ReactNode } from "react";
import { shallow } from "zustand/shallow";
import type { PlanView } from "../../types/plan";
import { TONES } from "../ui/status";
import { FlowCanvas } from "./FlowCanvas";
import { NODE_STATUS } from "./nodeStatus";
import {
  PLAN_BOUNDS,
  planGraph,
  type LinkEdge,
  type OperatorNode,
  type PlanSelection,
} from "./planModel";

const Operator = memo(
  function Operator({
    data: { operator, binding, status, threatened },
    selected,
  }: NodeProps<OperatorNode>) {
    const { Icon, tone } = NODE_STATUS[threatened ? "THREATENED" : status];
    return (
      <div
        className={`flex h-full items-center gap-1.5 rounded-input border px-1.5 ${selected ? "border-link ring-2 ring-link" : "border-control-border"} ${TONES[tone]}`}
      >
        <Icon aria-hidden className="size-4 shrink-0" />
        <div className="min-w-0 text-text">
          <p className="truncate text-label font-semibold">{operator}</p>
          {binding && (
            <p className="truncate font-mono text-caption">{binding}</p>
          )}
          <span className="sr-only">
            {` ${NODE_STATUS[status].label}${threatened ? ", terancam" : ""}`}
          </span>
        </div>
        <Handle type="source" position={Position.Right} />
        <Handle type="target" position={Position.Left} />
      </div>
    );
  },
  (a, b) => a.selected === b.selected && shallow(a.data, b.data),
);

function Link({
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  data,
}: EdgeProps<LinkEdge>) {
  const bend = (targetX - sourceX) / 2;
  const offset = data?.offset ?? 0;
  const over = data?.over ?? null;
  return (
    <BaseEdge
      path={
        over === null
          ? `M${sourceX},${sourceY} C${sourceX + bend},${sourceY + offset} ${targetX - bend},${targetY + offset} ${targetX},${targetY}`
          : `M${sourceX},${sourceY} C${sourceX + 30},${sourceY} ${sourceX},${over} ${sourceX + 100},${over} L${targetX - 100},${over} C${targetX},${over} ${targetX - 30},${targetY} ${targetX},${targetY}`
      }
      markerEnd={markerEnd}
      label={data?.label}
      labelX={(sourceX + targetX) / 2}
      labelY={over ?? (sourceY + targetY) / 2 + offset * 0.75}
      labelStyle={{ fontSize: 11, fill: "var(--text)" }}
      labelBgStyle={{ fill: "var(--surface)" }}
    />
  );
}

const NODE_TYPES = { operator: Operator };
const EDGE_TYPES = { link: Link };

export default memo(function PlanGraph({
  plan,
  selected,
  onSelect,
}: {
  plan: PlanView;
  selected: PlanSelection | null;
  onSelect: (item: PlanSelection | null) => void;
}) {
  const [shown, setShown] = useState({ ORDERING: true, CAUSAL: true });
  const [showLabels, setShowLabels] = useState(false);
  const { nodes, edges } = useMemo(() => {
    const graph = planGraph(plan, shown, showLabels, selected);
    return {
      edges: graph.edges,
      nodes: graph.nodes.map((node) => ({
        ...node,
        ariaRole: "button" as const,
        domAttributes: { "aria-pressed": node.selected },
      })),
    };
  }, [plan, shown, showLabels, selected]);
  const count = (kind: "ORDERING" | "CAUSAL") =>
    plan.edges.filter((edge) => edge.kind === kind).length;

  return (
    <div className="grid gap-3">
      <fieldset className="flex flex-wrap gap-x-6">
        <legend className="sr-only">Garis yang ditampilkan</legend>
        <Toggle
          checked={shown.ORDERING}
          onChange={(ORDERING) => setShown({ ...shown, ORDERING })}
        >
          <Line />
          Ordering ({count("ORDERING")})
        </Toggle>
        <Toggle
          checked={shown.CAUSAL}
          onChange={(CAUSAL) => setShown({ ...shown, CAUSAL })}
        >
          <Line dashed />
          Causal link ({count("CAUSAL")})
        </Toggle>
        <Toggle checked={showLabels} onChange={setShowLabels}>
          Label predikat
        </Toggle>
      </fieldset>
      <FlowCanvas
        label="Graph rencana parsial"
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        bounds={PLAN_BOUNDS}
        onSelectNode={(id) => onSelect({ kind: "node", id })}
        onSelectEdge={(id) => onSelect({ kind: "edge", id })}
        onClear={() => onSelect(null)}
      />
    </div>
  );
});

function Toggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-label">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 accent-link"
      />
      {children}
    </label>
  );
}

function Line({ dashed = false }: { dashed?: boolean }) {
  return (
    <svg aria-hidden width="28" height="8" className="text-text-secondary">
      <path
        d="M0 4h28"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray={dashed ? "5 4" : undefined}
      />
    </svg>
  );
}
