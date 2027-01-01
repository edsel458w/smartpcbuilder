import { describe, expect, test, vi } from "vitest";
import { ApiError } from "../../src/api/errors";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import fixture from "../../src/mocks/mock-data.json";
import type { RunInput } from "../../src/types/cp";

const api = createFixtureApiAdapter();
const input = (changes: Partial<RunInput> = {}): RunInput => ({
  version: "demo-1",
  budgetIdr: 10_000_000,
  selections: {},
  revision: 1,
  ...changes,
});
const P2U1 = { CPU: "DEMO-P2", PSU: "DEMO-U1" };

test("semua skenario exact_input cocok dan menggemakan revision", async () => {
  const exact = fixture.scenarios.filter((s) => s.match_mode === "exact_input");
  expect(exact).toHaveLength(9);
  for (const { request, response } of exact) {
    const run = await api.runCp({
      version: request.version,
      budgetIdr: request.budget_idr,
      selections: request.selections,
      revision: 41,
    });
    expect(run.status).toBe(response.status);
    expect(run.domains).toEqual(response.domains);
    expect(run.revision).toBe(41);
    expect(run.input.revision).toBe(41);
  }
});

test("urutan key selections tidak berpengaruh", async () => {
  const a = await api.runCp(input({ selections: P2U1 }));
  const b = await api.runCp(
    input({ selections: { PSU: "DEMO-U1", CPU: "DEMO-P2" } }),
  );
  expect({ ...b, runId: a.runId }).toEqual(a);
});

test("angka demonstrasi sesuai PRD", async () => {
  const partial = await api.runCp(input({ selections: { CPU: "DEMO-P2" } }));
  expect(partial).toMatchObject({
    status: "PARTIAL",
    metrics: {
      initial: 13,
      afterBinding: 12,
      remaining: 9,
      propagationReductionPct: 25,
    },
    finalTotalIdr: null,
  });
  const complete = await api.runCp(input({ selections: P2U1 }));
  expect(complete).toMatchObject({
    status: "COMPLETE",
    metrics: { initial: 13, afterBinding: 11, remaining: 8 },
    finalTotalIdr: 9_600_000,
    remainingBudgetIdr: 400_000,
    estimatedRequiredPsuW: 294,
  });
  expect(complete.metrics?.propagationReductionPct).toBeCloseTo(27.27, 2);
  const conflict = await api.runCp(
    input({ selections: P2U1, budgetIdr: 9_000_000 }),
  );
  expect(conflict).toMatchObject({
    status: "CONFLICT",
    conflict: { ruleId: "C13" },
    input: { selections: P2U1 },
  });
});

describe("input di luar rekaman", () => {
  test.each([
    { budgetIdr: 10_000_001 },
    { selections: { GPU: "DEMO-G1" } },
    { selections: { ...P2U1, GPU: "DEMO-G1" } },
  ])("%o: FIXTURE_NOT_FOUND, bukan hasil perkiraan", async (changes) => {
    await expect(api.runCp(input(changes))).rejects.toMatchObject({
      name: "ApiError",
      kind: "FIXTURE_NOT_FOUND",
      message: expect.stringContaining("Skenario demo belum tersedia"),
      retryable: false,
    });
  });

  test("SKU salah kategori atau tak dikenal: 422 per field", async () => {
    await expect(
      api.runCp(input({ selections: { CPU: "DEMO-M1", GPU: "X" } })),
    ).rejects.toMatchObject({
      kind: "HTTP",
      status: 422,
      code: "VALIDATION_ERROR",
      details: [{ field: "selections.CPU" }, { field: "selections.GPU" }],
    });
  });

  test("versi dan run tak dikenal: 404", async () => {
    const version = { status: 404, code: "VERSION_NOT_FOUND" };
    await expect(api.runCp(input({ version: "x" }))).rejects.toMatchObject(
      version,
    );
    await expect(api.listComponents({ version: "x" })).rejects.toMatchObject(
      version,
    );
    const run = { status: 404, code: "RUN_NOT_FOUND" };
    await expect(api.getRun("x")).rejects.toMatchObject(run);
    await expect(api.getEvents("x")).rejects.toMatchObject(run);
  });

  test("anggaran tidak sah ditolak sebelum pencocokan", async () => {
    await expect(api.runCp(input({ budgetIdr: 0 }))).rejects.toMatchObject({
      kind: "INVALID_REQUEST",
      details: [{ field: "budget_idr" }],
    });
  });
});

test("diagnostic_only hanya aktif lewat opsi test harness", async () => {
  const d1 = input({ selections: { CPU: "DEMO-P2" } });
  const d2 = input({ selections: P2U1 });
  const runWith = (diagnosticScenarioId: string, value: RunInput) =>
    createFixtureApiAdapter({ diagnosticScenarioId }).runCp(value);
  expect((await runWith("demo-d1", d1)).status).toBe("DATA_INCOMPLETE");
  expect((await runWith("demo-d2", d2)).status).toBe("PLAN_CONFLICT");
  expect((await api.runCp(d1)).status).toBe("PARTIAL");
  expect((await api.runCp(d2)).status).toBe("COMPLETE");
  await expect(api.getRun("demo-d1")).rejects.toMatchObject({ status: 404 });
});

test("run lama tetap utuh setelah input yang sama dikirim ulang", async () => {
  const first = await api.runCp(input({ revision: 1 }));
  const second = await api.runCp(input({ revision: 2 }));
  expect(second.runId).not.toBe(first.runId);
  expect(await api.getRun(first.runId)).toEqual(first);
  expect(await api.getRun(second.runId)).toEqual(second);
  expect((await api.getEvents(first.runId)).total).toBe(first.eventCount);
});

describe("pagination katalog", () => {
  const skus = async (params: Parameters<typeof api.listComponents>[0]) =>
    (await api.listComponents(params)).items.map(({ sku }) => sku);

  test("halaman tersambung tanpa celah, urut SKU, total utuh", async () => {
    const all = await skus({ version: "demo-1" });
    expect(all).toHaveLength(13);
    expect(all).toEqual([...all].sort());
    const pages = await Promise.all(
      [1, 2, 3].map((page) =>
        api.listComponents({ version: "demo-1", page, limit: 5 }),
      ),
    );
    expect(pages.map(({ items }) => items.length)).toEqual([5, 5, 3]);
    expect(pages.flatMap(({ items }) => items.map(({ sku }) => sku))).toEqual(
      all,
    );
    expect(pages.every(({ total }) => total === 13)).toBe(true);
  });

  test("halaman lewat akhir kosong tetapi total tetap", async () => {
    expect(
      await api.listComponents({ version: "demo-1", page: 9 }),
    ).toMatchObject({ items: [], page: 9, total: 13 });
  });

  test("filter diterapkan sebelum pagination", async () => {
    expect(await skus({ version: "demo-1", category: "CPU" })).toEqual([
      "DEMO-P1",
      "DEMO-P2",
    ]);
    expect(
      await api.listComponents({ version: "demo-1", q: " am5 ", limit: 1 }),
    ).toMatchObject({ items: [{ sku: "DEMO-M2" }], total: 2 });
    expect(await skus({ version: "demo-1", q: "tidak-ada" })).toEqual([]);
  });

  test("page dan limit di luar batas ditolak", async () => {
    for (const bad of [{ page: 0 }, { limit: 101 }])
      await expect(
        api.listComponents({ version: "demo-1", ...bad }),
      ).rejects.toMatchObject({ kind: "INVALID_REQUEST" });
  });
});

test("pagination event: offset mulai 0, seq tidak berubah, total utuh", async () => {
  const run = await api.runCp(input({ selections: P2U1 }));
  const pages = await Promise.all(
    [0, 15, 30, 45].map((offset) =>
      api.getEvents(run.runId, { offset, limit: 15 }),
    ),
  );
  expect(pages.map(({ items }) => items.length)).toEqual([15, 15, 8, 0]);
  expect(pages.every(({ total }) => total === run.eventCount)).toBe(true);
  expect(pages.flatMap(({ items }) => items.map(({ seq }) => seq))).toEqual(
    Array.from({ length: 38 }, (_, i) => i + 1),
  );
  await expect(api.getEvents(run.runId, { limit: 201 })).rejects.toMatchObject({
    kind: "INVALID_REQUEST",
  });
});

test("pembatalan meneruskan alasan abort, bukan ApiError", async () => {
  const error = await api
    .runCp(input(), AbortSignal.abort())
    .catch((e: unknown) => e);
  expect(error).toMatchObject({ name: "AbortError" });
});

test("gagal memuat berkas menjadi ApiError dan dapat dicoba lagi", async () => {
  const path = "../../src/mocks/mock-data.json";
  const fresh = createFixtureApiAdapter();
  vi.resetModules();
  vi.doMock(path, () => {
    throw new Error("chunk gagal dimuat");
  });
  const error = await fresh.listVersions().catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  vi.doUnmock(path);
  expect((await fresh.listVersions()).defaultVersion).toBe("demo-1");
});
