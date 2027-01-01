import type { ReactNode } from "react";
import type { RunView } from "../../types/cp";
import { StatusBanner } from "../ui/StatusBanner";

const MESSAGES: Record<RunView["status"], string> = {
  PARTIAL:
    "Masih ada kategori dengan beberapa kandidat. Kandidat yang tersisa belum tentu membentuk rakitan lengkap.",
  COMPLETE: "Delapan komponen, 13 constraint, dan rencana lolos pemeriksaan.",
  CONFLICT: "Pilihan dan constraint bertentangan.",
  PLAN_CONFLICT: "Rencana tidak dapat divalidasi.",
  DATA_INCOMPLETE: "Data katalog tidak cukup untuk memeriksa semua aturan.",
};

/** Status akhir run dan alasannya dari backend. */
export function RunOutcome({
  run: { status, conflict },
  heading,
  action,
}: {
  run: RunView;
  /** Status sebagai judul bagian. */
  heading?: boolean;
  action?: ReactNode;
}) {
  return (
    <StatusBanner status={status} heading={heading} action={action}>
      {conflict?.ruleId && (
        <span className="font-semibold">{conflict.ruleId}: </span>
      )}
      {conflict?.message ?? MESSAGES[status]}
      {conflict && conflict.conflictingSkus.length > 0 && (
        <p className="mt-1 wrap-anywhere">
          SKU terkait: {conflict.conflictingSkus.join(", ")}
        </p>
      )}
    </StatusBanner>
  );
}
