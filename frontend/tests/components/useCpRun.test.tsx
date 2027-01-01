import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { apiClient } from "../../src/api/client";
import { ApiError } from "../../src/api/errors";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { createQueryClient } from "../../src/api/queries";
import { useActiveRun, useCpRun } from "../../src/hooks/useCpRun";
import { useBuildStore } from "../../src/stores/buildStore";

vi.mock("../../src/api/client", async () => {
  const { createFixtureApiAdapter: create } =
    await import("../../src/api/fixtureAdapter");
  return { apiClient: { mode: "fixture", api: create() } };
});

const INPUT = { catalogVersion: "demo-1", budgetIdr: 10_000_000 };
const P2 = { CPU: "DEMO-P2" };
const P2U1 = { ...P2, PSU: "DEMO-U1" };

beforeEach(() => useBuildStore.setState(useBuildStore.getInitialState(), true));
afterEach(() => vi.restoreAllMocks());

function setup() {
  const queryClient = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => ({ ...useCpRun(), active: useActiveRun() }),
    { wrapper },
  );
  return { result, queryClient };
}

test("respons A yang tiba setelah B tidak menimpa B", async () => {
  // Server yang mengabaikan abort: signal sengaja tidak diteruskan.
  const server = createFixtureApiAdapter();
  const release: (() => void)[] = [];
  vi.spyOn(apiClient.api, "runCp").mockImplementation(async (input) => {
    await new Promise<void>((done) => release.push(done));
    return server.runCp(input);
  });
  const { result, queryClient } = setup();
  act(() => result.current.commit({ ...INPUT, selections: P2 }));
  act(() => result.current.commit({ selections: P2U1 }));
  await waitFor(() => expect(release).toHaveLength(2));
  expect(result.current.active.status).toBe("PENDING");

  release[1]?.();
  await waitFor(() => expect(result.current.active.status).toBe("COMPLETE"));
  const latest = result.current.active.run;

  release[0]?.();
  // Tunggu sampai A benar-benar selesai diproses, bukan sekadar belum tiba.
  await waitFor(() =>
    expect(queryClient.getQueryCache().getAll()).toHaveLength(2),
  );
  expect(result.current.active.run).toBe(latest);
  expect(latest?.input).toMatchObject({ selections: P2U1, revision: 2 });
});

test("hasil lama langsung hilang saat input berubah", async () => {
  const { result } = setup();
  act(() => result.current.commit({ ...INPUT, selections: P2U1 }));
  await waitFor(() => expect(result.current.active.status).toBe("COMPLETE"));
  act(() => result.current.commit({ budgetIdr: 9_000_000 }));
  expect(result.current.active).toEqual({
    status: "PENDING",
    run: null,
    error: null,
  });
  await waitFor(() => expect(result.current.active.status).toBe("CONFLICT"));
  expect(useBuildStore.getState().selections).toEqual(P2U1);
});

test("DATA_INCOMPLETE adalah hasil run, bukan ERROR", async () => {
  const diagnostic = createFixtureApiAdapter({
    diagnosticScenarioId: "demo-d1",
  });
  vi.spyOn(apiClient.api, "runCp").mockImplementation(diagnostic.runCp);
  const { result } = setup();
  act(() => result.current.commit({ ...INPUT, selections: P2 }));
  await waitFor(() =>
    expect(result.current.active.status).toBe("DATA_INCOMPLETE"),
  );
  expect(result.current.active.run?.status).toBe("DATA_INCOMPLETE");
  expect(result.current.active.error).toBeNull();
});

test("input tanpa rekaman menjadi ERROR yang jelas dan draft tetap ada", async () => {
  const { result } = setup();
  act(() => result.current.commit({ ...INPUT, budgetIdr: 12_345_678 }));
  await waitFor(() => expect(result.current.active.status).toBe("ERROR"));
  expect(result.current.active).toMatchObject({
    run: null,
    error: { kind: "FIXTURE_NOT_FOUND" },
  });
  expect(useBuildStore.getState().budgetIdr).toBe(12_345_678);
});

test("POST gagal tidak diulang otomatis; retry eksplisit memulihkan", async () => {
  const runCp = vi
    .spyOn(apiClient.api, "runCp")
    .mockRejectedValueOnce(new ApiError("NETWORK_ERROR", "putus"));
  const { result } = setup();
  act(() => result.current.commit({ ...INPUT, selections: P2 }));
  await waitFor(() => expect(result.current.active.status).toBe("ERROR"));
  expect(runCp).toHaveBeenCalledTimes(1);
  act(() => result.current.retry());
  await waitFor(() => expect(result.current.active.status).toBe("PARTIAL"));
  expect(result.current.active.run?.revision).toBe(1);
});
