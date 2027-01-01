import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  Icon,
  title,
  message,
  action,
}: {
  Icon: LucideIcon;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-card border border-border bg-surface px-4 py-12 text-center">
      <Icon aria-hidden className="size-8 text-text-muted" />
      <h2 className="mt-4 text-h3">{title}</h2>
      <p className="mt-2 max-w-prose text-text-secondary">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
