import { beforeEach, expect, test } from "vitest";
import { ApiError } from "../../src/api/errors";
import { useBuildStore, type RunTicket } from "../../src/stores/buildStore";

const store = useBuildStore.getState;
beforeEach(() => useBuildStore.setState(useBuildStore.getInitialState(), true));

function commit(changes: Parameters<ReturnType<typeof store>["commit"]>[0]) {
  const ticket = store().commit(changes);
  if (!ticket) throw new Error("tiket seharusnya dibuat");
  return ticket;
}
const start = (): RunTicket =>
  commit({ catalogVersion: "demo-1", budgetIdr: 10_000_000 });

test("belum mengirim apa pun sebelum versi dan anggaran ada", () => {
  expect(store().commit({ budgetIdr: 1 })).toBeNull();
  expect(store().commit({ catalogVersion: "demo-1" })?.input).toEqual({
    version: "demo-1",
    budgetIdr: 1,
    selections: {},
    revision: 2,
  });
});

test("jawaban lama diabaikan, baik berhasil maupun gagal", () => {
  const first = start();
  const second = commit({ selections: { CPU: "DEMO-P2" } });
  expect(first.controller.signal.aborted).toBe(true);
  expect(second.input.revision).toBe(first.input.revision + 1);

  expect(store().resolve(first, "lama")).toBe(false);
  expect(store().reject(first, new Error("lama"))).toBe(false);
  expect(store()).toMatchObject({
    ticket: second,
    activeRunId: null,
    error: null,
  });

  expect(store().resolve(second, "baru")).toBe(true);
  expect(store().resolve(first, "lama")).toBe(false);
  expect(store().activeRunId).toBe("baru");
});

test("reset dan ganti versi juga membuat jawaban lama usang", () => {
  const old = commit({
    catalogVersion: "demo-1",
    budgetIdr: 1,
    selections: { CPU: "DEMO-P2" },
  });
  const reset = commit({ selections: {} });
  const changed = commit({ catalogVersion: "demo-2" });
  expect(store().resolve(old, "x")).toBe(false);
  expect(store().resolve(reset, "x")).toBe(false);
  expect(changed.input).toMatchObject({ version: "demo-2", selections: {} });
});

test("input baru langsung melepas hasil sebelumnya", () => {
  store().resolve(start(), "run-1");
  commit({ budgetIdr: 9_000_000 });
  expect(store().activeRunId).toBeNull();
});

test("gagal mempertahankan draft; retry memakai revision yang sama", () => {
  const ticket = commit({
    catalogVersion: "demo-1",
    budgetIdr: 5,
    selections: { CPU: "DEMO-P2" },
  });
  store().reject(ticket, new ApiError("TIMEOUT", "lama"));
  expect(store()).toMatchObject({
    budgetIdr: 5,
    selections: { CPU: "DEMO-P2" },
    error: { kind: "TIMEOUT" },
  });
  const again = store().retry();
  expect(again).not.toBe(ticket);
  expect(again?.input).toEqual(ticket.input);
  expect(store().error).toBeNull();
});

test("snapshot tiket tidak ikut berubah bersama objek pemanggil", () => {
  const selections = { CPU: "DEMO-P2" };
  const ticket = commit({ catalogVersion: "v", budgetIdr: 1, selections });
  selections.CPU = "DEMO-P1";
  expect(ticket.input.selections).toEqual({ CPU: "DEMO-P2" });
});

test("hasil sebelumnya diingat sampai ada hasil baru, juga setelah gagal", () => {
  store().resolve(start(), "run-1");
  expect(store().staleRunId).toBeNull();
  commit({ budgetIdr: 9_000_000 });
  const failing = commit({ budgetIdr: 8_000_000 });
  expect(store()).toMatchObject({ activeRunId: null, staleRunId: "run-1" });
  store().reject(failing, new Error("gagal"));
  const again = store().retry();
  expect(store().staleRunId).toBe("run-1");
  if (again) store().resolve(again, "run-2");
  expect(store()).toMatchObject({ activeRunId: "run-2", staleRunId: null });
});
