import { ArrowRight, ReceiptText, RotateCw, Workflow } from "lucide-react";
import type { ApiError } from "../../api/errors";
import type { ActiveRun } from "../../hooks/useCpRun";
import { fixTargets } from "../../lib/fixTargets";
import { formatIdr, formatNumber, formatPercent } from "../../lib/format";
import { CATEGORIES, type Category } from "../../types/component";
import type { DisplayStatus, RunView } from "../../types/cp";
import { CATEGORY_VIEW } from "../catalog/categories";
import { SyntheticBadge } from "../catalog/SyntheticBadge";
import { Button, ButtonLink } from "../ui/Button";
import { Card } from "../ui/Card";
import { StatusBanner } from "../ui/StatusBanner";
import { PLAN_STATUS } from "./planView";
import { PreviousTag } from "./RunDetails";

const MESSAGES: Partial<Record<DisplayStatus, string>> = {
  IDLE: "Terapkan anggaran untuk mulai menghitung.",
  PENDING: "Hasil sebelumnya tidak berlaku untuk input ini.",
  PARTIAL:
    "Masih ada kategori dengan lebih dari satu kandidat. Lanjutkan memilih komponen.",
  COMPLETE: "Delapan komponen, 13 constraint, dan rencana lolos pemeriksaan.",
};

/** Mengirim ulang input yang sama hanya berguna bila penyebabnya bukan input itu sendiri. */
const canRetry = (error: ApiError) =>
  error.retryable ||
  error.kind === "INVALID_RESPONSE" ||
  error.kind === "UNKNOWN";

/** Hasil run untuk input saat ini. Semua angka berasal dari backend atau rekaman fixture. */
export function RunPanel({
  active: { status, run, error },
  previous,
  budgetIdr,
  onRetry,
  onEditBudget,
  onEditCategory,
  onReviewComponents,
}: {
  active: ActiveRun;
  /** Hasil untuk input yang sudah berubah; ditampilkan hanya bila belum ada hasil baru. */
  previous: RunView | null;
  budgetIdr: number | null;
  onRetry: () => void;
  onEditBudget: () => void;
  onEditCategory: (category: Category) => void;
  onReviewComponents: () => void;
}) {
  const conflict = run?.conflict;
  const targets = fixTargets(run, error);
  const actions = [
    error && canRetry(error) && (
      <Button key="retry" variant="secondary" onClick={onRetry}>
        <RotateCw aria-hidden />
        Coba lagi
      </Button>
    ),
    targets.budget && (
      <Button key="budget" variant="secondary" onClick={onEditBudget}>
        Ubah anggaran
      </Button>
    ),
    ...targets.categories.map((category) => (
      <Button
        key={category}
        variant="secondary"
        onClick={() => onEditCategory(category)}
      >
        {run && !run.input.selections[category] ? "Tinjau" : "Ubah"}{" "}
        {CATEGORY_VIEW[category].label}
      </Button>
    )),
    targets.allComponents && (
      <Button key="all" variant="secondary" onClick={onReviewComponents}>
        Tinjau komponen
      </Button>
    ),
  ].filter(Boolean);

  return (
    <Card>
      <section aria-labelledby="hasil-cp" className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="hasil-cp" className="text-h3">
            Hasil pemeriksaan
          </h2>
          {run?.synthetic && <SyntheticBadge />}
        </div>
        <StatusBanner
          status={status}
          action={
            actions.length > 0 && (
              <div className="flex flex-wrap gap-2">{actions}</div>
            )
          }
        >
          {conflict?.ruleId && (
            <span className="font-semibold">{conflict.ruleId}: </span>
          )}
          {conflict?.message ?? error?.message ?? MESSAGES[status]}
          {conflict && conflict.conflictingSkus.length > 0 && (
            <p className="mt-1 wrap-anywhere">
              SKU terkait: {conflict.conflictingSkus.join(", ")}
            </p>
          )}
          {error && error.details.length > 0 && (
            <ul className="mt-1 list-disc pl-4">
              {error.details.map(({ field, message }) => (
                <li key={`${field}-${message}`}>{message}</li>
              ))}
            </ul>
          )}
        </StatusBanner>
        <dl className="grid gap-2 text-label">
          <Row label="Anggaran">
            {budgetIdr === null ? "Belum diisi" : formatIdr(budgetIdr)}
          </Row>
        </dl>
        {(run || !previous) && <Facts run={run} />}
        {!run && previous && (
          <div className="grid gap-3 rounded-card bg-surface-muted p-4">
            <div>
              <PreviousTag />
              <p className="mt-2 text-label font-normal wrap-anywhere text-text-secondary">
                {describeInput(previous)}
              </p>
            </div>
            <Facts run={previous} />
          </div>
        )}
      </section>
    </Card>
  );
}

function describeInput({ input }: RunView): string {
  const skus = CATEGORIES.flatMap((key) => input.selections[key] ?? []);
  return `Untuk anggaran ${formatIdr(input.budgetIdr)}, ${skus.length > 0 ? skus.join(", ") : "tanpa pilihan komponen"}.`;
}

function Facts({ run }: { run: RunView | null }) {
  const idr = (value: number | null | undefined) =>
    value === null || value === undefined ? "Belum tersedia" : formatIdr(value);
  const metrics = run?.metrics;
  const plan = run?.plan;
  const threats = plan?.threats.filter(({ status }) => status === "OPEN") ?? [];
  const final = run?.status === "COMPLETE";
  return (
    <div className="grid gap-3">
      <dl className="grid gap-2 text-label">
        <Row label="Subtotal pilihan Anda">{idr(run?.explicitSubtotalIdr)}</Row>
        <Row label="Batas bawah (bukan total final)">
          {idr(run?.lowerBoundIdr)}
        </Row>
        <Row label="Total final">
          {final ? idr(run.finalTotalIdr) : "Belum final"}
        </Row>
        {final && (
          <Row label="Sisa anggaran">{idr(run.remainingBudgetIdr)}</Row>
        )}
        <Row label="Estimasi kebutuhan PSU">
          {run?.estimatedRequiredPsuW != null
            ? `${formatNumber(run.estimatedRequiredPsuW)} W`
            : "Belum tersedia"}
        </Row>
        <Row label="Kandidat tersisa">
          {metrics
            ? `${formatNumber(metrics.remaining)} dari ${formatNumber(metrics.initial)}`
            : "Belum tersedia"}
        </Row>
      </dl>
      {metrics && (
        <DomainSteps
          steps={[
            ["Awal", metrics.initial],
            ["Setelah pilihan", metrics.afterBinding],
            ["Setelah propagasi", metrics.remaining],
          ]}
        />
      )}
      {run && (
        <dl className="grid gap-2 text-label">
          {metrics && (
            <Row label="Reduksi oleh CP">
              {metrics.propagationReductionPct === null
                ? "N/A"
                : formatPercent(metrics.propagationReductionPct)}
            </Row>
          )}
          <Row label="Rencana perakitan">
            {plan ? PLAN_STATUS[plan.status] : "Belum tersedia"}
          </Row>
          {plan && plan.openGoals.length > 0 && (
            <Row label="Goal terbuka">{plan.openGoals.join(", ")}</Row>
          )}
          {threats.length > 0 && (
            <Row label="Ancaman terbuka">
              {threats.map(({ reason }) => reason).join(" ")}
            </Row>
          )}
        </dl>
      )}
      {final && (
        <ButtonLink to={`/summary?runId=${encodeURIComponent(run.runId)}`}>
          <ReceiptText aria-hidden />
          Lihat ringkasan
        </ButtonLink>
      )}
      {run && (
        <ButtonLink
          variant="secondary"
          to={`/visualizer?runId=${encodeURIComponent(run.runId)}`}
        >
          <Workflow aria-hidden />
          Lihat proses CP
        </ButtonLink>
      )}
    </div>
  );
}

/** Ukuran domain berurutan; panah hanya hiasan karena setiap angka punya labelnya sendiri. */
function DomainSteps({ steps }: { steps: [label: string, value: number][] }) {
  return (
    <dl className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-label">
      {steps.map(([label, value], index) => (
        <div key={label} className="flex flex-col justify-between">
          <dt className="font-normal text-text-secondary">{label}</dt>
          <dd className="flex items-center justify-between text-metric tabular-nums">
            {formatNumber(value)}
            {index < steps.length - 1 && (
              <ArrowRight
                aria-hidden
                className="size-4 shrink-0 text-text-muted"
              />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Row({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4">
      <dt className="font-normal text-text-secondary">{label}</dt>
      <dd className="wrap-anywhere tabular-nums">{children}</dd>
    </div>
  );
}
