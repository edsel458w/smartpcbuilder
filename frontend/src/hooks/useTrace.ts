import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { queries } from "../api/queries";

/** Mengunduh semua halaman event satu run. Halaman yang sudah tiba tetap tersedia saat gagal. */
export function useTrace(runId: string) {
  const {
    data,
    error,
    hasNextPage,
    isFetching,
    isError,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery(queries.tracePages(runId));

  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);

  const events = useMemo(
    () => data?.pages.flatMap(({ items }) => items) ?? [],
    [data],
  );
  return {
    events,
    loading: !isError && (!data || hasNextPage),
    error,
    retry: () => void (data ? fetchNextPage() : refetch()),
  };
}
