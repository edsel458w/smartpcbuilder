import { ReceiptText } from "lucide-react";
import { RunGate } from "../components/run/RunGate";
import { Summary } from "../components/summary/Summary";
import { ButtonLink } from "../components/ui/Button";
import { PageHeader } from "../components/ui/PageHeader";

export function SummaryPage() {
  return (
    <div className="grid gap-8">
      <PageHeader
        title="Ringkasan"
        description="Hasil konfigurasi, status constraint, dan rencana dari satu run."
        actions={
          <ButtonLink to="/builder" variant="secondary">
            Kembali ke Rakit PC
          </ButtonLink>
        }
      />
      <RunGate
        path="/summary"
        Icon={ReceiptText}
        emptyMessage="Ringkasan tersedia setelah konfigurasi dihitung di Rakit PC."
      >
        {(run) => <Summary run={run} />}
      </RunGate>
    </div>
  );
}
