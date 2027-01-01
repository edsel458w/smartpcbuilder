import { useState } from "react";
import { useEliminations } from "../../hooks/useEliminations";
import { formatNumber } from "../../lib/format";
import { CATEGORIES, type Category } from "../../types/component";
import type { RunView } from "../../types/cp";
import { CATEGORY_VIEW } from "../catalog/categories";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { CandidateStatus, EliminationsError } from "./CandidateStatus";

const COLLAPSED = 6;

/** Domain setiap kategori sebelum dan sesudah propagasi, seperti dikirim backend. */
export function CandidateList({ run }: { run: RunView }) {
  const eliminations = useEliminations(run);
  const [expanded, setExpanded] = useState<Category[]>([]);
  return (
    <div className="grid gap-4">
      <EliminationsError {...eliminations} />
      <ul className="grid gap-4 md:grid-cols-2">
        {CATEGORIES.map((category) => {
          const { label, Icon } = CATEGORY_VIEW[category];
          const skus =
            run.initialDomains?.[category] ?? run.domains?.[category] ?? [];
          const shown = expanded.includes(category)
            ? skus
            : skus.slice(0, COLLAPSED);
          const sizes = [
            run.initialDomains,
            run.afterBindingDomains,
            // Domain belum dipropagasi bila pemeriksaan dihentikan.
            run.status === "DATA_INCOMPLETE" ? null : run.domains,
          ].map((domains) =>
            domains ? formatNumber(domains[category].length) : "N/A",
          );
          return (
            <li key={category} className="grid">
              <Card>
                <div className="flex items-start gap-3">
                  <Icon
                    aria-hidden
                    strokeWidth={1.5}
                    className="size-6 shrink-0 text-text-secondary"
                  />
                  <div>
                    <p className="font-semibold">{label}</p>
                    <p className="text-label font-normal text-text-secondary tabular-nums">
                      {`Awal ${sizes[0]}, setelah pilihan ${sizes[1]}, setelah propagasi ${sizes[2]}`}
                    </p>
                  </div>
                </div>
                <ul
                  aria-label={`Kandidat ${label}`}
                  className="mt-3 divide-y divide-border"
                >
                  {shown.map((sku) => (
                    <li key={sku} className="py-3 last:pb-0">
                      <p className="mb-1 font-mono text-code wrap-anywhere">
                        {sku}
                      </p>
                      <CandidateStatus
                        run={run}
                        category={category}
                        sku={sku}
                        eliminations={eliminations}
                      />
                    </li>
                  ))}
                </ul>
                {skus.length === 0 && (
                  <p className="mt-3 text-label font-normal text-text-muted">
                    Daftar kandidat tidak tersedia.
                  </p>
                )}
                {shown.length < skus.length && (
                  <Button
                    variant="ghost"
                    aria-label={`Tampilkan semua ${formatNumber(skus.length)} kandidat ${label}`}
                    onClick={() => setExpanded([...expanded, category])}
                  >
                    Tampilkan semua ({formatNumber(skus.length)})
                  </Button>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
