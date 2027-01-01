import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { apiClient } from "../../src/api/client";
import { ApiError, httpError } from "../../src/api/errors";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { useBuildStore } from "../../src/stores/buildStore";
import type { RunView } from "../../src/types/cp";
import { renderApp } from "./renderApp";

vi.mock("../../src/api/client", async () => {
  const { createFixtureApiAdapter: create } =
    await import("../../src/api/fixtureAdapter");
  return { apiClient: { mode: "fixture", api: create() } };
});
afterEach(() => {
  vi.restoreAllMocks();
});

const open = (runId: string) => renderApp(`/summary?runId=${runId}`);
const region = (name: string) => screen.findByRole("region", { name });
const costs = () => region("Biaya dan daya");
const table = () =>
  screen.findByRole("table", { name: "Komponen per kategori" });
const row = async (label: string) => {
  const found = within(await table())
    .getByText(label, { selector: "p" })
    .closest("tr");
  if (!found) throw new Error(`Baris ${label} tidak ada`);
  return found;
};
const link = (name: string) => screen.getByRole("link", { name });
const activate = (runId: string) =>
  act(() => useBuildStore.setState({ activeRunId: runId }));
function changeRun(change: (run: RunView) => RunView, scenarioId?: string) {
  const { getRun } = createFixtureApiAdapter({
    diagnosticScenarioId: scenarioId,
  });
  vi.spyOn(apiClient.api, "getRun").mockImplementation(async (...args) =>
    change(await getRun(...args)),
  );
}

test("tanpa run: petunjuk ke Builder, tanpa angka", async () => {
  renderApp("/summary");
  expect(await screen.findByText("Belum ada run")).toBeVisible();
  expect(link("Buka Rakit PC")).toHaveAttribute("href", "/builder");
  expect(document.body).not.toHaveTextContent(/Rp\d/);
});

test("COMPLETE: total, sisa, daya, aturan, dan delapan komponen", async () => {
  const runCp = vi.spyOn(apiClient.api, "runCp");
  open("demo-r2");
  expect(
    await screen.findByRole("heading", {
      level: 2,
      name: "Konfigurasi tervalidasi",
    }),
  ).toBeVisible();
  const panel = await costs();
  await waitFor(() =>
    expect(panel).toHaveTextContent("Rating PSU terpilih450 W"),
  );
  expect(panel).toHaveTextContent("Total hargaRp9.600.000");
  expect(panel).toHaveTextContent("AnggaranRp10.000.000");
  expect(panel).toHaveTextContent("Sisa anggaranRp400.000");
  expect(panel).toHaveTextContent("Estimasi kebutuhan PSU294W");
  expect(panel).toHaveTextContent("Aturan lulus13 dari 13");

  await waitFor(async () =>
    expect(await table()).toHaveTextContent("Demo CPU AM5"),
  );
  expect(within(await table()).getAllByRole("row")).toHaveLength(9);
  const cpu = await row("Processor");
  expect(cpu).toHaveTextContent("DEMO-P2");
  expect(cpu).toHaveTextContent("Rp2.400.000");
  expect(cpu).toHaveTextContent("Pilihan Anda");
  expect(cpu).toHaveTextContent("Socket AM5");
  const board = await row("Motherboard");
  await waitFor(() => expect(board).toHaveTextContent(/Rp\d/));
  expect(board).toHaveTextContent("DEMO-M2");
  expect(board).toHaveTextContent("Hasil CP");
  expect(board).not.toHaveTextContent("Pilihan Anda");

  expect(
    within(
      screen.getByRole("list", { name: "Hasil constraint C01 sampai C13" }),
    ).getAllByRole("listitem"),
  ).toHaveLength(13);
  expect(await region("Rencana parsial")).toHaveTextContent(
    "15 operator, 22 ordering, dan 53 causal link.",
  );
  expect(link("Buka rencana di CP Visualizer")).toHaveAttribute(
    "href",
    "/visualizer?runId=demo-r2&tab=plan",
  );
  expect(screen.getByText(/Verifikasi spesifikasi resmi/)).toBeVisible();
  expect(runCp).not.toHaveBeenCalled();
});

test("PARTIAL: berlabel sementara, batas bawah, dan kategori belum final", async () => {
  open("demo-r1");
  expect(await screen.findByText("Ringkasan sementara")).toBeVisible();
  const panel = await costs();
  expect(panel).toHaveTextContent("Batas bawah biayaRp9.600.000Bukan total");
  expect(panel).toHaveTextContent("Kategori belum final1 dari 8Power Supply");
  const psu = await row("Power Supply");
  expect(psu).toHaveTextContent("Belum final");
  expect(psu).toHaveTextContent("2 kandidat");
  expect(psu).not.toHaveTextContent(/Rp\d/);
});

test.each([
  ["demo-r1", undefined],
  ["demo-r3", undefined],
  ["demo-r4", undefined],
  ["demo-d1", "demo-d1"],
  ["demo-d2", "demo-d2"],
])("%s tidak menampilkan total final atau klaim valid", async (id, harness) => {
  // Total yang keliru ikut terkirim pun tidak boleh tampil.
  changeRun(
    (run) => ({ ...run, finalTotalIdr: 1234, remainingBudgetIdr: 5678 }),
    harness,
  );
  open(id);
  expect(await costs()).toHaveTextContent("total final belum tersedia");
  expect(document.body).not.toHaveTextContent(
    /tervalidasi|Total harga|Sisa anggaran|Rp1\.234|Rp5\.678/,
  );
});

test("CONFLICT run aktif: alasan dan tautan ke input penyebab", async () => {
  open("demo-r4");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "C01: Socket CPU AM5 tidak kompatibel dengan motherboard AM4.",
  );
  expect(screen.queryByRole("link", { name: "Ubah Motherboard" })).toBeNull();
  activate("demo-r4");
  expect(link("Ubah Motherboard")).toHaveAttribute(
    "href",
    "/builder?category=MB",
  );
  expect(link("Ubah Processor")).toBeVisible();
  const board = await row("Motherboard");
  expect(board).toHaveTextContent("Pilihan Anda");
  expect(board).toHaveTextContent("Domain kosong");
  expect(await costs()).toHaveTextContent("Batas bawah biayaN/A");
});

test("PLAN_CONFLICT: alasan dan jalan revisi", async () => {
  changeRun((run) => run, "demo-d2");
  open("demo-d2");
  activate("demo-d2");
  expect(await screen.findByRole("alert")).toHaveTextContent("Konflik rencana");
  expect(link("Tinjau anggaran dan komponen")).toHaveAttribute(
    "href",
    "/builder",
  );
  expect(await region("Rencana parsial")).toHaveTextContent("Tidak valid");
});

test("DATA_INCOMPLETE: belum diperiksa dan rencana tidak tersedia", async () => {
  changeRun((run) => run, "demo-d1");
  open("demo-d1");
  activate("demo-d1");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Data tidak lengkap",
  );
  expect(link("Tinjau Motherboard")).toBeVisible();
  expect(await costs()).toHaveTextContent("Estimasi kebutuhan PSUN/A");
  expect(await row("Casing")).toHaveTextContent(/Belum diperiksa--$/);
  expect(
    screen.getByText("Rencana tidak tersedia untuk run ini."),
  ).toBeVisible();
});

test("detail katalog gagal: SKU dan total tetap tampil, bisa dicoba lagi", async () => {
  const { listComponents } = createFixtureApiAdapter();
  let fail = true;
  vi.spyOn(apiClient.api, "listComponents").mockImplementation((...args) =>
    fail
      ? Promise.reject(new ApiError("HTTP", "Gagal.", { status: 422 }))
      : listComponents(...args),
  );
  open("demo-r2");
  const retry = await screen.findByRole("button", {
    name: "Coba lagi Power Supply",
  });
  const psu = await row("Power Supply");
  expect(psu).toHaveTextContent("DEMO-U1");
  expect(psu).toHaveTextContent("N/A");
  const panel = await costs();
  expect(panel).toHaveTextContent("Total hargaRp9.600.000");
  expect(panel).toHaveTextContent("Rating PSU terpilihN/A");
  fail = false;
  fireEvent.click(retry);
  await waitFor(() =>
    expect(panel).toHaveTextContent("Rating PSU terpilih450 W"),
  );
  expect(psu).toHaveTextContent("Rp600.000");
});

test("loading, run tidak ditemukan, dan run gagal dimuat dibedakan", async () => {
  const { router } = open("tidak-ada");
  expect(await screen.findByText("Memuat run")).toBeInTheDocument();
  expect(await screen.findByText("Run tidak ditemukan")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Coba lagi" })).toBeNull();
  const { getRun } = createFixtureApiAdapter();
  vi.spyOn(apiClient.api, "getRun")
    .mockRejectedValueOnce(httpError(422, {}))
    .mockImplementation(getRun);
  await act(() => router.navigate("/summary?runId=demo-r2"));
  expect(await screen.findByText("Run gagal dimuat")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
  expect(await costs()).toHaveTextContent("Rp9.600.000");
});

test("run historis tidak mengubah rakitan; jawaban lama tidak menimpa run yang dilihat", async () => {
  const { getRun } = createFixtureApiAdapter();
  let release = () => {};
  const gate = new Promise<void>((done) => (release = done));
  vi.spyOn(apiClient.api, "getRun").mockImplementation(async (id, signal) => {
    if (id === "demo-r2") await gate;
    return getRun(id, id === "demo-r2" ? undefined : signal);
  });
  const { router } = open("demo-r2");
  useBuildStore.setState({
    budgetIdr: 9_000_000,
    selections: { GPU: "DEMO-G1" },
    activeRunId: "demo-r0",
  });
  const before = useBuildStore.getState();
  await act(() => router.navigate("/summary?runId=demo-r1"));
  await costs();
  await act(async () => {
    release();
    await new Promise((done) => setTimeout(done, 50));
  });
  expect(screen.getByText(/ID run demo-r1/)).toBeVisible();
  expect(screen.queryByText("Konfigurasi tervalidasi")).toBeNull();
  expect(screen.getByText("Run sebelumnya, hanya dibaca")).toBeVisible();
  expect(link("Buka run aktif")).toHaveAttribute(
    "href",
    "/summary?runId=demo-r0",
  );
  expect(useBuildStore.getState()).toBe(before);
});

test("input yang sedang dihitung atau gagal tidak menampilkan hasil lama", async () => {
  renderApp("/summary");
  await screen.findByText("Belum ada run");
  act(() =>
    useBuildStore.setState({
      error: new ApiError("HTTP", "Server gagal.", { status: 500 }),
      staleRunId: "demo-r2",
    }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("Server gagal.");
  expect(screen.queryByText("Konfigurasi tervalidasi")).toBeNull();
  await waitFor(() =>
    expect(link("Lihat hasil sebelumnya")).toHaveAttribute(
      "href",
      "/summary?runId=demo-r2",
    ),
  );
});
