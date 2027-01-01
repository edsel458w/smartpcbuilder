import type { Frame } from "../../lib/trace";
import { CATEGORIES } from "../../types/component";
import { RULE_IDS, type RunView, type TraceEvent } from "../../types/cp";
import { CONSTRAINT_VIEW, RULE_LABELS } from "../builder/constraintView";
import { CATEGORY_VIEW } from "../catalog/categories";
import { Tag } from "../ui/Tag";
import { Cell, RowButton, ScrollTable } from "./ScrollTable";
import { VARIABLE_VIEW, variableState } from "./variableState";

/** Isi yang sama dengan graph domain dalam bentuk tabel. */
export function DomainTable({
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
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid gap-5">
      <ScrollTable
        caption="Domain delapan variabel"
        head={["Variabel", "Awal", "Kini", "Kandidat", "Keadaan"]}
      >
        {CATEGORIES.map((category) => {
          const view = VARIABLE_VIEW[variableState(run, frame, category)];
          const domain = frame.domains?.[category];
          return (
            <tr key={category}>
              <Cell>
                <RowButton
                  pressed={selected === category}
                  onClick={() => onSelect(category)}
                >
                  {CATEGORY_VIEW[category].label}
                </RowButton>
              </Cell>
              <Cell>{run.initialDomains?.[category].length ?? "N/A"}</Cell>
              <Cell>{domain?.length ?? "N/A"}</Cell>
              <Cell>{domain?.join(", ") || "Tidak ada"}</Cell>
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
        caption="Constraint C01 sampai C13"
        head={["Constraint", "Aturan", "Scope", "Hasil akhir run"]}
      >
        {RULE_IDS.map((ruleId) => {
          const result = run.constraints.find((item) => item.ruleId === ruleId);
          const view = CONSTRAINT_VIEW[result?.state ?? "MISSING"];
          return (
            <tr key={ruleId}>
              <Cell>
                <RowButton
                  pressed={selected === ruleId}
                  onClick={() => onSelect(ruleId)}
                >
                  {ruleId}
                </RowButton>
                {event?.ruleId === ruleId && " (aktif)"}
              </Cell>
              <Cell>{RULE_LABELS[ruleId]}</Cell>
              <Cell>{result?.scope.join(", ") ?? "Tidak dikirim"}</Cell>
              <Cell>
                {isFinal ? (
                  <Tag tone={view.tone} Icon={view.Icon}>
                    {view.label}
                  </Tag>
                ) : (
                  "Tampil di akhir replay"
                )}
              </Cell>
            </tr>
          );
        })}
      </ScrollTable>
    </div>
  );
}
