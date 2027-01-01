import { create } from "zustand";
import { toApiError, type ApiError } from "../api/errors";
import type { Selections } from "../types/component";
import type { RunInput } from "../types/cp";

/**
 * Identitas satu pengiriman. Objeknya sendiri menjadi token: hanya tiket terakhir yang boleh
 * mengubah state, sehingga reset, ganti versi, dan retry ikut terlindungi tanpa ID sesi terpisah.
 */
export interface RunTicket {
  readonly input: Readonly<RunInput>;
  readonly controller: AbortController;
}

interface BuildInputs {
  catalogVersion: string | null;
  budgetIdr: number | null;
  /** Hanya pilihan eksplisit pengguna. */
  selections: Selections;
}

interface BuildState extends BuildInputs {
  revision: number;
  /** Ada selama menunggu jawaban. */
  ticket: RunTicket | null;
  /** Run untuk input saat ini; isinya ada di cache TanStack Query. */
  activeRunId: string | null;
  /** Hasil terakhir sebelum input berubah; hanya untuk ditampilkan sebagai hasil sebelumnya. */
  staleRunId: string | null;
  error: ApiError | null;

  /** Simpan input baru dan naikkan revision. Hasil null bila versi atau anggaran belum ada. */
  commit: (changes: Partial<BuildInputs>) => RunTicket | null;
  /** Kirim ulang input yang sama tanpa menaikkan revision. */
  retry: () => RunTicket | null;
  /** Mengembalikan false bila tiket sudah usang; state tidak berubah. */
  resolve: (ticket: RunTicket, runId: string) => boolean;
  reject: (ticket: RunTicket, error: unknown) => boolean;
}

export const useBuildStore = create<BuildState>()((set, get) => {
  function issueTicket(): RunTicket | null {
    const {
      catalogVersion,
      budgetIdr,
      selections,
      revision,
      ticket: previous,
      activeRunId,
      staleRunId,
    } = get();
    previous?.controller.abort();
    const ticket =
      catalogVersion === null || budgetIdr === null
        ? null
        : {
            input: {
              version: catalogVersion,
              budgetIdr,
              selections: { ...selections },
              revision,
            },
            controller: new AbortController(),
          };
    set({
      ticket,
      activeRunId: null,
      staleRunId: activeRunId ?? staleRunId,
      error: null,
    });
    return ticket;
  }

  // Abort tidak menjamin jawaban lama tidak tiba, jadi identitas tiket selalu diperiksa.
  function settle(ticket: RunTicket, outcome: Partial<BuildState>): boolean {
    if (get().ticket !== ticket) return false;
    set({ ...outcome, ticket: null });
    return true;
  }

  return {
    catalogVersion: null,
    budgetIdr: null,
    selections: {},
    revision: 0,
    ticket: null,
    activeRunId: null,
    staleRunId: null,
    error: null,
    commit: (changes) => {
      set({ ...changes, revision: get().revision + 1 });
      return issueTicket();
    },
    retry: issueTicket,
    resolve: (ticket, runId) =>
      settle(ticket, { activeRunId: runId, staleRunId: null }),
    reject: (ticket, error) => settle(ticket, { error: toApiError(error) }),
  };
});
