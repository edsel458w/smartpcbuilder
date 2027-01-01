import type { ReactNode } from "react";

/** Judul halaman: mengisi <title> dan menjadi target fokus saat route berubah (MainLayout). */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <title>{`${title} · Smart PC Builder`}</title>
      <div>
        <h1 tabIndex={-1} className="text-h1">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-prose text-text-secondary">{description}</p>
        )}
      </div>
      {actions}
    </div>
  );
}
