import { z } from "zod";
import { CATEGORIES } from "../types/component";
import { createAdapter, inputKey } from "./adapter";
import { ApiError, parseResponse, toApiError } from "./errors";
import type { ApiPort } from "./port";
import {
  catalogVersionsSchema,
  componentSchema,
  runRequestSchema,
} from "./schemas";

/** Hanya struktur yang dibaca adapter; isi response dan event divalidasi createAdapter. */
const fixtureSchema = z.object({
  catalog_versions: catalogVersionsSchema,
  components: z.object({
    version: z.string(),
    items: z.array(componentSchema),
  }),
  scenarios: z.array(
    z.object({
      scenario_id: z.string(),
      match_mode: z.enum(["exact_input", "diagnostic_only"]),
      request: runRequestSchema,
      response: z.looseObject({ run_id: z.string() }),
      events: z.array(z.unknown()),
    }),
  ),
});
type Scenario = z.infer<typeof fixtureSchema>["scenarios"][number];

const notFound = (code: string, message: string) =>
  new ApiError("HTTP", message, { status: 404, code });

/**
 * Memutar ulang skenario tercatat di mock-data.json. Tidak menghitung CP: input tanpa rekaman
 * menghasilkan FIXTURE_NOT_FOUND.
 *
 * `diagnosticScenarioId` mengaktifkan satu skenario `diagnostic_only`; hanya untuk test harness.
 */
export function createFixtureApiAdapter({
  diagnosticScenarioId,
}: { diagnosticScenarioId?: string } = {}): ApiPort {
  const session = Date.now().toString(36);
  const runs = new Map<string, Pick<Scenario, "response" | "events">>();

  const loadFixture = async () => {
    const file: { default: unknown } = await import("../mocks/mock-data.json");
    const fixture = parseResponse(fixtureSchema, file.default);
    const scenarios = fixture.scenarios.filter((scenario) =>
      diagnosticScenarioId
        ? scenario.scenario_id === diagnosticScenarioId
        : scenario.match_mode === "exact_input",
    );
    for (const scenario of scenarios)
      runs.set(scenario.response.run_id, scenario);
    return { ...fixture, scenarios };
  };
  let loading: ReturnType<typeof loadFixture> | undefined;
  const load = async (signal?: AbortSignal) => {
    // Kegagalan tidak disimpan agar "Coba lagi" benar-benar memuat ulang.
    const fixture = await (loading ??= loadFixture().catch((cause: unknown) => {
      loading = undefined;
      throw toApiError(cause);
    }));
    signal?.throwIfAborted();
    return fixture;
  };

  async function findRun(runId: string, signal?: AbortSignal) {
    await load(signal);
    const run = runs.get(runId);
    if (!run) throw notFound("RUN_NOT_FOUND", "Run tidak ditemukan.");
    return run;
  }

  return createAdapter({
    versions: async (signal) => (await load(signal)).catalog_versions,

    async components({ version, category, q, page, limit }, signal) {
      const { components } = await load(signal);
      if (version !== components.version) {
        throw notFound("VERSION_NOT_FOUND", "Versi katalog tidak ditemukan.");
      }
      const term = q.toLowerCase();
      const matches = components.items
        .filter(
          (item) =>
            (!category || item.category === category) &&
            [item.sku, item.name, item.brand].some((field) =>
              field?.toLowerCase().includes(term),
            ),
        )
        .sort((a, b) => (a.sku < b.sku ? -1 : 1));
      const start = (page - 1) * limit;
      return {
        version,
        items: matches.slice(start, start + limit),
        page,
        limit,
        total: matches.length,
      };
    },

    async createRun(request, signal) {
      const { components, scenarios } = await load(signal);
      if (request.version !== components.version) {
        throw notFound("VERSION_NOT_FOUND", "Versi katalog tidak ditemukan.");
      }
      const details = CATEGORIES.filter((category) => {
        const sku = request.selections[category];
        return (
          sku &&
          !components.items.some(
            (i) => i.sku === sku && i.category === category,
          )
        );
      }).map((category) => ({
        field: `selections.${category}`,
        message: `SKU tidak berada pada kategori ${category}.`,
      }));
      if (details.length > 0) {
        throw new ApiError("HTTP", "Input tidak valid.", {
          status: 422,
          code: "VALIDATION_ERROR",
          details,
        });
      }

      const scenario = scenarios.find(
        (s) => inputKey(s.request) === inputKey(request),
      );
      if (!scenario) {
        throw new ApiError(
          "FIXTURE_NOT_FOUND",
          "Skenario demo belum tersedia untuk anggaran dan pilihan ini.",
        );
      }
      // ID baru per POST agar run sebelumnya tetap utuh ketika input yang sama dikirim lagi.
      const runId = `${scenario.scenario_id}-${session}-${runs.size}`;
      const response = {
        ...scenario.response,
        run_id: runId,
        revision: request.revision,
        input: request,
        events_url: `/api/v1/cp/runs/${runId}/events`,
      };
      runs.set(runId, { response, events: scenario.events });
      return response;
    },

    run: async (runId, signal) => (await findRun(runId, signal)).response,

    async events(runId, { offset, limit }, signal) {
      const { events } = await findRun(runId, signal);
      return {
        run_id: runId,
        offset,
        limit,
        total: events.length,
        items: events.slice(offset, offset + limit),
      };
    },
  });
}
