import type { ApiMode } from "./port";
import type { ComponentsQuery, EventsQuery } from "./schemas";

/** Mode selalu menjadi bagian key agar data fixture dan HTTP tidak pernah bercampur. */
export const queryKeys = {
  catalogVersions: (mode: ApiMode) => ["catalogVersions", mode] as const,
  components: (
    mode: ApiMode,
    { version, category, q, page, limit }: ComponentsQuery,
  ) => ["components", mode, version, category ?? null, q, page, limit] as const,
  run: (mode: ApiMode, runId: string) => ["run", mode, runId] as const,
  events: (mode: ApiMode, runId: string, { offset, limit }: EventsQuery) =>
    ["events", mode, runId, offset, limit] as const,
  tracePages: (mode: ApiMode, runId: string) =>
    ["tracePages", mode, runId] as const,
  trace: (mode: ApiMode, runId: string) => ["trace", mode, runId] as const,
};
