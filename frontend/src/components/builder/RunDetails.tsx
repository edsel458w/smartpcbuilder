import { History } from "lucide-react";
import type { ReactNode } from "react";
import type { DisplayStatus, RunView } from "../../types/cp";
import { Card } from "../ui/Card";
import { SectionHeader } from "../ui/SectionHeader";
import { Skeleton } from "../ui/Skeleton";
import { Tag } from "../ui/Tag";
import { CandidateList } from "./CandidateList";
import { ConstraintList } from "./ConstraintList";

export function PreviousTag() {
  return (
    <Tag tone="warning" Icon={History}>
      Hasil sebelumnya
    </Tag>
  );
}

/** Kandidat dan constraint dari run aktif, atau dari run sebelumnya dengan label. */
export function RunDetails({
  status,
  run,
  previous,
}: {
  status: DisplayStatus;
  run: RunView | null;
  previous: RunView | null;
}) {
  const shown = run ?? previous;
  const section = (
    title: string,
    description: string,
    content: (shown: RunView) => ReactNode,
  ) => (
    <section aria-label={title} className="grid gap-5">
      <SectionHeader
        title={title}
        description={description}
        action={!run && previous && <PreviousTag />}
      />
      {shown ? content(shown) : <NoRun status={status} />}
    </section>
  );
  return (
    <div className="grid gap-10">
      {section(
        "Kandidat per kategori",
        "Komponen yang masih tersedia dan yang tereliminasi beserta alasannya.",
        (data) => (
          <CandidateList key={data.runId} run={data} />
        ),
      )}
      {section(
        "Pemeriksaan constraint",
        "Hasil 13 aturan kecocokan dan anggaran.",
        (data) => (
          <ConstraintList run={data} />
        ),
      )}
    </div>
  );
}

function NoRun({ status }: { status: DisplayStatus }) {
  if (status === "PENDING")
    return (
      <div aria-busy className="grid gap-4">
        <span className="sr-only">Memuat hasil pemeriksaan</span>
        <Skeleton className="h-32 w-full" />
      </div>
    );
  return (
    <Card variant="neutral">
      <p className="text-text-secondary">
        {status === "ERROR"
          ? "Tidak ada hasil untuk input ini."
          : "Tersedia setelah anggaran diterapkan."}
      </p>
    </Card>
  );
}
