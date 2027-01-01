import { ExternalLink } from "lucide-react";
import type { ComponentRecord } from "../../types/component";

/** Tautan sumber data produk; adapter hanya meneruskan URL http(s). */
export function SourceLink({ item }: { item: ComponentRecord }) {
  if (!item.sourceUrl) return "Tidak tersedia";
  return (
    <a
      href={item.sourceUrl}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 text-link underline"
    >
      Halaman sumber
      <ExternalLink aria-hidden className="size-4 shrink-0" />
      <span className="sr-only">{item.name} (tab baru)</span>
    </a>
  );
}
