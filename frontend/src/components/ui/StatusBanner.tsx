import type { ReactNode } from "react";
import type { DisplayStatus } from "../../types/cp";
import { STATUS_VIEW } from "./status";

const URGENT: DisplayStatus[] = [
  "CONFLICT",
  "PLAN_CONFLICT",
  "DATA_INCOMPLETE",
  "ERROR",
];

export function StatusBanner({
  status,
  title,
  heading = false,
  children,
  action,
}: {
  status: DisplayStatus;
  /** Pengganti label status bila penyebabnya bukan perhitungan. */
  title?: string;
  /** Judul sebagai h2 bila banner membuka isi halaman. */
  heading?: boolean;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const { label, tone, Icon } = STATUS_VIEW[status];
  const Title = heading ? "h2" : "p";
  return (
    <div
      role={URGENT.includes(status) ? "alert" : "status"}
      className={`flex flex-wrap items-center gap-4 rounded-card p-4 ${tone}`}
    >
      <Icon
        aria-hidden
        className={`size-6 shrink-0 self-start ${status === "PENDING" ? "animate-spin" : ""}`}
      />
      <div className="min-w-0 flex-1 basis-48">
        <Title className={heading ? "text-h3" : "font-semibold"}>
          {title ?? label}
        </Title>
        {children && <div className="text-label">{children}</div>}
      </div>
      {action}
    </div>
  );
}
