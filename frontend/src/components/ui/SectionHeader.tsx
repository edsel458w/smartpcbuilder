import type { ReactNode } from "react";

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-h2">{title}</h2>
        {description && (
          <p className="mt-1 text-text-secondary">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
