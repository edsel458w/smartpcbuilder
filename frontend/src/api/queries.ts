import {
  infiniteQueryOptions,
  QueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { apiClient, type ApiClient } from "./client";
import type { TraceEvent } from "../types/cp";
import { ApiError, invalidResponse, parseRequest } from "./errors";
import type { ComponentsParams } from "./port";
import { queryKeys } from "./queryKeys";
import { componentsQuerySchema, eventsQuerySchema } from "./schemas";

// Snapshot katalog, run, dan log tidak pernah berubah untuk ID/versi yang sama.
const IMMUTABLE = { staleTime: Infinity };
const TRACE_PAGE = 200;

export function createQueries({ mode, api }: ApiClient) {
  return {
    catalogVersions: () =>
      queryOptions({
        queryKey: queryKeys.catalogVersions(mode),
        queryFn: ({ signal }) => api.listVersions(signal),
      }),
    /** Melempar INVALID_REQUEST bila parameter salah; rapikan nilai dari URL sebelum memanggil. */
    components: (params: ComponentsParams) => {
      const query = parseRequest(componentsQuerySchema, params);
      return queryOptions({
        queryKey: queryKeys.components(mode, query),
        queryFn: ({ signal }) => api.listComponents(query, signal),
        ...IMMUTABLE,
      });
    },
    run: (runId: string) =>
      queryOptions({
        queryKey: queryKeys.run(mode, runId),
        queryFn: ({ signal }) => api.getRun(runId, signal),
        ...IMMUTABLE,
      }),
    events: (
      runId: string,
      params: { offset?: number; limit?: number } = {},
    ) => {
      const query = parseRequest(eventsQuerySchema, params);
      return queryOptions({
        queryKey: queryKeys.events(mode, runId, query),
        queryFn: ({ signal }) => api.getEvents(runId, query, signal),
        ...IMMUTABLE,
      });
    },
    /** Seluruh halaman event satu run, berurutan. */
    trace: (runId: string) =>
      queryOptions({
        queryKey: queryKeys.trace(mode, runId),
        queryFn: async ({ signal }) => {
          const events: TraceEvent[] = [];
          for (;;) {
            const { items, total } = await api.getEvents(
              runId,
              { offset: events.length, limit: TRACE_PAGE },
              signal,
            );
            events.push(...items);
            if (events.length >= total) return events;
            if (items.length === 0)
              throw invalidResponse([{ message: "Log run tidak lengkap" }]);
          }
        },
        ...IMMUTABLE,
      }),
    /** Event per halaman; halaman yang sudah diterima tetap ada walau halaman berikutnya gagal. */
    tracePages: (runId: string) =>
      infiniteQueryOptions({
        queryKey: queryKeys.tracePages(mode, runId),
        queryFn: ({ signal, pageParam }) =>
          api.getEvents(
            runId,
            { offset: pageParam, limit: TRACE_PAGE },
            signal,
          ),
        initialPageParam: 0,
        getNextPageParam: ({ offset, items, total }) =>
          items.length > 0 && offset + items.length < total
            ? offset + items.length
            : undefined,
        ...IMMUTABLE,
      }),
  };
}

export const queries = createQueries(apiClient);

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Demo lokal harus jalan tanpa internet, termasuk ke backend di localhost.
        networkMode: "always",
        refetchOnWindowFocus: false,
        retry: (failures, error) =>
          failures < 2 && error instanceof ApiError && error.retryable,
      },
      // POST yang diulang otomatis dapat membuat run ganda.
      mutations: { networkMode: "always", retry: false },
    },
  });
}
