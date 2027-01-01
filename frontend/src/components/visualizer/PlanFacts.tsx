import type { PlanView } from "../../types/plan";
import { PLAN_STATUS } from "../builder/planView";
import { Card } from "../ui/Card";

const THREAT_STATUS = { OPEN: "Terbuka", RESOLVED: "Teratasi" };

/** Status, goal, ancaman, dan perbaikan persis seperti dikirim; frontend tidak memperbaiki plan. */
export function PlanFacts({ plan }: { plan: PlanView }) {
  return (
    <Card>
      <dl className="grid gap-4 text-label font-normal sm:grid-cols-2">
        <div>
          <dt className="text-text-secondary">Status rencana</dt>
          <dd>
            {PLAN_STATUS[plan.status]}
            {plan.complete
              ? ", lengkap"
              : plan.status !== "UNBOUND" && ", belum lengkap"}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Goal terbuka</dt>
          <dd>{plan.openGoals.join(", ") || "Tidak ada"}</dd>
        </div>
        <div>
          <dt className="text-text-secondary">Ancaman</dt>
          <dd>
            {plan.threats.length === 0 ? (
              "Tidak ada yang tercatat"
            ) : (
              <ul className="list-disc pl-5">
                {plan.threats.map((threat) => (
                  <li key={threat.id}>
                    {THREAT_STATUS[threat.status]}: {threat.predicate}.{" "}
                    {threat.reason}
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Perbaikan</dt>
          <dd>
            {plan.repairs.length === 0 ? (
              "Tidak ada yang tercatat"
            ) : (
              <ul className="list-disc pl-5">
                {plan.repairs.map(({ threatId, action, reason }) => (
                  <li key={`${threatId}-${action}`}>
                    {action} untuk {threatId}. {reason}
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
