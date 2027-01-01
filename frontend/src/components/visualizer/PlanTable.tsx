import type { PlanView } from "../../types/plan";
import { Tag } from "../ui/Tag";
import { NODE_STATUS } from "./nodeStatus";
import type { PlanSelection } from "./planModel";
import { Cell, RowButton, ScrollTable } from "./ScrollTable";

const EDGE_LABEL = { ORDERING: "Ordering", CAUSAL: "Causal link" };

/** Isi yang sama dengan graph rencana dalam bentuk tabel. */
export function PlanTable({
  plan,
  selected,
  onSelect,
}: {
  plan: PlanView;
  selected: PlanSelection | null;
  onSelect: (item: PlanSelection) => void;
}) {
  const operator = (id: string) =>
    plan.nodes.find((node) => node.id === id)?.operator ?? id;
  const is = (kind: PlanSelection["kind"], id: string) =>
    selected?.kind === kind && selected.id === id;
  return (
    <div className="grid gap-5">
      <ScrollTable
        caption="Operator rencana"
        head={["Operator", "Binding", "Keadaan"]}
      >
        {plan.nodes.map((node) => {
          const view = NODE_STATUS[node.status];
          return (
            <tr key={node.id}>
              <Cell>
                <RowButton
                  pressed={is("node", node.id)}
                  onClick={() => onSelect({ kind: "node", id: node.id })}
                >
                  {node.operator}
                </RowButton>
              </Cell>
              <Cell>{Object.values(node.bindings).join(", ") || "-"}</Cell>
              <Cell>
                <Tag tone={view.tone} Icon={view.Icon}>
                  {view.label}
                </Tag>
              </Cell>
            </tr>
          );
        })}
      </ScrollTable>
      <ScrollTable
        tall
        caption="Ordering dan causal link"
        head={["Link", "Jenis", "Dari", "Ke", "Predikat"]}
      >
        {plan.edges.map((edge) => (
          <tr key={edge.id}>
            <Cell>
              <RowButton
                pressed={is("edge", edge.id)}
                onClick={() => onSelect({ kind: "edge", id: edge.id })}
              >
                {edge.id}
              </RowButton>
            </Cell>
            <Cell>{EDGE_LABEL[edge.kind]}</Cell>
            <Cell>{operator(edge.source)}</Cell>
            <Cell>{operator(edge.target)}</Cell>
            <Cell>{edge.predicate ?? "-"}</Cell>
          </tr>
        ))}
      </ScrollTable>
    </div>
  );
}
