import { screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { apiClient } from "../../src/api/client";
import { ApiError } from "../../src/api/errors";
import { useBuildStore } from "../../src/stores/buildStore";
import { renderApp } from "./renderApp";

vi.mock("../../src/api/client", async () => {
  const { createFixtureApiAdapter } =
    await import("../../src/api/fixtureAdapter");
  return { apiClient: { mode: "fixture", api: createFixtureApiAdapter() } };
});
afterEach(() => vi.restoreAllMocks());

const LABELS = [
  "Processor",
  "Motherboard",
  "RAM",
  "Graphics Card",
  "Power Supply",
  "Storage",
  "Casing",
  "CPU Cooler",
];
const panel = () => screen.getByRole("region", { name: "Hasil pemeriksaan" });
const slot = (label: string) =>
  screen.getByRole("heading", { level: 3, name: label }).closest("li");
const selections = () => useBuildStore.getState().selections;

async function applyBudget(user: UserEvent, text: string) {
  const input = await screen.findByLabelText("Anggaran maksimal (rupiah)");
  await user.clear(input);
  if (text) await user.type(input, text);
  await user.click(screen.getByRole("button", { name: "Terapkan" }));
  return input;
}
async function pick(user: UserEvent, label: string, item: string) {
  await user.click(
    screen.getByRole("button", {
      name: new RegExp(`^(Pilih|Ganti) ${label}$`),
    }),
  );
  await user.click(
    await screen.findByRole("button", { name: `Pilih ${item}` }),
  );
}

test("awal: delapan slot kosong, tanpa hasil atau permintaan run", async () => {
  const runCp = vi.spyOn(apiClient.api, "runCp");
  renderApp("/builder");
  await screen.findByText("0 dari 8 dipilih");
  for (const label of LABELS)
    expect(slot(label)).toHaveTextContent("Belum dipilih");
  expect(panel()).toHaveTextContent("Belum dihitung");
  expect(panel()).toHaveTextContent("Kandidat tersisaBelum tersedia");
  expect(runCp).not.toHaveBeenCalled();
});

test.each(["", "0", "-5", "1.5", "sepuluh"])(
  "anggaran %j ditolak di tempatnya tanpa mengirim run",
  async (text) => {
    const runCp = vi.spyOn(apiClient.api, "runCp");
    const { user } = renderApp("/builder");
    const input = await applyBudget(user, text);
    expect(input).toBeInvalid();
    expect(input).toHaveFocus();
    expect(input).toHaveAccessibleDescription(
      /anggaran.*(angka|lebih|Masukkan)/i,
    );
    expect(runCp).not.toHaveBeenCalled();
    expect(useBuildStore.getState().budgetIdr).toBeNull();
  },
);

test("anggaran dikirim sebagai integer setelah Enter, bukan saat mengetik", async () => {
  const runCp = vi.spyOn(apiClient.api, "runCp");
  const { user } = renderApp("/builder");
  const input = await screen.findByLabelText("Anggaran maksimal (rupiah)");
  await user.type(input, "10000000");
  expect(runCp).not.toHaveBeenCalled();
  await user.type(input, "{Enter}");
  expect(input).toHaveValue("10.000.000");
  await waitFor(() => expect(panel()).toHaveTextContent("13 dari 13"));
  expect(runCp).toHaveBeenCalledTimes(1);
  expect(runCp.mock.calls[0]?.[0]).toMatchObject({
    version: "demo-1",
    budgetIdr: 10_000_000,
    selections: {},
  });
  expect(slot("Processor")).toHaveTextContent("2 kandidat tersisa");
});

test("pilih, ganti, hapus, dan reset mengirim snapshot lengkap setiap kali", async () => {
  const runCp = vi.spyOn(apiClient.api, "runCp");
  const { user } = renderApp("/builder");
  await applyBudget(user, "10000000");

  await pick(user, "Processor", "Demo CPU AM5");
  await waitFor(() => expect(panel()).toHaveTextContent("9 dari 13"));
  expect(slot("Processor")).toHaveTextContent("Demo CPU AM5Rp2.400.000");
  expect(panel()).toHaveTextContent("Subtotal pilihan AndaRp2.400.000");
  // Singleton hasil CP hanya ditampilkan, tidak menjadi pilihan pengguna.
  expect(slot("Motherboard")).toHaveTextContent(
    "Belum dipilihSatu kandidat tersisa: DEMO-M2",
  );
  expect(selections()).toEqual({ CPU: "DEMO-P2" });

  await pick(user, "Processor", "Demo CPU AM4");
  await waitFor(() =>
    expect(slot("Processor")).toHaveTextContent("Demo CPU AM4"),
  );
  expect(selections()).toEqual({ CPU: "DEMO-P1" });

  await user.click(screen.getByRole("button", { name: "Hapus Processor" }));
  expect(selections()).toEqual({});
  expect(screen.getByRole("button", { name: "Pilih Processor" })).toHaveFocus();
  await waitFor(() => expect(panel()).toHaveTextContent("13 dari 13"));

  await pick(user, "Power Supply", "Demo PSU 450 W");
  await user.click(screen.getByRole("button", { name: "Reset pilihan" }));
  await user.click(screen.getByRole("button", { name: "Batal" }));
  expect(selections()).toEqual({ PSU: "DEMO-U1" });
  await user.click(screen.getByRole("button", { name: "Reset pilihan" }));
  await user.click(screen.getByRole("button", { name: "Hapus semua pilihan" }));
  expect(selections()).toEqual({});
  expect(useBuildStore.getState().budgetIdr).toBe(10_000_000);

  const sent = runCp.mock.calls.map(([input]) => input);
  expect(sent.map((input) => input.selections)).toEqual([
    {},
    { CPU: "DEMO-P2" },
    { CPU: "DEMO-P1" },
    {},
    { PSU: "DEMO-U1" },
    {},
  ]);
  expect(sent.map((input) => input.revision)).toEqual([1, 2, 3, 4, 5, 6]);
});

test("komponen boleh dipilih sebelum anggaran; run menunggu anggaran", async () => {
  const runCp = vi.spyOn(apiClient.api, "runCp");
  const { user } = renderApp("/builder");
  await screen.findByText("0 dari 8 dipilih");
  await pick(user, "Processor", "Demo CPU AM5");
  expect(await screen.findByText("1 dari 8 dipilih")).toBeInTheDocument();
  expect(runCp).not.toHaveBeenCalled();
  await applyBudget(user, "10000000");
  await waitFor(() => expect(panel()).toHaveTextContent("9 dari 13"));
});

test("konflik menampilkan aturan dan tidak mengubah pilihan", async () => {
  const { user } = renderApp("/builder");
  await applyBudget(user, "10000000");
  await pick(user, "Processor", "Demo CPU AM5");
  await pick(user, "Motherboard", "Demo Motherboard AM4");
  const alert = await within(panel()).findByRole("alert");
  expect(alert).toHaveTextContent("Konflik constraintC01:");
  expect(selections()).toEqual({ CPU: "DEMO-P2", MB: "DEMO-M1" });
});

test("input tanpa rekaman: pesan jelas, tanpa angka, tanpa tombol yang sia-sia", async () => {
  const { user } = renderApp("/builder");
  await applyBudget(user, "12345678");
  expect(await within(panel()).findByRole("alert")).toHaveTextContent(
    "Skenario demo belum tersedia",
  );
  expect(panel()).toHaveTextContent("Kandidat tersisaBelum tersedia");
  expect(
    within(panel()).queryByRole("button", { name: "Coba lagi" }),
  ).not.toBeInTheDocument();
});

test("jaringan putus: draft tetap ada dan Coba lagi mengirim input yang sama", async () => {
  const runCp = vi
    .spyOn(apiClient.api, "runCp")
    .mockRejectedValueOnce(new ApiError("NETWORK_ERROR", "Tidak terhubung."));
  const { user } = renderApp("/builder");
  await applyBudget(user, "10000000");
  await user.click(
    await within(panel()).findByRole("button", { name: "Coba lagi" }),
  );
  await waitFor(() => expect(panel()).toHaveTextContent("13 dari 13"));
  expect(runCp.mock.calls[1]?.[0]).toEqual(runCp.mock.calls[0]?.[0]);
});

test("alamat dengan kategori membuka dialognya; kategori asing diabaikan", async () => {
  const { router } = renderApp("/builder?category=RAM");
  const dialog = await screen.findByRole("dialog", { name: "Pilih RAM" });
  expect(
    await within(dialog).findByText("Demo RAM DDR4 16 GB"),
  ).toBeInTheDocument();
  await router.navigate("/builder?category=MONITOR");
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
});

test("rakitan tetap ada setelah berpindah halaman", async () => {
  const { user, router } = renderApp("/builder");
  await applyBudget(user, "10000000");
  await pick(user, "Processor", "Demo CPU AM5");
  await waitFor(() => expect(panel()).toHaveTextContent("9 dari 13"));
  await router.navigate("/catalog");
  await screen.findByText("13 komponen, halaman 1");
  await router.navigate("/builder");
  await waitFor(() => expect(panel()).toHaveTextContent("9 dari 13"));
  expect(screen.getByLabelText("Anggaran maksimal (rupiah)")).toHaveValue(
    "10.000.000",
  );
});
