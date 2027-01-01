import { Table2, Workflow, Zap } from "lucide-react";
import { lazy, Suspense, useMemo, useState } from "react";
import { useReplay } from "../../hooks/useReplay";
import { useTrace } from "../../hooks/useTrace";
import { buildReplay, finalFrame } from "../../lib/trace";
import { CATEGORIES } from "../../types/component";
import { RULE_IDS, type RunView } from "../../types/cp";
import { RULE_LABELS } from "../builder/constraintView";
import { CATEGORY_VIEW } from "../catalog/categories";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ErrorState } from "../ui/ErrorState";
import { SectionHeader } from "../ui/SectionHeader";
import { Skeleton } from "../ui/Skeleton";
import { Tabs } from "../ui/Tabs";
import { DomainTable } from "./DomainTable";
import { EventLog } from "./EventLog";
import {
  EventDetail,
  Inspector,
  PlanInspector,
  RuleDetail,
  VariableDetail,
} from "./Inspector";
import { PlanFacts } from "./PlanFacts";
import type { PlanSelection } from "./planModel";
import { PlanTable } from "./PlanTable";
import { ReplayBar } from "./ReplayBar";

// React Flow hanya diunduh bila ada graph yang benar-benar ditampilkan.
const DomainGraph = lazy(() => import("./DomainGraph"));
const PlanGraph = lazy(() => import("./PlanGraph"));

export type VisualizerTab = "domain" | "plan";
const TABS: { value: VisualizerTab; label: string }[] = [
  { value: "domain", label: "Domain dan constraint" },
  { value: "plan", label: "Rencana parsial" },
];

/** Pasang `key` berisi runId: posisi replay dan pilihan detail hanya berlaku untuk satu run. */
export function Visualizer({
  run,
  tab,
  onTabChange,
}: {
  run: RunView;
  tab: VisualizerTab;
  onTabChange: (tab: VisualizerTab) => void;
}) {
  const { events: received, loading, error, retry } = useTrace(run.runId);
  const projection = useMemo(
    () => (loading || error ? null : buildReplay(run, received)),
    [run, received, loading, error],
  );
  const ready = projection?.problem === null ? projection : null;
  const replay = useReplay(ready?.frames.length ?? 0);

  const atEnd = useMemo(() => finalFrame(run), [run]);
  const frame = ready?.frames[replay.index] ?? atEnd;
  const event = ready?.events[replay.index] ?? null;
  // Tanpa replay yang sah, yang tampil adalah hasil akhir dari run.
  const isFinal = event === null || replay.index === replay.last;
  const seen = ready ? ready.events.slice(0, replay.index + 1) : received;

  const [asTable, setAsTable] = useState(false);
  const [domainItem, setDomainItem] = useState<string | null>(null);
  const [planItem, setPlanItem] = useState<PlanSelection | null>(null);

  const { plan, domains } = frame;
  const category = CATEGORIES.find((key) => key === domainItem);
  const rule = RULE_IDS.find((key) => key === domainItem);
  // Item bisa belum ada pada posisi replay yang lebih awal.
  const planned = [...(plan?.nodes ?? []), ...(plan?.edges ?? [])].some(
    ({ id }) => id === planItem?.id,
  );

  let inspector;
  if (tab === "domain" && category) {
    inspector = (
      <Inspector
        title={CATEGORY_VIEW[category].label}
        onClose={() => setDomainItem(null)}
      >
        <VariableDetail
          run={run}
          frame={frame}
          events={seen}
          category={category}
        />
      </Inspector>
    );
  } else if (tab === "domain" && rule) {
    inspector = (
      <Inspector
        title={`${rule} ${RULE_LABELS[rule]}`}
        onClose={() => setDomainItem(null)}
      >
        <RuleDetail run={run} events={seen} isFinal={isFinal} ruleId={rule} />
      </Inspector>
    );
  } else if (tab === "plan" && plan && planItem && planned) {
    inspector = (
      <PlanInspector
        plan={plan}
        item={planItem}
        onClose={() => setPlanItem(null)}
      />
    );
  } else {
    inspector = (
      <Inspector title={event ? `Event ${event.seq}` : "Detail"}>
        {event && <EventDetail event={event} />}
        <p className="text-text-secondary">
          Pilih{" "}
          {tab === "domain"
            ? "variabel atau constraint"
            : "operator atau garis penghubung"}{" "}
          untuk melihat detailnya.
        </p>
      </Inspector>
    );
  }

  return (
    <div className="grid gap-8">
      <Tabs
        id="visualizer"
        label="Jenis graph"
        tabs={TABS}
        value={tab}
        onChange={(value) => {
          replay.pause();
          onTabChange(value);
        }}
      >
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-label font-normal text-text-secondary">
                {event
                  ? `Posisi: event ${event.seq} dari ${run.eventCount}`
                  : "Posisi: hasil akhir run"}
              </p>
              <Button
                variant="secondary"
                aria-pressed={asTable}
                onClick={() => setAsTable(!asTable)}
              >
                {asTable ? <Workflow aria-hidden /> : <Table2 aria-hidden />}
                {asTable ? "Tampilkan graph" : "Tampilkan tabel"}
              </Button>
            </div>
            <Suspense fallback={<GraphFallback />}>
              {tab === "domain" ? (
                asTable ? (
                  <DomainTable
                    run={run}
                    frame={frame}
                    event={event}
                    isFinal={isFinal}
                    selected={domainItem}
                    onSelect={setDomainItem}
                  />
                ) : (
                  <>
                    <DomainGraph
                      run={run}
                      frame={frame}
                      event={event}
                      isFinal={isFinal}
                      selected={domainItem}
                      onSelect={setDomainItem}
                    />
                    <p className="text-label font-normal text-text-secondary">
                      Angka menunjukkan kandidat awal → kini. Kotak putus-putus
                      adalah constraint yang menghubungkan lebih dari dua
                      variabel sekaligus. Ikon{" "}
                      <Zap aria-hidden className="inline size-4" /> petir
                      menandai bagian yang disebut event saat ini.
                    </p>
                  </>
                )
              ) : plan && plan.nodes.length > 0 ? (
                asTable ? (
                  <PlanTable
                    plan={plan}
                    selected={planItem}
                    onSelect={setPlanItem}
                  />
                ) : (
                  <PlanGraph
                    plan={plan}
                    selected={planItem}
                    onSelect={setPlanItem}
                  />
                )
              ) : (
                <NoPlan run={run} isFinal={isFinal} />
              )}
            </Suspense>
            {tab === "plan" && plan && <PlanFacts plan={plan} />}
          </div>
          {inspector}
        </div>
      </Tabs>

      {loading && (
        <p role="status" className="text-text-secondary">
          Memuat log event… {received.length} dari {run.eventCount}
        </p>
      )}
      {error && (
        <ErrorState
          title="Log event gagal dimuat"
          message={`${error.message} Replay tersedia setelah seluruh log diterima; graph menampilkan hasil akhir run.`}
          onRetry={retry}
        />
      )}
      {projection?.problem && (
        <ErrorState
          title="Data trace tidak lengkap atau tidak konsisten"
          message={`${projection.problem} Replay dihentikan; graph menampilkan hasil akhir run dan log tetap dapat dibaca.`}
        />
      )}
      {event && (
        <ReplayBar
          replay={replay}
          event={event}
          remaining={
            domains &&
            CATEGORIES.reduce((sum, key) => sum + domains[key].length, 0)
          }
        />
      )}
      {received.length > 0 && (
        <section className="grid gap-5">
          <SectionHeader
            title="Log event"
            description="Catatan proses CP sesuai urutan dari run ini."
          />
          <EventLog
            events={received}
            currentSeq={event?.seq ?? null}
            onSeek={ready ? replay.seek : undefined}
          />
        </section>
      )}
    </div>
  );
}

function GraphFallback() {
  return (
    <div aria-busy>
      <span className="sr-only">Memuat graph</span>
      <Skeleton className="h-90 w-full lg:h-130" />
    </div>
  );
}

function NoPlan({ run, isFinal }: { run: RunView; isFinal: boolean }) {
  return (
    <Card variant="neutral">
      <p className="font-semibold">
        {isFinal
          ? run.plan
            ? "Rencana belum lengkap"
            : "Rencana tidak tersedia"
          : "Belum ada rencana pada event ini"}
      </p>
      <p className="mt-1 text-text-secondary">
        {!isFinal
          ? "Operator muncul setelah log mencatat penambahannya."
          : run.plan
            ? "Run ini belum menghasilkan operator, jadi tidak ada graph yang ditampilkan."
            : "Run ini tidak mengirim data rencana."}
      </p>
    </Card>
  );
}
