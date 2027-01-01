import { QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { vi } from "vitest";
import { createQueryClient } from "../../src/api/queries";
import { routes } from "../../src/app/routes";
import { useBuildStore } from "../../src/stores/buildStore";

/** Seluruh aplikasi pada satu alamat, dengan rakitan dan cache kosong. */
export function renderApp(path: string) {
  // jsdom belum mengimplementasikan keduanya; perilaku aslinya diuji di tests/e2e.
  vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
  useBuildStore.setState(useBuildStore.getInitialState(), true);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, user: userEvent.setup() };
}
