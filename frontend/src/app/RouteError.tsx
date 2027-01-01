import { useEffect } from "react";
import { useRouteError } from "react-router";
import { ErrorState } from "../components/ui/ErrorState";
import { PageHeader } from "../components/ui/PageHeader";

export function RouteError() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <div className="grid gap-8">
      <PageHeader title="Halaman gagal ditampilkan" />
      <ErrorState
        message="Terjadi kesalahan pada halaman ini. Muat ulang untuk mencoba lagi, atau pilih halaman lain."
        retryLabel="Muat ulang"
        onRetry={() => window.location.reload()}
      />
    </div>
  );
}
