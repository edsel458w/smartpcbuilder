import { expect, test } from "vitest";
import { createApiClient } from "../../src/api/client";

test("env kosong berarti http; fixture harus diminta eksplisit", () => {
  expect(createApiClient({}).mode).toBe("http");
  expect(createApiClient({ VITE_API_MODE: "fixture" }).mode).toBe("fixture");
});

test.each([
  { VITE_API_MODE: "demo" },
  { VITE_API_MODE: "" },
  { VITE_API_BASE_URL: "//situs-lain.example" },
  { VITE_API_BASE_URL: "javascript:alert(1)" },
  { VITE_API_TIMEOUT_MS: "0" },
  { VITE_API_TIMEOUT_MS: "sebentar" },
])("env %o ditolak dengan pesan konfigurasi", (env) => {
  expect(() => createApiClient(env)).toThrow("Konfigurasi VITE_API_*");
});
