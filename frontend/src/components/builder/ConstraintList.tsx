import { CATEGORIES } from "../../types/component";
import { RULE_IDS, type RunView } from "../../types/cp";
import { CATEGORY_VIEW } from "../catalog/categories";
import { Card } from "../ui/Card";
import { Tag } from "../ui/Tag";
import { CONSTRAINT_VIEW, RULE_LABELS } from "./constraintView";

/** Hasil C01–C13 apa adanya dari backend, termasuk aturan yang tidak dilaporkan. */
export function ConstraintList({ run }: { run: RunView }) {
  const rules = RULE_IDS.map((ruleId) => {
    const result = run.constraints.find((item) => item.ruleId === ruleId);
    return { ruleId, result, state: result?.state ?? "MISSING" } as const;
  });
  const states = ["FAIL", "PASS", "UNKNOWN", "MISSING"] as const;
  const counts = states
    .map((state) => ({
      state,
      count: rules.filter((rule) => rule.state === state).length,
    }))
    .filter(({ count }) => count > 0);
  return (
    <Card>
      <p className="font-semibold tabular-nums">
        {counts
          .map(
            ({ state, count }) =>
              `${count} ${CONSTRAINT_VIEW[state].label.toLowerCase()}`,
          )
          .join(", ")}
      </p>
      <ul
        aria-label="Hasil constraint C01 sampai C13"
        className="mt-3 divide-y divide-border"
      >
        {rules.map(({ ruleId, result, state }) => {
          const { label, tone, Icon } = CONSTRAINT_VIEW[state];
          return (
            <li
              key={ruleId}
              className="grid gap-2 py-3 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4"
            >
              <div>
                <p className="font-semibold">
                  <span className="font-mono text-code">{ruleId}</span>{" "}
                  {RULE_LABELS[ruleId]}
                </p>
                {result && (
                  <>
                    <p className="text-label font-normal text-text-secondary">
                      {result.scope.length === CATEGORIES.length
                        ? "Semua kategori"
                        : result.scope
                            .map((key) => CATEGORY_VIEW[key].label)
                            .join(", ")}
                    </p>
                    <p className="mt-1 text-label font-normal wrap-anywhere">
                      {result.reason}
                    </p>
                  </>
                )}
              </div>
              <div>
                <Tag tone={tone} Icon={Icon}>
                  {label}
                </Tag>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
