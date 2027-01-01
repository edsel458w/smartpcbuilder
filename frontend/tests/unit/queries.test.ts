import { expect, test, vi } from "vitest";
import { ApiError, type ApiErrorKind } from "../../src/api/errors";
import type { ApiMode, ApiPort } from "../../src/api/port";
import { createQueries, createQueryClient } from "../../src/api/queries";

const unused = () => Promise.reject(new Error("tidak dipakai"));

function setup(mode: ApiMode, overrides: Partial<ApiPort>) {
  const api: ApiPort = {
    listVersions: unused,
    listComponents: unused,
    runCp: unused,
    getRun: unused,
    getEvents: unused,
    ...overrides,
  };
  return createQueries({ mode, api });
}

const page = (version: string) => ({
  version,
  items: [],
  page: 1,
  limit: 20,
  total: 0,
});

test("cache fixture dan HTTP terpisah untuk parameter yang sama", async () => {
  const client = createQueryClient();
  const fixture = setup("fixture", { listComponents: async () => page("f") });
  const http = setup("http", { listComponents: async () => page("h") });
  const params = { version: "demo-1" };
  expect((await client.fetchQuery(fixture.components(params))).version).toBe(
    "f",
  );
  expect((await client.fetchQuery(http.components(params))).version).toBe("h");
  expect(client.getQueryCache().getAll()).toHaveLength(2);
});

test("key memuat seluruh filter dan halaman; nilai default setara nilai eksplisit", () => {
  const { components, events } = setup("http", {});
  const base = components({ version: "v" }).queryKey;
  expect(
    components({ version: "v", q: " ", page: 1, limit: 20 }).queryKey,
  ).toEqual(base);
  for (const change of [
    { version: "w" },
    { category: "CPU" as const },
    { q: "am5" },
    { page: 2 },
    { limit: 5 },
  ])
    expect(components({ version: "v", ...change }).queryKey).not.toEqual(base);
  expect(events("r", { offset: 50 }).queryKey).not.toEqual(
    events("r").queryKey,
  );
});

test.each<[string, ApiErrorKind, number | undefined, number]>([
  ["jaringan putus", "NETWORK_ERROR", undefined, 3],
  ["timeout", "TIMEOUT", undefined, 3],
  ["503", "HTTP", 503, 3],
  ["404", "HTTP", 404, 1],
  ["422", "HTTP", 422, 1],
  ["jawaban tidak sesuai kontrak", "INVALID_RESPONSE", undefined, 1],
])(
  "GET saat %s dicoba dengan batas yang benar",
  async (_name, kind, status, calls) => {
    const client = createQueryClient();
    const getRun = vi.fn(() =>
      Promise.reject(new ApiError(kind, "x", { status })),
    );
    await expect(
      client.fetchQuery({
        ...setup("http", { getRun }).run("r"),
        retryDelay: 0,
      }),
    ).rejects.toMatchObject({ kind });
    expect(getRun).toHaveBeenCalledTimes(calls);
  },
);

test("trace mengumpulkan semua halaman dan menolak log yang terpotong", async () => {
  const event = {
    eventType: "SEPARATION",
    passNo: null,
    ruleId: null,
    variable: null,
    valueSku: null,
    beforeCount: null,
    afterCount: null,
    removedSkus: [],
    snapshot: null,
    planSnapshot: null,
    reason: "x",
  };
  const serve = (stored: number, total: number) => {
    const getEvents = vi.fn<ApiPort["getEvents"]>(
      async (runId, { offset = 0, limit = 50 } = {}) => ({
        runId,
        offset,
        limit,
        total,
        items: Array.from({ length: stored }, (_, i) => ({
          ...event,
          seq: i + 1,
        })).slice(offset, offset + limit),
      }),
    );
    return { getEvents, trace: setup("http", { getEvents }).trace("r") };
  };
  const full = serve(450, 450);
  const events = await createQueryClient().fetchQuery(full.trace);
  expect(events.map(({ seq }) => seq)).toEqual(
    Array.from({ length: 450 }, (_, i) => i + 1),
  );
  expect(full.getEvents).toHaveBeenCalledTimes(3);
  await expect(
    createQueryClient().fetchQuery(serve(200, 450).trace),
  ).rejects.toMatchObject({ kind: "INVALID_RESPONSE" });
});

test("tracePages meminta halaman berikutnya sampai total, dan berhenti pada halaman kosong", () => {
  const { getNextPageParam } = setup("http", {}).tracePages("r");
  const next = (offset: number, count: number, total: number) => {
    const last = {
      runId: "r",
      offset,
      limit: 200,
      total,
      items: Array.from({ length: count }, (_, i) => ({
        seq: offset + i + 1,
        eventType: "SEPARATION",
        passNo: null,
        ruleId: null,
        variable: null,
        valueSku: null,
        beforeCount: null,
        afterCount: null,
        removedSkus: [],
        snapshot: null,
        planSnapshot: null,
        reason: "x",
      })),
    };
    return getNextPageParam(last, [last], offset, [offset]);
  };
  expect(next(0, 200, 450)).toBe(200);
  expect(next(400, 50, 450)).toBeUndefined();
  expect(next(200, 0, 450)).toBeUndefined();
});
