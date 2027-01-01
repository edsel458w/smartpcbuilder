import { useQuery } from "@tanstack/react-query";
import { CircleCheck, History, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router";
import { apiClient } from "../../api/client";
import { toApiError } from "../../api/errors";
import { queries } from "../../api/queries";
import { useActiveRun, usePreviousRun } from "../../hooks/useCpRun";
import { useBuildStore } from "../../stores/buildStore";
import type { RunView } from "../../types/cp";
import { ButtonLink } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";
import { StatusBanner } from "../ui/StatusBanner";
import { Tag } from "../ui/Tag";

type RunPath = "/visualizer" | "/summary";

const runLink = (path: RunPath, runId: string) =>
  `${path}?runId=${encodeURIComponent(runId)}`;

interface GateProps {
  path: RunPath;
  /** Keadaan tanpa run. */
  Icon: LucideIcon;
  emptyMessage: string;
  children: (run: RunView) => ReactNode;
}

/** Run dari `?runId=`, atau run untuk input Builder saat ini bila parameter itu tidak ada. */
export function RunGate(props: GateProps) {
  const [params] = useSearchParams();
  const runId = params.get("runId");
  return runId ? (
    <LinkedRun runId={runId}>{props.children}</LinkedRun>
  ) : (
    <CurrentRun {...props} />
  );
}

function CurrentRun({ path, Icon, emptyMessage, children }: GateProps) {
  const { status, run, error } = useActiveRun();
  const previous = usePreviousRun();
  const previousLink = previous && (
    <ButtonLink to={runLink(path, previous.runId)} variant="secondary">
      Lihat hasil sebelumnya
    </ButtonLink>
  );
  if (run) return children(run);
  if (error)
    return (
      <StatusBanner status="ERROR" action={previousLink}>
        {error.message} Perbaiki atau kirim ulang dari Rakit PC.
      </StatusBanner>
    );
  if (status === "PENDING")
    return <StatusBanner status="PENDING" action={previousLink} />;
  return (
    <EmptyState
      Icon={Icon}
      title="Belum ada run"
      message={emptyMessage}
      action={<ButtonLink to="/builder">Buka Rakit PC</ButtonLink>}
    />
  );
}

/** Run dari URL: hanya dibaca, rakitan di Builder tidak disentuh. */
function LinkedRun({
  runId,
  children,
}: {
  runId: string;
  children: GateProps["children"];
}) {
  const { data, error, refetch } = useQuery(queries.run(runId));
  if (data) return children(data);
  if (error) {
    const { status, message } = toApiError(error);
    const missing = status === 404;
    return (
      <ErrorState
        title={missing ? "Run tidak ditemukan" : "Run gagal dimuat"}
        message={
          missing
            ? `Tidak ada run dengan ID ${runId}.${apiClient.mode === "fixture" ? " Pada mode demo, run baru hilang setelah halaman dimuat ulang." : ""}`
            : message
        }
        onRetry={missing ? undefined : () => void refetch()}
      />
    );
  }
  return (
    <div aria-busy className="grid gap-5">
      <span className="sr-only">Memuat run</span>
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-90 w-full" />
    </div>
  );
}

/** Membedakan run untuk input Builder saat ini dari run historis. */
export function RunOrigin({ run, path }: { run: RunView; path: RunPath }) {
  const activeRunId = useBuildStore((state) => state.activeRunId);
  if (run.runId === activeRunId)
    return (
      <Tag tone="info" Icon={CircleCheck}>
        Run aktif
      </Tag>
    );
  return (
    <>
      <Tag tone="neutral" Icon={History}>
        Run sebelumnya, hanya dibaca
      </Tag>
      {activeRunId && (
        <ButtonLink to={runLink(path, activeRunId)} variant="ghost">
          Buka run aktif
        </ButtonLink>
      )}
    </>
  );
}
