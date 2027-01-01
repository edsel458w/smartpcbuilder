import { describe, expect, test } from "vitest";
import {
  buildResponseSchema,
  catalogVersionsSchema,
  componentPageSchema,
  componentSchema,
  componentsQuerySchema,
  errorResponseSchema,
  eventPageSchema,
  eventsQuerySchema,
  runRequestSchema,
  runResponseSchema,
} from "../../src/api/schemas";
import fixture from "../../src/mocks/mock-data.json";
import { RULE_IDS } from "../../src/types/cp";

// Tipe dipersempit: union literal dari seluruh JSON membuat typecheck lambat.
const scenarios: {
  scenario_id: string;
  request: unknown;
  response: { run_id: string; event_count: number };
  events: { seq: number }[];
}[] = fixture.scenarios;

// toEqual (bukan hanya "lolos") memastikan schema tidak membuang field fixture diam-diam.
describe("seluruh fixture valid terhadap schema", () => {
  test.each(scenarios)(
    "$scenario_id: request, response, dan log",
    ({ request, response, events }) => {
      expect(runRequestSchema.parse(request)).toEqual(request);
      expect(runResponseSchema.parse(response)).toEqual(response);
      const page = {
        run_id: response.run_id,
        offset: 0,
        limit: 200,
        total: events.length,
        items: events,
      };
      expect(eventPageSchema.parse(page)).toEqual(page);
      expect(response.event_count).toBe(events.length);
      expect(events.map(({ seq }) => seq)).toEqual(events.map((_, i) => i + 1));
    },
  );

  test("jumlah rekaman sesuai dokumentasi", () => {
    expect(scenarios).toHaveLength(11);
    expect(scenarios.flatMap(({ events }) => events)).toHaveLength(239);
    expect(fixture.components.items).toHaveLength(13);
  });

  test("katalog, registry, build tersimpan, dan error", () => {
    expect(catalogVersionsSchema.parse(fixture.catalog_versions)).toEqual(
      fixture.catalog_versions,
    );
    expect(componentPageSchema.parse(fixture.components)).toEqual(
      fixture.components,
    );
    expect(fixture.constraint_registry.map((c) => c.rule_id)).toEqual(RULE_IDS);
    for (const build of fixture.saved_builds)
      expect(buildResponseSchema.parse(build)).toEqual(build);
    for (const { response } of fixture.error_fixtures)
      expect(errorResponseSchema.parse(response)).toEqual(response);
  });
});

type Json = Record<string, unknown>;

function responseOf(scenarioId: string) {
  const scenario = fixture.scenarios.find((s) => s.scenario_id === scenarioId);
  if (!scenario) throw new Error(`Skenario ${scenarioId} tidak ada`);
  return structuredClone(scenario.response);
}

describe("COMPLETE ditolak bila buktinya tidak lengkap", () => {
  const complete = responseOf("demo-r2");
  const { plan, domains, constraints } = complete;
  const cases: [string, Json][] = [
    ["domain jamak", { domains: { ...domains, GPU: ["DEMO-G1", "DEMO-G2"] } }],
    ["domain kosong", { domains: { ...domains, GPU: [] } }],
    ["singleton bukan pilihan", { domains: { ...domains, CPU: ["DEMO-P1"] } }],
    ["domains null", { domains: null }],
    ["12 constraint", { constraints: constraints.slice(1) }],
    [
      "constraint berulang",
      { constraints: [...constraints.slice(1), constraints[1]] },
    ],
    [
      "satu UNKNOWN",
      {
        constraints: constraints.map((c, i) =>
          i === 0 ? { ...c, state: "UNKNOWN" } : c,
        ),
      },
    ],
    ["plan null", { plan: null }],
    ["plan INVALID", { plan: { ...plan, status: "INVALID" } }],
    ["plan belum lengkap", { plan: { ...plan, complete: false } }],
    ["plan tanpa operator", { plan: { ...plan, nodes: [], edges: [] } }],
    ["goal terbuka", { plan: { ...plan, open_goals: ["VerifiedBuild"] } }],
    [
      "ancaman terbuka",
      {
        plan: {
          ...plan,
          threats: [
            {
              id: "t1",
              node_id: "START",
              causal_edge_id: "e1",
              predicate: "p",
              status: "OPEN",
              reason: "",
            },
          ],
        },
      },
    ],
    ["total null", { final_total_idr: null }],
    ["sisa anggaran salah", { remaining_budget_idr: 1 }],
  ];
  test.each(cases)("%s", (_name, change) => {
    expect(runResponseSchema.safeParse(complete).success).toBe(true);
    expect(
      runResponseSchema.safeParse({ ...complete, ...change }).success,
    ).toBe(false);
  });
});

describe("run yang bertentangan dengan kontrak ditolak", () => {
  const partial = responseOf("demo-r1");
  const conflict = responseOf("demo-r3");
  const complete = responseOf("demo-r2");
  const missingCpu: Json = { ...partial.domains };
  delete missingCpu["CPU"];
  const edge = complete.plan?.edges[0];
  const cases: [string, Json][] = [
    ["PARTIAL dengan total final", { ...partial, final_total_idr: 1 }],
    ["PARTIAL tanpa domains", { ...partial, domains: null }],
    ["domains tanpa satu kategori", { ...partial, domains: missingCpu }],
    ["CONFLICT tanpa penyebab", { ...conflict, conflict: null }],
    ["revision berbeda dari input", { ...partial, revision: 99 }],
    ["version berbeda dari input", { ...partial, version: "lain" }],
    ["status tak dikenal", { ...partial, status: "ERROR" }],
    [
      "edge merujuk node yang tidak ada",
      {
        ...complete,
        plan: { ...complete.plan, edges: [{ ...edge, target: "hilang" }] },
      },
    ],
  ];
  test.each(cases)("%s", (_name, run) => {
    expect(runResponseSchema.safeParse(run).success).toBe(false);
  });
});

test("field tambahan dari backend diabaikan", () => {
  const run = responseOf("demo-r1");
  expect(runResponseSchema.parse({ ...run, baru: 1 })).toEqual(run);
});

test.each<Json>([
  { price_idr: 1000.5 },
  { price_idr: -1 },
  { price_idr: Number.MAX_SAFE_INTEGER + 1 },
  { price_idr: "1000" },
  { category: "MONITOR" },
  { source_url: "javascript:alert(1)" },
  { image_url: "javascript:alert(1)" },
  { image_url: "data:image/svg+xml,<svg/>" },
  { image_url: "//situs-lain.example/a.png" },
])("komponen dengan %o ditolak", (change) => {
  const item = fixture.components.items[0];
  expect(componentSchema.safeParse(item).success).toBe(true);
  expect(componentSchema.safeParse({ ...item, ...change }).success).toBe(false);
});

test.each<Json>([
  { budget_idr: 0 },
  { budget_idr: 1.5 },
  { budget_idr: null },
  { selections: { CPU: null } },
  { selections: { CPU: "" } },
  { selections: { MONITOR: "X" } },
  { version: "" },
  { revision: -1 },
])("request run dengan %o ditolak", (change) => {
  const request = { version: "v", budget_idr: 1, selections: {}, revision: 0 };
  expect(runRequestSchema.safeParse(request).success).toBe(true);
  expect(runRequestSchema.safeParse({ ...request, ...change }).success).toBe(
    false,
  );
});

test("default dan batas pagination mengikuti kontrak", () => {
  expect(componentsQuerySchema.parse({ version: "v" })).toEqual({
    version: "v",
    q: "",
    page: 1,
    limit: 20,
  });
  expect(eventsQuerySchema.parse({})).toEqual({ offset: 0, limit: 50 });
  for (const bad of [{ page: 0 }, { limit: 0 }, { limit: 101 }])
    expect(
      componentsQuerySchema.safeParse({ version: "v", ...bad }).success,
    ).toBe(false);
  for (const bad of [{ offset: -1 }, { limit: 0 }, { limit: 201 }])
    expect(eventsQuerySchema.safeParse(bad).success).toBe(false);
});
