import { Workflow } from "lucide-react";
import { useSearchParams } from "react-router";
import { RunGate, RunOrigin } from "../components/run/RunGate";
import { ButtonLink } from "../components/ui/Button";
import { PageHeader } from "../components/ui/PageHeader";
import { RunInfo } from "../components/visualizer/RunInfo";
import { Visualizer } from "../components/visualizer/Visualizer";

export function VisualizerPage() {
  const [params, setParams] = useSearchParams();
  return (
    <div className="grid gap-8">
      <PageHeader
        title="CP Visualizer"
        description="Lihat bagaimana constraint mempersempit kandidat dan bagaimana rencana parsial disusun."
        actions={
          <ButtonLink to="/builder" variant="secondary">
            Kembali ke Rakit PC
          </ButtonLink>
        }
      />
      <RunGate
        path="/visualizer"
        Icon={Workflow}
        emptyMessage="Tentukan anggaran dan pilih komponen di Rakit PC untuk menghasilkan jejak yang dapat ditampilkan."
      >
        {(run) => (
          <>
            <RunInfo
              run={run}
              tag={<RunOrigin run={run} path="/visualizer" />}
            />
            <Visualizer
              key={run.runId}
              run={run}
              tab={params.get("tab") === "plan" ? "plan" : "domain"}
              onTabChange={(tab) =>
                setParams(
                  (current) => {
                    current.set("tab", tab);
                    return current;
                  },
                  { replace: true, preventScrollReset: true },
                )
              }
            />
          </>
        )}
      </RunGate>
    </div>
  );
}
