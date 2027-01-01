import { CATEGORIES } from "../types/component";
import { invalidResponse, parseRequest, parseResponse } from "./errors";
import {
  toCatalogVersions,
  toComponentPage,
  toEventPage,
  toRunRequest,
  toRunView,
} from "./mappers";
import type { ApiPort } from "./port";
import {
  catalogVersionsSchema,
  componentPageSchema,
  componentsQuerySchema,
  eventPageSchema,
  eventsQuerySchema,
  runRequestSchema,
  runResponseSchema,
  type ComponentsQuery,
  type EventsQuery,
  type RunRequest,
} from "./schemas";

/** Sumber body JSON mentah. Hasilnya `unknown` sampai lolos schema di `createAdapter`. */
export interface WireSource {
  versions(signal?: AbortSignal): Promise<unknown>;
  components(query: ComponentsQuery, signal?: AbortSignal): Promise<unknown>;
  createRun(request: RunRequest, signal?: AbortSignal): Promise<unknown>;
  run(runId: string, signal?: AbortSignal): Promise<unknown>;
  events(
    runId: string,
    query: EventsQuery,
    signal?: AbortSignal,
  ): Promise<unknown>;
}

/** Identitas input tanpa revision; urutan kunci selections tidak berpengaruh. */
export function inputKey(request: Omit<RunRequest, "revision">): string {
  return JSON.stringify([
    request.version,
    request.budget_idr,
    ...CATEGORIES.map((category) => request.selections[category] ?? null),
  ]);
}

/** Jawaban harus untuk permintaan yang dikirim, bukan untuk run atau halaman lain. */
function assertEcho(matches: boolean, message: string) {
  if (!matches) throw invalidResponse([{ message }]);
}

/** Validasi, pencocokan jawaban, dan mapping yang sama untuk mode HTTP dan fixture. */
export function createAdapter(source: WireSource): ApiPort {
  return {
    async listVersions(signal) {
      return toCatalogVersions(
        parseResponse(catalogVersionsSchema, await source.versions(signal)),
      );
    },

    async listComponents(params, signal) {
      const query = parseRequest(componentsQuerySchema, params);
      const page = parseResponse(
        componentPageSchema,
        await source.components(query, signal),
      );
      assertEcho(
        page.version === query.version &&
          page.page === query.page &&
          page.limit === query.limit,
        "Halaman katalog bukan untuk permintaan ini",
      );
      return toComponentPage(page);
    },

    async runCp(input, signal) {
      const request = parseRequest(runRequestSchema, toRunRequest(input));
      const run = parseResponse(
        runResponseSchema,
        await source.createRun(request, signal),
      );
      assertEcho(
        run.revision === request.revision &&
          inputKey(run.input) === inputKey(request),
        "Hasil run bukan untuk input yang dikirim",
      );
      return toRunView(run);
    },

    async getRun(runId, signal) {
      const run = parseResponse(
        runResponseSchema,
        await source.run(runId, signal),
      );
      assertEcho(run.run_id === runId, "ID run berbeda dari yang diminta");
      return toRunView(run);
    },

    async getEvents(runId, params = {}, signal) {
      const query = parseRequest(eventsQuerySchema, params);
      const page = parseResponse(
        eventPageSchema,
        await source.events(runId, query, signal),
      );
      assertEcho(
        page.run_id === runId &&
          page.offset === query.offset &&
          page.limit === query.limit,
        "Halaman event bukan untuk permintaan ini",
      );
      return toEventPage(page);
    },
  };
}
