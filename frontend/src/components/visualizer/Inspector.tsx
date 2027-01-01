import type { ReactNode } from "react";
import { formatIdr } from "../../lib/format";
import type { Frame } from "../../lib/trace";
import { CATEGORIES, type Category } from "../../types/component";
import type { RuleId, RunView, TraceEvent } from "../../types/cp";
import type { PlanView } from "../../types/plan";
import {
  CONSTRAINT_VIEW,
  RULE_CONDITIONS,
  RULE_LABELS,
} from "../builder/constraintView";
import { CATEGORY_VIEW } from "../catalog/categories";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Tag } from "../ui/Tag";
import { domainChange, eventLabel } from "./eventView";
import { NODE_STATUS } from "./nodeStatus";
import type { PlanSelection } from "./planModel";
import { VARIABLE_VIEW, variableState } from "./variableState";

/** Panel detail; tanpa pilihan, isinya event pada posisi replay. */
export function Inspector({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <Card>
      <section
        aria-label="Detail"
        className="grid gap-3 text-label font-normal wrap-anywhere"
      >
        <h2 className="text-h3">{title}</h2>
        {children}
        {onClose && (
          <div>
            <Button variant="secondary" onClick={onClose}>
              Tutup detail
            </Button>
          </div>
        )}
      </section>
    </Card>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-text-secondary">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  if (items.length === 0) return "Tidak ada";
  return (
    <ul className="max-h-60 list-disc overflow-y-auto pl-5 font-mono text-code">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

const scopeText = (scope: Category[]) =>
  scope.length === CATEGORIES.length
    ? "Semua kategori"
    : scope.map((key) => CATEGORY_VIEW[key].label).join(", ");

export function EventDetail({ event }: { event: TraceEvent }) {
  return (
    <dl className="grid gap-3">
      <Fact label="Jenis">
        {eventLabel(event.eventType)}{" "}
        <span className="font-mono text-code">({event.eventType})</span>
      </Fact>
      {event.passNo !== null && <Fact label="Pass">{event.passNo}</Fact>}
      {event.ruleId && (
        <Fact label="Constraint">
          {event.ruleId} {RULE_LABELS[event.ruleId]}
        </Fact>
      )}
      {domainChange(event) && (
        <Fact label="Jumlah kandidat">{domainChange(event)}</Fact>
      )}
      {event.removedSkus.length > 0 && (
        <Fact label="SKU dihapus dari domain">
          {event.removedSkus.join(", ")}
        </Fact>
      )}
      <Fact label="Keterangan dari log">{event.reason}</Fact>
    </dl>
  );
}

export function VariableDetail({
  run,
  frame,
  events,
  category,
}: {
  run: RunView;
  frame: Frame;
  /** Event sampai posisi yang sedang ditampilkan. */
  events: TraceEvent[];
  category: Category;
}) {
  const view = VARIABLE_VIEW[variableState(run, frame, category)];
  const domain = frame.domains?.[category];
  const skus = run.initialDomains?.[category] ?? domain ?? [];
  const removal = (sku: string) => {
    const event = events.find(
      ({ variable, removedSkus }) =>
        variable === category && removedSkus.includes(sku),
    );
    if (!event) return "Dihapus; event tidak tercatat.";
    return event.eventType === "USER_BINDING"
      ? `Di luar pilihan Anda (event ${event.seq}).`
      : `Dihapus pada event ${event.seq}${event.ruleId ? ` oleh ${event.ruleId}` : ""}: ${event.reason}`;
  };
  return (
    <>
      <div>
        <Tag tone={view.tone} Icon={view.Icon}>
          {view.label}
        </Tag>
      </div>
      <dl className="grid gap-3">
        <Fact label="Kandidat awal → kini">
          {run.initialDomains?.[category].length ?? "N/A"} →{" "}
          {domain?.length ?? "N/A"}
        </Fact>
        <Fact label="Constraint terkait">
          {run.constraints
            .filter(({ scope }) => scope.includes(category))
            .map(({ ruleId }) => ruleId)
            .join(", ") || "Tidak dikirim"}
        </Fact>
      </dl>
      <ul aria-label="Kandidat" className="grid gap-2">
        {skus.map((sku) => (
          <li key={sku} className="border-t border-border pt-2">
            <p className="font-mono text-code font-semibold">{sku}</p>
            <p>{domain?.includes(sku) ? "Ada di domain." : removal(sku)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export function RuleDetail({
  run,
  events,
  isFinal,
  ruleId,
}: {
  run: RunView;
  events: TraceEvent[];
  isFinal: boolean;
  ruleId: RuleId;
}) {
  const result = run.constraints.find((item) => item.ruleId === ruleId);
  const view = CONSTRAINT_VIEW[result?.state ?? "MISSING"];
  const removals = events.filter(
    (event) => event.ruleId === ruleId && event.removedSkus.length > 0,
  );
  return (
    <>
      <dl className="grid gap-3">
        <Fact label="Aturan">{RULE_CONDITIONS[ruleId]}</Fact>
        <Fact label="Scope">
          {result ? scopeText(result.scope) : "Tidak dikirim untuk run ini"}
        </Fact>
        {ruleId === "C13" && (
          <Fact label="Anggaran run">{formatIdr(run.input.budgetIdr)}</Fact>
        )}
      </dl>
      <div>
        <p className="text-text-secondary">Eliminasi sampai posisi ini</p>
        {removals.length === 0 ? (
          <p>Belum ada kandidat yang dihapus oleh aturan ini.</p>
        ) : (
          <ul aria-label={`Eliminasi oleh ${ruleId}`} className="grid gap-2">
            {removals.map((event) => (
              <li key={event.seq}>
                <b>
                  Event {event.seq}: {domainChange(event)}
                </b>
                <br />
                {event.removedSkus.join(", ")}. {event.reason}
              </li>
            ))}
          </ul>
        )}
      </div>
      {isFinal && (
        <div className="grid gap-2">
          <p className="text-text-secondary">Hasil akhir run</p>
          <div>
            <Tag tone={view.tone} Icon={view.Icon}>
              {view.label}
            </Tag>
          </div>
          {result && <p>{result.reason}</p>}
        </div>
      )}
    </>
  );
}

/** Detail operator (PAD) atau link; item harus ada pada plan yang sedang ditampilkan. */
export function PlanInspector({
  plan,
  item: { kind, id },
  onClose,
}: {
  plan: PlanView;
  item: PlanSelection;
  onClose: () => void;
}) {
  if (kind === "edge") {
    const edge = plan.edges.find((item) => item.id === id);
    if (!edge) return null;
    const operator = (nodeId: string) =>
      plan.nodes.find((node) => node.id === nodeId)?.operator ?? nodeId;
    const causal = edge.kind === "CAUSAL";
    const threats = plan.threats.filter((item) => item.causalEdgeId === id);
    return (
      <Inspector
        title={causal ? "Causal link" : "Ordering constraint"}
        onClose={onClose}
      >
        <dl className="grid gap-3">
          <Fact label={causal ? "Penyedia → pemakai" : "Urutan"}>
            {operator(edge.source)} {causal ? "→" : "harus sebelum"}{" "}
            {operator(edge.target)}
          </Fact>
          {edge.predicate !== null && (
            <Fact label="Predikat">
              <code className="font-mono text-code">{edge.predicate}</code>
            </Fact>
          )}
          <Fact label="ID">{edge.id}</Fact>
          {threats.length > 0 && (
            <Fact label="Ancaman">
              {threats.map(({ reason }) => reason).join(" ")}
            </Fact>
          )}
        </dl>
      </Inspector>
    );
  }
  const node = plan.nodes.find((item) => item.id === id);
  if (!node) return null;
  const view = NODE_STATUS[node.status];
  const threats = plan.threats.filter((item) => item.nodeId === id);
  return (
    <Inspector title={node.operator} onClose={onClose}>
      <div>
        <Tag tone={view.tone} Icon={view.Icon}>
          {view.label}
        </Tag>
      </div>
      <dl className="grid gap-3">
        <Fact label="P · Preconditions">
          <List items={node.preconditions} />
        </Fact>
        <Fact label="A · Add effects">
          <List items={node.add} />
        </Fact>
        <Fact label="D · Delete effects">
          <List items={node.delete} />
        </Fact>
        <Fact label="Binding">
          <List
            items={Object.entries(node.bindings).map(
              ([key, value]) => `${key} = ${value}`,
            )}
          />
        </Fact>
        {threats.length > 0 && (
          <Fact label="Mengancam">
            {threats.map(({ reason }) => reason).join(" ")}
          </Fact>
        )}
      </dl>
    </Inspector>
  );
}
