import type { ReactNode } from "react";

/** Tabel yang menggulir di wadahnya sendiri; wadah bisa difokuskan agar terjangkau keyboard. */
export function ScrollTable({
  caption,
  head,
  tall = false,
  children,
}: {
  caption: string;
  head: string[];
  tall?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className={`relative overflow-auto rounded-card border border-border bg-surface ${tall ? "max-h-120" : ""}`}
    >
      <table className="w-full border-collapse text-left text-label font-normal">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-surface-muted">
          <tr>
            {head.map((label) => (
              <th
                key={label}
                scope="col"
                className="px-3 py-2 font-semibold whitespace-nowrap"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}

export function Cell({ children }: { children: ReactNode }) {
  return <td className="px-3 py-2 align-top">{children}</td>;
}

/** Tombol pada baris tabel untuk membuka detail atau berpindah posisi. */
export function RowButton({
  pressed,
  onClick,
  label,
  children,
}: {
  pressed?: boolean;
  onClick: () => void;
  label?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={onClick}
      className="min-h-8 min-w-8 rounded-input px-2 text-left font-semibold text-link underline-offset-2 hover:underline aria-pressed:bg-info-bg"
    >
      {children}
    </button>
  );
}
