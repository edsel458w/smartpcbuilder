import { expect, test } from "vitest";
import { ApiError } from "../../src/api/errors";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { candidateState, findElimination } from "../../src/lib/candidates";
import { fixTargets } from "../../src/lib/fixTargets";
import type { Selections } from "../../src/types/component";

const runFixture = (
  selections: Selections,
  budgetIdr = 10_000_000,
  diagnosticScenarioId?: string,
) =>
  createFixtureApiAdapter({ diagnosticScenarioId }).runCp({
    version: "demo-1",
    budgetIdr,
    selections,
    revision: 1,
  });

test("status kandidat dibaca dari domain dan pilihan pada respons", async () => {
  const run = await runFixture({ CPU: "DEMO-P2" });
  expect(candidateState(run, "CPU", "DEMO-P2")).toBe("SELECTED");
  expect(candidateState(run, "CPU", "DEMO-P1")).toBe("EXCLUDED");
  expect(candidateState(run, "MB", "DEMO-M2")).toBe("INFERRED");
  expect(candidateState(run, "MB", "DEMO-M1")).toBe("ELIMINATED");
  expect(candidateState(run, "PSU", "DEMO-U1")).toBe("REMAINING");
  expect(candidateState(run, "MB", "TIDAK-ADA")).toBe("UNCHECKED");
});

test("pilihan yang berkonflik tereliminasi; alternatifnya di luar pilihan", async () => {
  const run = await runFixture({ CPU: "DEMO-P2", MB: "DEMO-M1" });
  expect(candidateState(run, "MB", "DEMO-M1")).toBe("ELIMINATED");
  expect(candidateState(run, "MB", "DEMO-M2")).toBe("EXCLUDED");
});

test("data tidak lengkap atau domain kosong tidak dianggap tersisa", async () => {
  const run = await runFixture({ CPU: "DEMO-P2" }, 10_000_000, "demo-d1");
  expect(candidateState(run, "MB", "DEMO-M2")).toBe("UNCHECKED");
  expect(candidateState({ ...run, domains: null }, "MB", "DEMO-M2")).toBe(
    "UNCHECKED",
  );
});

test("alasan hanya dari event constraint, bukan dari pilihan pengguna", async () => {
  const api = createFixtureApiAdapter();
  const run = await api.runCp({
    version: "demo-1",
    budgetIdr: 10_000_000,
    selections: { CPU: "DEMO-P2" },
    revision: 1,
  });
  const { items } = await api.getEvents(run.runId, { limit: 200 });
  expect(findElimination(items, "MB", "DEMO-M1")).toMatchObject({
    ruleId: "C01",
    reason: "Socket AM4 tidak cocok dengan CPU AM5.",
  });
  expect(findElimination(items, "GPU", "DEMO-G2")?.ruleId).toBe("C13");
  expect(findElimination(items, "CPU", "DEMO-P1")).toBeUndefined();
});

test("tujuan perbaikan mengikuti konflik yang dikirim backend", async () => {
  const P2U1 = { CPU: "DEMO-P2", PSU: "DEMO-U1" };
  const none = { budget: false, categories: [], allComponents: false };
  expect(fixTargets(await runFixture(P2U1), null)).toEqual(none);
  expect(fixTargets(await runFixture(P2U1, 9_000_000), null)).toEqual({
    ...none,
    budget: true,
    categories: ["CPU", "PSU"],
  });
  expect(
    fixTargets(await runFixture({ CPU: "DEMO-P2", MB: "DEMO-M1" }), null),
  ).toEqual({ ...none, categories: ["CPU", "MB"] });
  expect(
    fixTargets(
      await runFixture({ CPU: "DEMO-P2" }, 10_000_000, "demo-d1"),
      null,
    ),
  ).toEqual({ ...none, categories: ["MB"] });
  expect(
    fixTargets(await runFixture(P2U1, 10_000_000, "demo-d2"), null),
  ).toEqual({ budget: true, categories: [], allComponents: true });
});

test("tujuan perbaikan error hanya dari field yang ditolak", () => {
  const rejected = (field: string) =>
    fixTargets(
      null,
      new ApiError("HTTP", "x", {
        status: 422,
        details: [{ field, message: "x" }],
      }),
    );
  expect(rejected("budget_idr").budget).toBe(true);
  expect(rejected("selections.CPU").categories).toEqual(["CPU"]);
  expect(fixTargets(null, new ApiError("HTTP", "x", { status: 503 }))).toEqual({
    budget: false,
    categories: [],
    allComponents: false,
  });
});
