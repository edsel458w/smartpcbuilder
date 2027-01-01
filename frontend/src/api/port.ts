import type {
  CatalogVersions,
  Category,
  ComponentPage,
} from "../types/component";
import type { EventPage, RunInput, RunView } from "../types/cp";

export type ApiMode = "http" | "fixture";

export interface ComponentsParams {
  version: string;
  category?: Category;
  q?: string;
  page?: number;
  limit?: number;
}

/**
 * Batas antara UI dan sumber data. Semua method menolak dengan `ApiError`, kecuali pembatalan
 * lewat `signal` yang menolak dengan alasan abort aslinya.
 */
export interface ApiPort {
  listVersions(signal?: AbortSignal): Promise<CatalogVersions>;
  listComponents(
    params: ComponentsParams,
    signal?: AbortSignal,
  ): Promise<ComponentPage>;
  runCp(input: RunInput, signal?: AbortSignal): Promise<RunView>;
  getRun(runId: string, signal?: AbortSignal): Promise<RunView>;
  getEvents(
    runId: string,
    params?: { offset?: number; limit?: number },
    signal?: AbortSignal,
  ): Promise<EventPage>;
}
