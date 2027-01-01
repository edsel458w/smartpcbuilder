import { useQuery } from "@tanstack/react-query";
import { SearchX } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { toApiError } from "../../api/errors";
import { queries } from "../../api/queries";
import { formatNumber } from "../../lib/format";
import type { Category, ComponentRecord } from "../../types/component";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Pagination } from "../ui/Pagination";
import { Skeleton } from "../ui/Skeleton";

const PAGE_SIZE = 12;
const GRID =
  "grid gap-4 @xl:grid-cols-2 @3xl:grid-cols-3 @3xl:gap-5 @6xl:grid-cols-4";

/** Satu halaman katalog beserta keadaan memuat, kosong, dan gagal. */
export function ProductResults({
  version,
  category,
  q,
  page,
  onPageChange,
  onClearFilters,
  children,
}: {
  version: string;
  category?: Category;
  q: string;
  page: number;
  onPageChange: (page: number) => void;
  onClearFilters: () => void;
  children: (item: ComponentRecord) => ReactNode;
}) {
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const { data, error, refetch } = useQuery(
    queries.components({ version, category, q, page, limit: PAGE_SIZE }),
  );
  const pageCount = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  let results: ReactNode;
  if (error && !data) {
    results = (
      <ErrorState
        message={toApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  } else if (!data) {
    results = (
      <div aria-hidden className={GRID}>
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <div className="flex gap-4 sm:flex-col">
              <Skeleton className="aspect-square w-24 shrink-0 sm:aspect-4/3 sm:w-full" />
              <div className="grid flex-1 gap-3">
                <Skeleton />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-11 w-full" />
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  } else if (data.total === 0) {
    results = (
      <EmptyState
        Icon={SearchX}
        title="Tidak ada hasil untuk filter ini"
        message="Ubah kata kunci atau tampilkan semua komponen lagi."
        action={
          <Button variant="secondary" onClick={onClearFilters}>
            Hapus filter
          </Button>
        }
      />
    );
  } else if (data.items.length === 0) {
    results = (
      <EmptyState
        Icon={SearchX}
        title="Halaman ini tidak ada"
        message={`Hasil hanya sampai halaman ${formatNumber(pageCount)}.`}
        action={
          <Button variant="secondary" onClick={() => onPageChange(1)}>
            Ke halaman pertama
          </Button>
        }
      />
    );
  } else {
    results = (
      <ul className={GRID}>
        {data.items.map((item) => (
          <li key={item.sku} className="grid">
            {children(item)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="@container grid gap-5">
      <h2 className="sr-only">Daftar komponen</h2>
      <p
        ref={summaryRef}
        tabIndex={-1}
        role="status"
        className="text-label text-text-secondary"
      >
        {data && `${formatNumber(data.total)} komponen`}
        {data && pageCount > 1 && `, halaman ${formatNumber(page)}`}
        {!data && !error && "Memuat komponen…"}
      </p>
      {results}
      {data && data.items.length > 0 && (
        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={(next) => {
            onPageChange(next);
            // Tombol yang ditekan hilang saat halaman baru dimuat; fokus tidak boleh ikut hilang.
            summaryRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
