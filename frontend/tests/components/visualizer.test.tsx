import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { apiClient } from "../../src/api/client";
import { ApiError, httpError } from "../../src/api/errors";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { useBuildStore } from "../../src/stores/buildStore";
import type { EventPage } from "../../src/types/cp";
import { renderApp } from "./renderApp";

vi.mock("../../src/api/client", async () => {
  const { createFixtureApiAdapter: create } =
    await import("../../src/api/fixtureAdapter");
  return { apiClient: { mode: "fixture", api: create() } };
});
beforeEach(() => {
  // jsdom tidak punya ResizeObserver; pengukuran aslinya diuji di tests/e2e.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const open = (query: string) => renderApp(`/visualizer?${query}`);
const replay = () => screen.findByRole("region", { name: "Replay" });
const detail = () => screen.getByRole("region", { name: "Detail" });
const graph = (name: RegExp) => screen.findByRole("group", { name });
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const domainRow = (name: string) =>
  within(screen.getByRole("table", { name: "Domain delapan variabel" }))
    .getByRole("button", { name })
    .closest("tr");

function useDiagnostic(diagnosticScenarioId: string) {
  const api = createFixtureApiAdapter({ diagnosticScenarioId });
  vi.spyOn(apiClient.api, "getRun").mockImplementation(api.getRun);
  vi.spyOn(apiClient.api, "getEvents").mockImplementation(api.getEvents);
}
function damageLog(change: (page: EventPage) => EventPage) {
  const { getEvents } = createFixtureApiAdapter();
  vi.spyOn(apiClient.api, "getEvents").mockImplementation(async (...args) =>
    change(await getEvents(...args)),
  );
}

test("tanpa run: petunjuk ke Builder, tanpa graph", async () => {
  open("");
  expect(await screen.findByText("Belum ada run")).toBeVisible();
  expect(screen.getByRole("link", { name: "Buka Rakit PC" })).toHaveAttribute(
    "href",
    "/builder",
  );
});

test("replay AM5 13, 12, 9 tanpa POST dan tanpa mengubah rakitan", async () => {
  const runCp = vi.spyOn(apiClient.api, "runCp");
  open("runId=demo-r1");
  const bar = await replay();
  const before = useBuildStore.getState();
  expect(bar).toHaveTextContent("Event 8 dari 89 kandidat tersisa");
  press("Reset");
  expect(bar).toHaveTextContent("Event 1 dari 813 kandidat tersisa");
  press("Berikutnya");
  expect(bar).toHaveTextContent("12 kandidat tersisa");
  press("Berikutnya");
  expect(bar).toHaveTextContent("11 kandidat tersisa");
  expect(detail()).toHaveTextContent("C01 Kecocokan socket");
  expect(detail()).toHaveTextContent("MB 2 → 1");
  expect(detail()).toHaveTextContent("DEMO-M1");
  fireEvent.change(within(bar).getByRole("slider"), { target: { value: 5 } });
  expect(bar).toHaveTextContent("9 kandidat tersisa");
  press("Sebelumnya");
  expect(bar).toHaveTextContent("10 kandidat tersisa");
  press("Kondisi akhir");
  expect(bar).toHaveTextContent("Event 8 dari 8");
  expect(runCp).not.toHaveBeenCalled();
  expect(useBuildStore.getState()).toBe(before);
});

test("putar berjalan sesuai kecepatan, bisa dijeda, dan berhenti di akhir", async () => {
  open("runId=demo-r1");
  const bar = await replay();
  vi.useFakeTimers();
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  press("Putar");
  expect(bar).toHaveTextContent("Event 1 dari 8");
  wait(1000);
  expect(bar).toHaveTextContent("Event 2 dari 8");
  press("Jeda");
  wait(5000);
  expect(bar).toHaveTextContent("Event 2 dari 8");
  fireEvent.change(within(bar).getByLabelText("Kecepatan"), {
    target: { value: "4" },
  });
  press("Putar");
  wait(250);
  expect(bar).toHaveTextContent("Event 3 dari 8");
  for (let i = 0; i < 6; i++) wait(250);
  expect(bar).toHaveTextContent("Event 8 dari 8");
  expect(screen.getByRole("button", { name: "Putar" })).toBeVisible();
});

test("graph domain: 8 variabel, 13 constraint, dan inspector constraint", async () => {
  open("runId=demo-r1");
  await replay();
  const canvas = await graph(/Graph domain/);
  const nodes = within(canvas).getAllByRole("button", {
    name: /kandidat|^C\d\d/,
  });
  expect(nodes).toHaveLength(21);
  expect(canvas.querySelectorAll(".react-flow__edge")).toHaveLength(34);
  const c11 = within(canvas).getByRole("button", { name: /^C11/ });
  fireEvent.click(c11);
  await waitFor(() =>
    expect(detail()).toHaveTextContent(
      "ScopeProcessor, Graphics Card, Power Supply",
    ),
  );
  expect(detail()).toHaveTextContent("Hasil akhir run");
  press("Tutup detail");
  expect(detail()).toHaveTextContent("Event 8");
});

test("tabel domain COMPLETE: delapan singleton, pilihan dibedakan dari hasil CP", async () => {
  open("runId=demo-r2");
  await replay();
  press("Tampilkan tabel");
  const rows = within(
    screen.getByRole("table", { name: "Domain delapan variabel" }),
  ).getAllByRole("row");
  expect(rows).toHaveLength(9);
  for (const row of rows.slice(1))
    expect(within(row).getAllByRole("cell")[2]).toHaveTextContent(/^1$/);
  expect(domainRow("Processor")).toHaveTextContent("Pilihan Anda");
  expect(domainRow("Motherboard")).toHaveTextContent("Satu kandidat tersisa");
  press("Motherboard");
  expect(detail()).toHaveTextContent(
    /DEMO-M1.*Dihapus pada event \d+ oleh C01/,
  );
});

test("graph rencana COMPLETE: semua operator, link, dan PAD", async () => {
  const { user } = open("runId=demo-r2&tab=plan");
  await replay();
  const canvas = await graph(/Graph rencana/);
  expect(canvas.querySelectorAll(".react-flow__node")).toHaveLength(15);
  expect(canvas.querySelectorAll(".react-flow__edge")).toHaveLength(75);
  await user.click(screen.getByLabelText(/^Causal link \(53\)/));
  expect(canvas.querySelectorAll(".react-flow__edge")).toHaveLength(22);

  const board = within(canvas).getByRole("button", { name: /^PrepareBoard/ });
  board.focus();
  await user.keyboard("{Enter}");
  await waitFor(() => expect(detail()).toHaveTextContent("PrepareBoard"));
  expect(detail()).toHaveTextContent("bound(CPU,DEMO-P2)");
  expect(detail()).toHaveTextContent("A · Add effectsboardReady");
  expect(detail()).toHaveTextContent("D · Delete effectsboardPending");

  press("Tampilkan tabel");
  const links = screen.getByRole("table", { name: "Ordering dan causal link" });
  expect(within(links).getAllByRole("row")).toHaveLength(76);
  const first = within(links).getAllByRole("button")[0];
  if (!first) throw new Error("tabel kosong");
  await user.click(first);
  expect(detail()).toHaveTextContent(/harus sebelum|Predikat/);
});

test("PARTIAL: rencana belum lengkap tanpa operator karangan", async () => {
  open("runId=demo-r1&tab=plan");
  await replay();
  expect(screen.getByText("Rencana belum lengkap")).toBeVisible();
  expect(screen.getByText("VerifiedBuild")).toBeVisible();
  expect(document.querySelector(".react-flow")).toBeNull();
});

test("CONFLICT: domain kosong dan alasan tetap tampil", async () => {
  open("runId=demo-r4");
  await replay();
  expect(
    screen.getByRole("region", { name: "Informasi run" }),
  ).toHaveTextContent("C01:");
  press("Tampilkan tabel");
  expect(domainRow("Motherboard")).toHaveTextContent("Domain kosong");
});

test("PLAN_CONFLICT: 14 operator, goal terbuka, tanpa perbaikan", async () => {
  useDiagnostic("demo-d2");
  open("runId=demo-d2&tab=plan");
  await replay();
  const canvas = await graph(/Graph rencana/);
  expect(canvas.querySelectorAll(".react-flow__node")).toHaveLength(14);
  expect(canvas.querySelectorAll(".react-flow__edge")).toHaveLength(69);
  expect(screen.getByText("Tidak valid, belum lengkap")).toBeVisible();
  expect(screen.getByText("VerifiedBuild")).toBeVisible();
  expect(screen.getAllByText("Tidak ada yang tercatat")).toHaveLength(2);
});

test("DATA_INCOMPLETE: kandidat belum diperiksa, rencana tidak tersedia", async () => {
  useDiagnostic("demo-d1");
  const { user } = open("runId=demo-d1");
  await replay();
  expect(screen.getByRole("alert")).toHaveTextContent("Data tidak lengkap");
  press("Tampilkan tabel");
  expect(domainRow("Motherboard")).toHaveTextContent("Belum diperiksa");
  await user.click(screen.getByRole("tab", { name: "Rencana parsial" }));
  expect(await screen.findByText("Rencana tidak tersedia")).toBeVisible();
});

test("log tidak konsisten: replay dihentikan, log tetap terbaca", async () => {
  damageLog((page) => ({
    ...page,
    items: page.items.map((e) => (e.seq === 3 ? { ...e, afterCount: 0 } : e)),
  }));
  open("runId=demo-r1");
  expect(
    await screen.findByText("Data trace tidak lengkap atau tidak konsisten"),
  ).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Event 3: tercatat 2 → 0",
  );
  expect(screen.queryByRole("region", { name: "Replay" })).toBeNull();
  const log = screen.getByRole("table", { name: "Log event" });
  expect(within(log).getAllByRole("row")).toHaveLength(9);
  expect(within(log).queryByRole("button")).toBeNull();
});

test("halaman log kedua gagal: halaman pertama terbaca, Coba lagi melanjutkan", async () => {
  const { getEvents } = createFixtureApiAdapter();
  let fail = true;
  vi.spyOn(apiClient.api, "getEvents").mockImplementation(
    async (runId, { offset = 0, limit = 200 } = {}) => {
      if (offset > 0 && fail)
        throw new ApiError("HTTP", "Gagal sementara.", { status: 422 });
      const page = await getEvents(runId, { offset, limit: 5 });
      return { ...page, limit };
    },
  );
  open("runId=demo-r1");
  expect(await screen.findByText("Log event gagal dimuat")).toBeVisible();
  const log = screen.getByRole("table", { name: "Log event" });
  expect(within(log).getAllByRole("row")).toHaveLength(6);
  fail = false;
  press("Coba lagi");
  expect(await replay()).toHaveTextContent("Event 8 dari 8");
});

test("filter log menyembunyikan baris, bukan perubahan pada replay", async () => {
  const { user } = open("runId=demo-r1");
  const bar = await replay();
  await user.selectOptions(screen.getByLabelText("Constraint"), "C13");
  expect(screen.getByText("1 dari 8 event ditampilkan")).toBeVisible();
  press("Tampilkan event 5");
  expect(bar).toHaveTextContent("Event 5 dari 89 kandidat tersisa");
});

test("run tidak ditemukan dan run gagal dimuat dibedakan", async () => {
  const { router } = open("runId=tidak-ada");
  expect(await screen.findByText("Run tidak ditemukan")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Coba lagi" })).toBeNull();
  const { getRun } = createFixtureApiAdapter();
  vi.spyOn(apiClient.api, "getRun")
    .mockRejectedValueOnce(httpError(422, {}))
    .mockImplementation(getRun);
  await act(() => router.navigate("/visualizer?runId=demo-r1"));
  expect(await screen.findByText("Run gagal dimuat")).toBeVisible();
  press("Coba lagi");
  await replay();
});

test("run historis tidak mengubah rakitan; jawaban lama tidak menimpa run yang dilihat", async () => {
  const { getRun } = createFixtureApiAdapter();
  let release = () => {};
  const gate = new Promise<void>((done) => (release = done));
  vi.spyOn(apiClient.api, "getRun").mockImplementation(async (id, signal) => {
    if (id === "demo-r2") await gate;
    return getRun(id, id === "demo-r2" ? undefined : signal);
  });
  const { router } = open("runId=demo-r2");
  useBuildStore.setState({
    budgetIdr: 9_000_000,
    selections: { GPU: "DEMO-G1" },
    activeRunId: "demo-r0",
  });
  const before = useBuildStore.getState();
  await act(() => router.navigate("/visualizer?runId=demo-r1"));
  await replay();
  await act(async () => {
    release();
    await new Promise((done) => setTimeout(done, 50));
  });
  const info = screen.getByRole("region", { name: "Informasi run" });
  expect(info).toHaveTextContent("ID rundemo-r1");
  expect(info).toHaveTextContent("Run sebelumnya, hanya dibaca");
  expect(screen.getByRole("link", { name: "Buka run aktif" })).toHaveAttribute(
    "href",
    "/visualizer?runId=demo-r0",
  );
  expect(useBuildStore.getState()).toBe(before);
});

test("tab: panah keyboard, tersimpan di URL, dan menjeda replay", async () => {
  const { user, router } = open("runId=demo-r1");
  await replay();
  press("Putar");
  screen.getByRole("tab", { name: "Domain dan constraint" }).focus();
  await user.keyboard("{ArrowRight}");
  const plan = screen.getByRole("tab", { name: "Rencana parsial" });
  expect(plan).toHaveFocus();
  expect(plan).toHaveAttribute("aria-selected", "true");
  expect(router.state.location.search).toBe("?runId=demo-r1&tab=plan");
  expect(screen.getByRole("button", { name: "Putar" })).toBeVisible();
});
