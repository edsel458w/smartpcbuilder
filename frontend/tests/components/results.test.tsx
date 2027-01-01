import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { apiClient } from "../../src/api/client";
import { ApiError, httpError } from "../../src/api/errors";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { useBuildStore } from "../../src/stores/buildStore";
import type { Selections } from "../../src/types/component";
import { renderApp } from "./renderApp";

vi.mock("../../src/api/client", async () => {
  const { createFixtureApiAdapter: create } =
    await import("../../src/api/fixtureAdapter");
  return { apiClient: { mode: "fixture", api: create() } };
});
afterEach(() => vi.restoreAllMocks());

const P2 = { CPU: "DEMO-P2" };
const P2U1 = { ...P2, PSU: "DEMO-U1" };
const panel = () => screen.getByRole("region", { name: "Hasil pemeriksaan" });
const rules = () =>
  screen.getByRole("list", { name: "Hasil constraint C01 sampai C13" });
const candidates = (label: string) =>
  screen.getByRole("list", { name: `Kandidat ${label}` });
const row = (list: HTMLElement, text: string) =>
  within(list).getByText(text).closest("li");

/** Rakitan langsung terisi; anggaran diterapkan lewat UI agar run dikirim seperti biasa. */
async function build(selections: Selections, budget = "10000000") {
  const view = renderApp("/builder");
  useBuildStore.setState({ selections });
  await applyBudget(view.user, budget);
  return view;
}
async function applyBudget(
  user: ReturnType<typeof renderApp>["user"],
  budget: string,
) {
  const input = await screen.findByLabelText("Anggaran maksimal (rupiah)");
  await user.clear(input);
  await user.type(input, `${budget}{Enter}`);
}
function useDiagnostic(diagnosticScenarioId: string) {
  const api = createFixtureApiAdapter({ diagnosticScenarioId });
  vi.spyOn(apiClient.api, "runCp").mockImplementation(api.runCp);
  vi.spyOn(apiClient.api, "getEvents").mockImplementation(api.getEvents);
}

test("PARTIAL: 13, 12, 9, reduksi 25%, batas bawah bukan total final", async () => {
  await build(P2);
  await waitFor(() => expect(panel()).toHaveTextContent("9 dari 13"));
  expect(panel()).toHaveTextContent(
    "Awal13Setelah pilihan12Setelah propagasi9Reduksi oleh CP25%",
  );
  expect(panel()).toHaveTextContent(
    "Batas bawah (bukan total final)Rp9.600.000",
  );
  expect(panel()).toHaveTextContent("Total finalBelum final");
  expect(panel()).not.toHaveTextContent("Sisa anggaran");
  expect(panel()).toHaveTextContent("Estimasi kebutuhan PSU294 W");
  expect(screen.getByText("9 lulus, 4 belum dapat dipastikan")).toBeVisible();
});

test("kandidat dibedakan dan alasannya dari log", async () => {
  await build(P2);
  await screen.findByText("C01: Socket AM4 tidak cocok dengan CPU AM5.");
  expect(row(candidates("Processor"), "DEMO-P2")).toHaveTextContent(
    "Pilihan Anda",
  );
  expect(row(candidates("Processor"), "DEMO-P1")).toHaveTextContent(
    /Di luar pilihan Anda$/,
  );
  expect(row(candidates("Motherboard"), "DEMO-M2")).toHaveTextContent(
    "Satu kandidat tersisa",
  );
  expect(row(candidates("Power Supply"), "DEMO-U1")).toHaveTextContent(
    /Tersisa$/,
  );
  expect(row(candidates("Graphics Card"), "DEMO-G2")).toHaveTextContent(
    "TereliminasiC13: Batas bawah dengan G2 Rp11.600.000 melebihi anggaran.",
  );
});

test("COMPLETE: 13 lulus, rencana valid, total final dan sisa", async () => {
  await build(P2U1);
  await waitFor(() =>
    expect(panel()).toHaveTextContent("Konfigurasi tervalidasi"),
  );
  expect(panel()).toHaveTextContent("Total finalRp9.600.000");
  expect(panel()).toHaveTextContent("Sisa anggaranRp400.000");
  expect(panel()).toHaveTextContent("Reduksi oleh CP27,27%");
  expect(panel()).toHaveTextContent("Rencana perakitanValid");
  expect(screen.getByText("13 lulus")).toBeVisible();
  expect(screen.getAllByText(/setelah propagasi 1$/)).toHaveLength(8);
});

test("C13: anggaran dan pilihan tetap; tombol menuju input anggaran", async () => {
  const { user } = await build(P2U1, "9000000");
  const alert = await within(panel()).findByRole("alert");
  expect(alert).toHaveTextContent(
    "C13: Batas bawah Rp9.600.000 melampaui anggaran Rp9.000.000.",
  );
  expect(panel()).toHaveTextContent("Total finalBelum final");
  expect(row(rules(), "C13")).toHaveTextContent("Gagal");
  await user.click(
    within(alert).getByRole("button", { name: "Ubah anggaran" }),
  );
  expect(screen.getByLabelText("Anggaran maksimal (rupiah)")).toHaveFocus();
  expect(useBuildStore.getState()).toMatchObject({
    budgetIdr: 9_000_000,
    selections: P2U1,
  });
});

test("C01: slot ditandai, aturan lain tidak disebut gagal, tombol membuka kategori", async () => {
  const { user } = await build({ ...P2, MB: "DEMO-M1" });
  const alert = await within(panel()).findByRole("alert");
  expect(alert).toHaveTextContent("SKU terkait: DEMO-P2, DEMO-M1");
  expect(screen.getAllByText("Terlibat konflik")).toHaveLength(2);
  expect(screen.getByText("1 gagal, 12 belum dapat dipastikan")).toBeVisible();
  expect(row(rules(), "C02")).toHaveTextContent("Belum dapat dipastikan");
  expect(
    within(alert).queryByRole("button", { name: "Ubah anggaran" }),
  ).not.toBeInTheDocument();
  await user.click(
    within(alert).getByRole("button", { name: "Ubah Motherboard" }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Pilih Motherboard",
  });
  const chosen = (await within(dialog).findByText("DEMO-M1")).parentElement;
  expect(chosen).toHaveTextContent(/Pilihan Anda.*Tereliminasi/);
});

test("dialog memperingatkan kandidat tereliminasi, tetapi tetap bisa dipilih", async () => {
  const { user } = await build(P2);
  await waitFor(() => expect(panel()).toHaveTextContent("9 dari 13"));
  await user.click(screen.getByRole("button", { name: "Pilih Motherboard" }));
  const choose = await screen.findByRole("button", {
    name: "Pilih Demo Motherboard AM4",
  });
  await waitFor(() =>
    expect(choose).toHaveAccessibleDescription(
      /Tereliminasi C01: Socket AM4 tidak cocok dengan CPU AM5\. Jika tetap dipilih/,
    ),
  );
  expect(
    screen.getByRole("button", { name: "Pilih Demo Motherboard AM5" }),
  ).toHaveAccessibleDescription("Satu kandidat tersisa");
  await user.click(choose);
  expect(await within(panel()).findByRole("alert")).toHaveTextContent("C01:");
  expect(useBuildStore.getState().selections).toEqual({
    ...P2,
    MB: "DEMO-M1",
  });
});

test("DATA_INCOMPLETE: tanpa klaim lulus atau tersisa", async () => {
  useDiagnostic("demo-d1");
  await build(P2);
  const alert = await within(panel()).findByRole("alert");
  expect(alert).toHaveTextContent("Data tidak lengkap");
  expect(screen.getByText("13 belum dapat dipastikan")).toBeVisible();
  expect(row(candidates("Motherboard"), "DEMO-M2")).toHaveTextContent(
    "Belum diperiksa",
  );
  expect(panel()).toHaveTextContent("Rencana perakitanBelum tersedia");
  expect(panel()).not.toHaveTextContent("Setelah propagasi");
  expect(screen.queryByText(/kandidat tersisa/)).not.toBeInTheDocument();
  expect(screen.getAllByText(/setelah propagasi N\/A$/)).toHaveLength(8);
  expect(
    within(alert).getByRole("button", { name: "Tinjau Motherboard" }),
  ).toBeVisible();
});

test("PLAN_CONFLICT: constraint lulus, tetapi rencana dan total tidak final", async () => {
  useDiagnostic("demo-d2");
  const { user } = await build(P2U1);
  const alert = await within(panel()).findByRole("alert");
  expect(alert).toHaveTextContent("Konflik rencana");
  expect(panel()).toHaveTextContent("Rencana perakitanTidak valid");
  expect(panel()).toHaveTextContent("Goal terbukaVerifiedBuild");
  expect(panel()).toHaveTextContent("Total finalBelum final");
  expect(screen.getByText("13 lulus")).toBeVisible();
  await user.click(
    within(alert).getByRole("button", { name: "Tinjau komponen" }),
  );
  expect(screen.getByRole("region", { name: "Komponen" })).toHaveFocus();
});

test("aturan yang tidak dilaporkan tampil belum dievaluasi, bukan gagal", async () => {
  const api = createFixtureApiAdapter({ diagnosticScenarioId: "demo-d1" });
  vi.spyOn(apiClient.api, "runCp").mockImplementation(async (input) => ({
    ...(await api.runCp(input)),
    constraints: [],
  }));
  await build(P2);
  expect(await screen.findByText("13 belum dievaluasi")).toBeVisible();
  expect(rules()).not.toHaveTextContent("Gagal");
});

test.each([
  ["404", httpError(404, null), "Data tidak ditemukan.", false],
  ["422", httpError(422, null), "Input tidak valid.", false],
  ["500", httpError(500, null), "Server sedang bermasalah.", true],
  ["503", httpError(503, null), "Server sedang bermasalah.", true],
  ["timeout", new ApiError("TIMEOUT", "Terlalu lama."), "Terlalu lama.", true],
  [
    "respons rusak",
    new ApiError("INVALID_RESPONSE", "Tidak sesuai kontrak."),
    "Tidak sesuai kontrak.",
    true,
  ],
])(
  "ERROR %s: hasil lama berlabel dan pemulihan sesuai",
  async (_name, error, message, retry) => {
    const { user } = await build(P2U1);
    await waitFor(() =>
      expect(panel()).toHaveTextContent("Konfigurasi tervalidasi"),
    );
    vi.spyOn(apiClient.api, "runCp").mockRejectedValueOnce(error);
    await applyBudget(user, "9000000");
    const alert = await within(panel()).findByRole("alert");
    expect(alert).toHaveTextContent(`Tidak dapat menghitung${message}`);
    expect(panel()).not.toHaveTextContent("Konfigurasi tervalidasi");
    expect(panel()).toHaveTextContent(
      "AnggaranRp9.000.000Hasil sebelumnyaUntuk anggaran Rp10.000.000, DEMO-P2, DEMO-U1.",
    );
    expect(screen.getAllByText("Hasil sebelumnya")).toHaveLength(3);
    const button = within(alert).queryByRole("button", { name: "Coba lagi" });
    expect(button !== null).toBe(retry);
    if (!button) return;
    await user.click(button);
    await waitFor(() => expect(panel()).toHaveTextContent("C13:"));
    expect(screen.queryByText("Hasil sebelumnya")).not.toBeInTheDocument();
  },
);

test("422 per field mengarahkan ke input yang ditolak", async () => {
  vi.spyOn(apiClient.api, "runCp").mockRejectedValueOnce(
    new ApiError("HTTP", "Input tidak valid.", {
      status: 422,
      details: [{ field: "selections.CPU", message: "SKU tidak dikenal." }],
    }),
  );
  const { user } = await build(P2);
  const alert = await within(panel()).findByRole("alert");
  expect(alert).toHaveTextContent("SKU tidak dikenal.");
  await user.click(
    within(alert).getByRole("button", { name: "Ubah Processor" }),
  );
  expect(
    await screen.findByRole("dialog", { name: "Pilih Processor" }),
  ).toBeInTheDocument();
});

test("log gagal dimuat: status tetap ada dan alasan bisa dimuat ulang", async () => {
  vi.spyOn(apiClient.api, "getEvents").mockRejectedValueOnce(
    new ApiError("INVALID_RESPONSE", "rusak"),
  );
  const { user } = await build(P2);
  const reload = await screen.findByRole("button", {
    name: "Muat ulang alasan",
  });
  expect(row(candidates("Motherboard"), "DEMO-M1")).toHaveTextContent(
    "TereliminasiAlasan gagal dimuat.",
  );
  await user.click(reload);
  await screen.findByText("C01: Socket AM4 tidak cocok dengan CPU AM5.");
});

test("selama menghitung: hasil lama berlabel, slot dan dialog tidak memakainya", async () => {
  const { user } = await build(P2);
  await waitFor(() => expect(panel()).toHaveTextContent("9 dari 13"));
  vi.spyOn(apiClient.api, "runCp").mockReturnValueOnce(
    new Promise(() => undefined),
  );
  await applyBudget(user, "9000000");
  expect(panel()).toHaveTextContent("Menghitung constraint…");
  expect(screen.getAllByText("Hasil sebelumnya")).toHaveLength(3);
  expect(
    screen
      .getByRole("heading", { level: 3, name: "Motherboard" })
      .closest("li"),
  ).not.toHaveTextContent("kandidat tersisa");
  await user.click(screen.getByRole("button", { name: "Pilih Motherboard" }));
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByText("Demo Motherboard AM4");
  expect(dialog).toHaveTextContent("Status kandidat sedang dihitung.");
  expect(dialog).not.toHaveTextContent("Tereliminasi");
});
