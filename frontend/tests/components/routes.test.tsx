import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import {
  createMemoryRouter,
  RouterProvider,
  type RouteObject,
} from "react-router";
import { beforeEach, expect, test, vi } from "vitest";
import { createQueryClient } from "../../src/api/queries";
import { RouteError } from "../../src/app/RouteError";
import { routes } from "../../src/app/routes";

beforeEach(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  // jsdom belum mengimplementasikan method dialog; perilaku aslinya diuji di tests/e2e.
  HTMLDialogElement.prototype.close ??= () => undefined;
});

const open = (path: string, table: RouteObject[] = routes) =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider
        router={createMemoryRouter(table, { initialEntries: [path] })}
      />
    </QueryClientProvider>,
  );

test.each([
  ["/", "Rakit PC yang sesuai kebutuhanmu", "Beranda"],
  ["/builder", "Rakit PC", "Rakit PC"],
  ["/visualizer", "CP Visualizer", "CP Visualizer"],
  ["/summary", "Ringkasan", "Ringkasan"],
  ["/catalog", "Katalog komponen", "Katalog"],
])(
  "%s menampilkan halaman dan navigasi aktifnya",
  async (path, heading, navLabel) => {
    open(path);
    expect(
      await screen.findByRole("heading", { level: 1, name: heading }),
    ).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Navigasi utama" });
    expect(
      within(nav).getByRole("link", { current: "page" }),
    ).toHaveTextContent(navLabel);
  },
);

test("label data sintetis hanya tampil pada mode fixture", () => {
  vi.stubEnv("VITE_API_MODE", "http");
  const { unmount } = open("/");
  expect(
    screen.queryByText("MODE DEMO / DATA SINTETIS"),
  ).not.toBeInTheDocument();
  unmount();
  vi.stubEnv("VITE_API_MODE", "fixture");
  open("/");
  expect(screen.getByText("MODE DEMO / DATA SINTETIS")).toBeInTheDocument();
  vi.unstubAllEnvs();
});

test("alamat tak dikenal menampilkan pemulihan navigasi", () => {
  open("/tidak-ada");
  expect(
    screen.getByRole("heading", { level: 1, name: "Halaman tidak ditemukan" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ke Beranda" })).toHaveAttribute(
    "href",
    "/",
  );
});

test("halaman yang gagal dirender menampilkan pesan tanpa detail internal", () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const Broken = () => {
    throw new Error("detail internal");
  };
  open("/", [{ path: "/", element: <Broken />, errorElement: <RouteError /> }]);
  expect(
    screen.getByRole("button", { name: "Muat ulang" }),
  ).toBeInTheDocument();
  expect(screen.queryByText(/detail internal/)).not.toBeInTheDocument();
});
