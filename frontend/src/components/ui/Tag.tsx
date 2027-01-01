import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { TONES } from "./status";

/** Label kecil bermakna: selalu ikon dan teks, tidak pernah warna saja. */
export function Tag({
  tone,
  Icon,
  children,
}: {
  tone: keyof typeof TONES;
  Icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label ${TONES[tone]}`}
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {children}
    </span>
  );
}
