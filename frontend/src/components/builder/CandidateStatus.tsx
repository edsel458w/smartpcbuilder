import type { Eliminations } from "../../hooks/useEliminations";
import { candidateState } from "../../lib/candidates";
import type { Category } from "../../types/component";
import type { RunView } from "../../types/cp";
import { ErrorState } from "../ui/ErrorState";
import { Tag } from "../ui/Tag";
import { candidateTags } from "./candidateView";

/** Status satu SKU beserta alasan eliminasi dari log run. */
export function CandidateStatus({
  run,
  category,
  sku,
  eliminations,
}: {
  run: RunView;
  category: Category;
  sku: string;
  eliminations: Eliminations;
}) {
  return (
    <>
      <div className="flex flex-wrap gap-1">
        {candidateTags(run, category, sku).map(({ label, tone, Icon }) => (
          <Tag key={label} tone={tone} Icon={Icon}>
            {label}
          </Tag>
        ))}
      </div>
      {candidateState(run, category, sku) === "ELIMINATED" && (
        <p className="mt-1 text-label font-normal wrap-anywhere">
          {eliminations.explain(category, sku)}
        </p>
      )}
    </>
  );
}

export function EliminationsError({ failed, reload }: Eliminations) {
  return (
    failed && (
      <ErrorState
        message="Alasan eliminasi gagal dimuat. Status kandidat tetap berlaku."
        onRetry={reload}
        retryLabel="Muat ulang alasan"
      />
    )
  );
}
