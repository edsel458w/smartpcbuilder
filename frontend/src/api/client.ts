import { z } from "zod";
import { createFixtureApiAdapter } from "./fixtureAdapter";
import { createHttpApiAdapter } from "./httpAdapter";
import type { ApiMode, ApiPort } from "./port";

export interface ApiClient {
  mode: ApiMode;
  api: ApiPort;
}

const envSchema = z.object({
  VITE_API_MODE: z.enum(["http", "fixture"]).default("http"),
  VITE_API_BASE_URL: z
    .string()
    .regex(
      /^(https?:\/\/|\/(?!\/))/,
      "Harus path relatif terhadap origin atau URL http(s)",
    )
    .transform((url) => url.replace(/\/+$/, ""))
    .default("/api/v1"),
  VITE_API_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
});

/** Mode dipilih sekali dari env. Tidak ada perpindahan dari HTTP ke fixture saat gagal. */
export function createApiClient(env: Record<string, unknown>): ApiClient {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(
      `Konfigurasi VITE_API_* tidak valid:\n${z.prettifyError(result.error)}`,
    );
  }
  const { VITE_API_MODE, VITE_API_BASE_URL, VITE_API_TIMEOUT_MS } = result.data;
  return {
    mode: VITE_API_MODE,
    api:
      VITE_API_MODE === "fixture"
        ? createFixtureApiAdapter()
        : createHttpApiAdapter({
            baseUrl: VITE_API_BASE_URL,
            timeoutMs: VITE_API_TIMEOUT_MS,
          }),
  };
}

export const apiClient = createApiClient(import.meta.env);
