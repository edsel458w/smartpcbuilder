import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Wallet, Zap } from "lucide-react";
import { memo, useMemo } from "react";
import { shallow } from "zustand/shallow";
import type { Frame } from "../../lib/trace";
import type { RuleId, RunView, TraceEvent } from "../../types/cp";
import { CONSTRAINT_VIEW, RULE_LABELS } from "../builder/constraintView";
import { CATEGORY_VIEW } from "../catalog/categories";
import { TONES } from "../ui/status";
import { domainGraph, type RuleNode, type VariableNode } from "./domainModel";
import { FlowCanvas } from "./FlowCanvas";
import { VARIABLE_VIEW } from "./variableState";

const BOUNDS = { x: -242, y: -50, width: 896, height: 440 };
const HUB_LABELS: Partial<Record<RuleId, string>> = {
  C11: "Daya PSU",
  C12: "Konektor daya",
  C13: "Anggaran",
};
const RING = "border-link ring-2 ring-link";

/** React Flow mengukur titik sambung dari DOM; di sini titik tengah node, sama dengan fixedNode. */
const CENTER = { left: "50%", right: "auto" };
const Ports = () => (
  <>
    <Handle type="source" position={Position.Right} style={CENTER} />
    <Handle type="target" position={Position.Left} style={CENTER} />
  </>
);

/** Objek node baru dibuat tiap event, tetapi isinya sering sama. */
const sameNode = <T extends { data: object; selected?: boolean }>(a: T, b: T) =>
  a.selected === b.selected && shallow(a.data, b.data);

const Variable = memo(function Variable({
  data: { category, initial, current, state, active },
  selected,
}: NodeProps<VariableNode>) {
  const { label, Icon } = CATEGORY_VIEW[category];
  const view = VARIABLE_VIEW[state];
  return (
    <div
      className={`flex h-full flex-col justify-between rounded-card border bg-surface p-2 ${selected ? RING : state === "EMPTY" ? "border-danger-text" : "border-control-border"} ${active ? "outline-4 outline-primary" : ""}`}
    >
      <p className="flex items-center gap-1.5 text-label font-semibold">
        <Icon aria-hidden className="size-4 shrink-0" />
        {label}
        {active && (
          <>
            <Zap aria-hidden className="ml-auto size-4" />
            <span className="sr-only">, disebut event ini</span>
          </>
        )}
      </p>
      <p className="text-caption tabular-nums">
        {initial ?? "N/A"} → <b>{current ?? "N/A"}</b> kandidat
      </p>
      <p
        className={`flex items-center gap-1 rounded-input px-1.5 text-caption ${TONES[view.tone]}`}
      >
        <view.Icon aria-hidden className="size-3.5 shrink-0" />
        {view.label}
      </p>
      <Ports />
    </div>
  );
}, sameNode);

const Rule = memo(function Rule({
  data: { ruleId, hub, result, active },
  selected,
}: NodeProps<RuleNode>) {
  const view = result && CONSTRAINT_VIEW[result];
  return (
    <div
      className={`flex h-full flex-col items-center justify-center border px-1 ${hub ? "rounded-hero border-2 border-dashed" : "rounded-full"} ${selected ? RING : "border-control-border"} ${active ? "bg-primary text-on-primary" : view ? TONES[view.tone] : "bg-surface-muted"}`}
    >
      <span className="flex items-center gap-1 font-mono text-caption font-semibold">
        {ruleId === "C13" && <Wallet aria-hidden className="size-3.5" />}
        {ruleId}
        {active && <Zap aria-hidden className="size-3.5" />}
        {view && <view.Icon aria-hidden className="size-3.5" />}
      </span>
      {hub && <span className="text-caption">{HUB_LABELS[ruleId]}</span>}
      <span className="sr-only">
        {` ${RULE_LABELS[ruleId]}${view ? `, ${view.label}` : ""}${active ? ", disebut event ini" : ""}`}
      </span>
      <Ports />
    </div>
  );
}, sameNode);

const NODE_TYPES = { variable: Variable, rule: Rule };

export default memo(function DomainGraph({
  run,
  frame,
  event,
  isFinal,
  selected,
  onSelect,
}: {
  run: RunView;
  frame: Frame;
  event: TraceEvent | null;
  isFinal: boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const { nodes, edges } = useMemo(() => {
    const graph = domainGraph(run, frame, event, isFinal, selected);
    return {
      edges: graph.edges,
      nodes: graph.nodes.map((node) => ({
        ...node,
        ariaRole: "button" as const,
        domAttributes: { "aria-pressed": node.selected },
      })),
    };
  }, [run, frame, event, isFinal, selected]);
  return (
    <FlowCanvas
      label="Graph domain dan constraint"
      nodes={nodes}
      edges={edges}
      nodeTypes={NODE_TYPES}
      bounds={BOUNDS}
      onSelectNode={onSelect}
      onClear={() => onSelect(null)}
    />
  );
});
