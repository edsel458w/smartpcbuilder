import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { apiClient } from "../../src/api/client";
import { ApiError } from "../../src/api/errors";
import { renderApp } from "./renderApp";

vi.mock("../../src/api/client", async () => {
  const { createFixtureApiAdapter } =
    await import("../../src/api/fixtureAdapter");
  return { apiClient: { mode: "fixture", api: createFixtureApiAdapter() } };
});
afterEach(() => vi.restoreAllMocks());

const names = () =>
  within(screen.getByRole("main"))
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

test("kartu berasal dari ApiPort: harga rupiah dan spesifikasi per kategori", async () => {
  const list = vi.spyOn(apiClient.api, "listComponents");
  renderApp("/catalog?category=GPU");
  const card = (
    await screen.findByRole("heading", { name: "Demo GPU 120 W" })
  ).closest("li");
  expect(card).toHaveTextContent("Rp2.500.000");
  expect(card).toHaveTextContent("Panjang240 mm");
  expect(card).toHaveTextContent("Gambar belum tersedia");
  expect(names()).toEqual(["Demo GPU 120 W", "Demo GPU 220 W"]);
  expect(list.mock.calls[0]?.[0]).toEqual({
    version: "demo-1",
    category: "GPU",
    q: "",
    page: 1,
    limit: 12,
  });
});

test("pagination memuat halaman berikutnya dan fokus tidak hilang", async () => {
  const { user, router } = renderApp("/catalog");
  const next = await screen.findByRole("button", { name: "Berikutnya" });
  expect(names()).toHaveLength(12);
  expect(screen.getByRole("button", { name: "Sebelumnya" })).toBeDisabled();
  await user.click(next);
  await waitFor(() => expect(names()).toEqual(["Demo PSU 650 W"]));
  expect(router.state.location.search).toBe("?page=2");
  expect(screen.getByText("13 komponen, halaman 2")).toHaveFocus();
  expect(screen.getByRole("button", { name: "Berikutnya" })).toBeDisabled();
});

test("filter dan pencarian digabung, kembali ke halaman 1, dan tersimpan di alamat", async () => {
  const { user, router } = renderApp("/catalog?page=2");
  await screen.findByText("Demo PSU 650 W");
  await user.selectOptions(screen.getByLabelText("Kategori"), "CPU");
  await waitFor(() =>
    expect(names()).toEqual(["Demo CPU AM4", "Demo CPU AM5"]),
  );
  expect(router.state.location.search).toBe("?category=CPU");
  const list = vi.spyOn(apiClient.api, "listComponents");
  await user.type(screen.getByLabelText("Cari nama, merek, atau SKU"), "am5");
  await waitFor(() => expect(names()).toEqual(["Demo CPU AM5"]));
  expect(router.state.location.search).toBe("?category=CPU&q=am5");
  // Satu permintaan setelah selesai mengetik, bukan satu per huruf.
  expect(list).toHaveBeenCalledTimes(1);
});

test("tanpa hasil: hapus filter mengosongkan kotak pencarian juga", async () => {
  const { user } = renderApp("/catalog?q=tidak-ada");
  expect(
    await screen.findByText("Tidak ada hasil untuk filter ini"),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Hapus filter" }));
  await screen.findByText("13 komponen, halaman 1");
  expect(screen.getByLabelText("Cari nama, merek, atau SKU")).toHaveValue("");
});

test("halaman lewat akhir dibedakan dari hasil kosong", async () => {
  const { user } = renderApp("/catalog?page=9");
  expect(await screen.findByText("Halaman ini tidak ada")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Ke halaman pertama" }));
  await waitFor(() => expect(names()).toHaveLength(12));
});

test.each(["?category=MONITOR&page=-3", "?page=abc", "?page=1.5"])(
  "parameter alamat yang rusak %s kembali ke bawaan",
  async (search) => {
    renderApp(`/catalog${search}`);
    expect(
      await screen.findByText("13 komponen, halaman 1"),
    ).toBeInTheDocument();
  },
);

test("gagal memuat daftar: pesan dan coba lagi, bukan katalog kosong", async () => {
  vi.spyOn(apiClient.api, "listComponents").mockRejectedValueOnce(
    new ApiError("HTTP", "Versi katalog tidak ditemukan.", { status: 404 }),
  );
  const { user } = renderApp("/catalog");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Versi katalog tidak ditemukan.",
  );
  expect(screen.queryByText(/Tidak ada hasil/)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Coba lagi" }));
  await waitFor(() => expect(names()).toHaveLength(12));
});

test("katalog tanpa versi aktif", async () => {
  vi.spyOn(apiClient.api, "listVersions").mockResolvedValue({
    items: [],
    defaultVersion: null,
  });
  renderApp("/catalog");
  expect(
    await screen.findByText("Belum ada data komponen"),
  ).toBeInTheDocument();
});

test("detail menampilkan semua atribut dan mengarah ke kategori di Builder", async () => {
  const { user, router } = renderApp("/catalog?category=MB");
  await user.click(
    await screen.findByRole("button", {
      name: "Detail spesifikasi Demo Motherboard AM5",
    }),
  );
  const dialog = screen.getByRole("dialog", { name: "Demo Motherboard AM5" });
  expect(dialog).toHaveTextContent("Dukungan storageNVMe (M.2 2280)");
  expect(dialog).toHaveTextContent("SumberTidak tersedia");
  expect(dialog).toHaveTextContent("Data sintetis");
  await user.click(
    within(dialog).getByRole("link", { name: "Pilih Motherboard di Rakit PC" }),
  );
  expect(
    await screen.findByRole("dialog", { name: "Pilih Motherboard" }),
  ).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/builder");
});
