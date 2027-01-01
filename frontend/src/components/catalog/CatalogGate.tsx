import { useQuery } from "@tanstack/react-query";
import { PackageOpen } from "lucide-react";
import type { ReactNode } from "react";
import { toApiError } from "../../api/errors";
import { queries } from "../../api/queries";
import type { CatalogVersion } from "../../types/component";
import { Button } from "../ui/Button";
import { EmptyState } from "../ui/EmptyState";
import { ErrorState } from "../ui/ErrorState";
import { Skeleton } from "../ui/Skeleton";

/** Menampilkan isinya hanya setelah versi katalog bawaan diketahui. */
export function CatalogGate({
  children,
}: {
  children: (catalog: CatalogVersion) => ReactNode;
}) {
  const { data, error, refetch } = useQuery(queries.catalogVersions());
  if (data) {
    const catalog = data.items.find(
      ({ version }) => version === data.defaultVersion,
    );
    if (catalog) return children(catalog);
    return (
      <EmptyState
        Icon={PackageOpen}
        title="Belum ada data komponen"
        message="Katalog belum memiliki versi aktif. Coba lagi setelah data komponen diimpor."
        action={
          <Button variant="secondary" onClick={() => void refetch()}>
            Periksa lagi
          </Button>
        }
      />
    );
  }
  if (error)
    return (
      <ErrorState
        message={toApiError(error).message}
        onRetry={() => void refetch()}
      />
    );
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Memuat katalog…</span>
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
