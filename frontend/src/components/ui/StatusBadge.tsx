import type { DisplayStatus } from "../../types/cp";
import { STATUS_VIEW } from "./status";

/** Hanya menampilkan status; bukti COMPLETE harus diperiksa pemanggil sebelum diteruskan. */
export function StatusBadge({ status }: { status: DisplayStatus }) {
  const { label, tone, Icon } = STATUS_VIEW[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label ${tone}`}
    >
      <Icon
        aria-hidden
        className={`size-4 shrink-0 ${status === "PENDING" ? "animate-spin" : ""}`}
      />
      {label}
    </span>
  );
}
