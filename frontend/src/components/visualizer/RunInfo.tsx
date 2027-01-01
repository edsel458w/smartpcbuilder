import type { ReactNode } from "react";
import { formatIdr, formatNumber, formatPercent } from "../../lib/format";
import type { RunView } from "../../types/cp";
import { SyntheticBadge } from "../catalog/SyntheticBadge";
import { RunOutcome } from "../run/RunOutcome";
import { Card } from "../ui/Card";

/** Identitas dan hasil akhir run; tidak berubah selama replay. */
export function RunInfo({ run, tag }: { run: RunView; tag: ReactNode }) {
  const { metrics } = run;
  const number = (value: number | null | undefined, unit = "") =>
    value == null ? "N/A" : `${formatNumber(value)}${unit}`;
  return (
    <section aria-label="Informasi run" className="grid gap-4">
      <RunOutcome run={run} />
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          {tag}
          {run.synthetic && <SyntheticBadge />}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-label sm:grid-cols-4">
          <Fact label="ID run">{run.runId}</Fact>
          <Fact label="Versi katalog">{run.input.version}</Fact>
          <Fact label="Versi aturan">{run.rulesVersion}</Fact>
          <Fact label="Anggaran">{formatIdr(run.input.budgetIdr)}</Fact>
        </dl>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border pt-3 text-label sm:grid-cols-3 lg:grid-cols-6">
          <Fact label="Kandidat awal">{number(metrics?.initial)}</Fact>
          <Fact label="Setelah pilihan">{number(metrics?.afterBinding)}</Fact>
          <Fact label="Setelah propagasi">{number(metrics?.remaining)}</Fact>
          <Fact label="Reduksi oleh CP">
            {metrics?.propagationReductionPct == null
              ? "N/A"
              : formatPercent(metrics.propagationReductionPct)}
          </Fact>
          <Fact label="Iterasi">{number(metrics?.iterations)}</Fact>
          <Fact label="Waktu eksekusi">
            {number(metrics?.durationMs, " ms")}
          </Fact>
        </dl>
      </Card>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <dt className="font-normal text-text-secondary">{label}</dt>
      <dd className="font-semibold wrap-anywhere tabular-nums">{children}</dd>
    </div>
  );
}
