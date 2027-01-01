import { Hourglass, Info, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { useSelectedComponent } from "../../hooks/useSelectedComponent";
import { fixTargets } from "../../lib/fixTargets";
import { formatIdr, formatNumber } from "../../lib/format";
import { useBuildStore } from "../../stores/buildStore";
import { CATEGORIES } from "../../types/component";
import { RULE_IDS, type RunView } from "../../types/cp";
import type { PlanView } from "../../types/plan";
import { ConstraintList } from "../builder/ConstraintList";
import { CATEGORY_VIEW } from "../catalog/categories";
import { SyntheticBadge } from "../catalog/SyntheticBadge";
import { RunOrigin } from "../run/RunGate";
import { RunOutcome } from "../run/RunOutcome";
import { ButtonLink } from "../ui/Button";
import { Card } from "../ui/Card";
import { MetricCard } from "../ui/MetricCard";
import { SectionHeader } from "../ui/SectionHeader";
import { Tag } from "../ui/Tag";
import { PlanFacts } from "../visualizer/PlanFacts";
import { BuildTable } from "./BuildTable";

/** Isi satu run apa adanya; tidak menghitung ulang dan tidak mengirim run baru. */
export function Summary({ run }: { run: RunView }) {
  const isActive = useBuildStore((state) => state.activeRunId === run.runId);
  const complete = run.status === "COMPLETE";
  return (
    <>
      <div className="grid gap-4">
        {/* Jalan revisi hanya untuk run aktif: input run historis bukan isi Builder. */}
        <RunOutcome
          heading
          run={run}
          action={isActive && <ReviseLinks run={run} />}
        />
        <div className="flex flex-wrap items-center gap-2">
          <RunOrigin run={run} path="/summary" />
          {run.status === "PARTIAL" && (
            <Tag tone="warning" Icon={Hourglass}>
              Ringkasan sementara
            </Tag>
          )}
          {run.synthetic && <SyntheticBadge />}
          <p className="text-label font-normal wrap-anywhere text-text-secondary">
            {`ID run ${run.runId}, katalog ${run.input.version}, aturan ${run.rulesVersion}`}
          </p>
        </div>
      </div>
      <Section
        title="Biaya dan daya"
        description={
          complete
            ? "Total untuk delapan komponen di bawah."
            : "Angka sementara; total final belum tersedia."
        }
      >
        {complete ? <FinalMetrics run={run} /> : <InterimMetrics run={run} />}
      </Section>
      <Section
        title="Komponen"
        description="Pilihan Anda dibedakan dari komponen yang ditetapkan oleh CP."
      >
        <BuildTable key={run.runId} run={run} />
      </Section>
      <Section
        title="Pemeriksaan constraint"
        description="Hasil 13 aturan kecocokan dan anggaran."
      >
        <ConstraintList run={run} />
      </Section>
      <Section
        title="Rencana parsial"
        description="Operator, urutan, dan causal link yang dikirim bersama run ini."
        action={
          <ButtonLink
            variant="secondary"
            to={`/visualizer?runId=${encodeURIComponent(run.runId)}&tab=plan`}
          >
            <Workflow aria-hidden />
            Buka rencana di CP Visualizer
          </ButtonLink>
        }
      >
        {run.plan ? (
          <PlanOverview plan={run.plan} />
        ) : (
          <Card variant="neutral">
            <p className="text-text-secondary">
              Rencana tidak tersedia untuk run ini.
            </p>
          </Card>
        )}
      </Section>
      <Card variant="neutral">
        <div className="flex gap-3">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
          <p className="max-w-prose">
            Daya, dimensi, pendinginan, dan kompatibilitas adalah estimasi
            berdasarkan aturan dan data yang dimodelkan. Verifikasi spesifikasi
            resmi sebelum merakit.
          </p>
        </div>
      </Card>
    </>
  );
}

function Section({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="grid gap-5">
      <SectionHeader title={title} description={description} action={action} />
      {children}
    </section>
  );
}

const idr = (value: number | null) =>
  value === null ? null : formatIdr(value);
const watt = (value: number | null) =>
  value === null ? null : formatNumber(value);

function Metrics({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
  );
}

function PsuEstimate({ run }: { run: RunView }) {
  return (
    <MetricCard
      label="Estimasi kebutuhan PSU"
      value={watt(run.estimatedRequiredPsuW)}
      unit="W"
      description="Bukan ukuran konsumsi aktual"
    />
  );
}

/** Hanya untuk COMPLETE; schema sudah menolak COMPLETE yang buktinya tidak lengkap. */
function FinalMetrics({ run }: { run: RunView }) {
  const sku = run.domains?.PSU[0];
  const { data, isLoading } = useSelectedComponent(
    run.input.version,
    "PSU",
    sku,
  );
  const rating = data?.specs.wattage_w;
  const passed = run.constraints.filter(({ state }) => state === "PASS").length;
  return (
    <Metrics>
      <MetricCard label="Total harga" value={idr(run.finalTotalIdr)} />
      <MetricCard label="Anggaran" value={idr(run.input.budgetIdr)} />
      <MetricCard label="Sisa anggaran" value={idr(run.remainingBudgetIdr)} />
      <PsuEstimate run={run} />
      <MetricCard
        label="Rating PSU terpilih"
        value={
          isLoading
            ? "Memuat…"
            : typeof rating === "number"
              ? `${formatNumber(rating)} W`
              : null
        }
        description={sku}
      />
      <MetricCard
        label="Aturan lulus"
        value={`${passed} dari ${RULE_IDS.length}`}
      />
    </Metrics>
  );
}

function InterimMetrics({ run }: { run: RunView }) {
  const open = CATEGORIES.filter(
    (category) => run.domains && run.domains[category].length > 1,
  );
  return (
    <Metrics>
      <MetricCard
        label="Batas bawah biaya"
        value={idr(run.lowerBoundIdr)}
        description="Bukan total final"
      />
      <MetricCard label="Anggaran" value={idr(run.input.budgetIdr)} />
      <MetricCard
        label="Subtotal pilihan Anda"
        value={idr(run.explicitSubtotalIdr)}
      />
      <PsuEstimate run={run} />
      {run.status === "PARTIAL" && (
        <MetricCard
          label="Kategori belum final"
          value={`${open.length} dari ${CATEGORIES.length}`}
          description={open
            .map((category) => CATEGORY_VIEW[category].label)
            .join(", ")}
        />
      )}
    </Metrics>
  );
}

function PlanOverview({ plan }: { plan: PlanView }) {
  const count = (kind: "ORDERING" | "CAUSAL") =>
    formatNumber(plan.edges.filter((edge) => edge.kind === kind).length);
  return (
    <div className="grid gap-3">
      <p className="tabular-nums">
        {plan.nodes.length === 0
          ? "Rencana belum lengkap; belum ada operator yang dikirim."
          : `${formatNumber(plan.nodes.length)} operator, ${count("ORDERING")} ordering, dan ${count("CAUSAL")} causal link.`}
      </p>
      <PlanFacts plan={plan} />
    </div>
  );
}

/** Tautan ke input yang disebut backend; perubahan tetap dilakukan pengguna di Builder. */
function ReviseLinks({ run }: { run: RunView }) {
  const targets = fixTargets(run, null);
  const links: [label: string, to: string][] = [];
  if (run.status === "COMPLETE") links.push(["Ubah build", "/builder"]);
  if (run.status === "PARTIAL") links.push(["Lanjutkan pemilihan", "/builder"]);
  if (targets.budget)
    links.push([
      targets.allComponents ? "Tinjau anggaran dan komponen" : "Ubah anggaran",
      "/builder",
    ]);
  for (const category of targets.categories)
    links.push([
      `${run.input.selections[category] ? "Ubah" : "Tinjau"} ${CATEGORY_VIEW[category].label}`,
      `/builder?category=${category}`,
    ]);
  return (
    <div className="flex flex-wrap gap-2">
      {links.map(([label, to]) => (
        <ButtonLink key={label} variant="secondary" to={to}>
          {label}
        </ButtonLink>
      ))}
    </div>
  );
}
