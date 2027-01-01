import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatNumber } from "../../lib/format";
import { Button } from "./Button";

export function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav
      aria-label="Halaman hasil"
      className="flex flex-wrap items-center justify-center gap-4"
    >
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft aria-hidden />
        Sebelumnya
      </Button>
      <p className="text-label text-text-secondary tabular-nums">
        {formatNumber(page)} / {formatNumber(pageCount)}
      </p>
      <Button
        variant="secondary"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        Berikutnya
        <ChevronRight aria-hidden />
      </Button>
    </nav>
  );
}
