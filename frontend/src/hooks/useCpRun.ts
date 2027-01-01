import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "../api/client";
import { toApiError, type ApiError } from "../api/errors";
import { queries } from "../api/queries";
import { queryKeys } from "../api/queryKeys";
import { useBuildStore, type RunTicket } from "../stores/buildStore";
import type { DisplayStatus, RunView } from "../types/cp";

/** Simpan perubahan input lalu kirim snapshot lengkapnya ke CP Engine. */
export function useCpRun() {
  const queryClient = useQueryClient();
  const { commit, retry, resolve, reject } = useBuildStore.getState();
  const { mutate } = useMutation({
    mutationFn: ({ input, controller }: RunTicket) =>
      apiClient.api.runCp(input, controller.signal),
    onSuccess: (run, ticket) => {
      // Cache diisi lebih dulu agar run aktif langsung tersedia tanpa GET tambahan.
      queryClient.setQueryData(queryKeys.run(apiClient.mode, run.runId), run);
      resolve(ticket, run.runId);
    },
    onError: (error, ticket) => {
      reject(ticket, error);
    },
  });
  const send = (ticket: RunTicket | null) => {
    if (ticket) mutate(ticket);
  };
  return {
    commit: (changes: Parameters<typeof commit>[0]) => send(commit(changes)),
    retry: () => send(retry()),
  };
}

export interface ActiveRun {
  status: DisplayStatus;
  run: RunView | null;
  error: ApiError | null;
}

/** Hasil untuk input saat ini; run lama tidak pernah dikembalikan saat input sudah berubah. */
export function useActiveRun(): ActiveRun {
  const pending = useBuildStore((state) => state.ticket !== null);
  const submitError = useBuildStore((state) => state.error);
  const runId = useBuildStore((state) => state.activeRunId);
  const { data, error: loadError } = useQuery({
    ...queries.run(runId ?? ""),
    enabled: runId !== null,
  });

  if (pending) return { status: "PENDING", run: null, error: null };
  if (submitError) return { status: "ERROR", run: null, error: submitError };
  if (runId === null) return { status: "IDLE", run: null, error: null };
  if (data) return { status: data.status, run: data, error: null };
  if (loadError)
    return { status: "ERROR", run: null, error: toApiError(loadError) };
  return { status: "PENDING", run: null, error: null };
}

/** Hasil terakhir untuk input yang sudah berubah; selalu beri label bila ditampilkan. */
export function usePreviousRun(): RunView | null {
  const runId = useBuildStore((state) => state.staleRunId);
  const { data } = useQuery({
    ...queries.run(runId ?? ""),
    enabled: runId !== null,
  });
  return runId === null ? null : (data ?? null);
}
