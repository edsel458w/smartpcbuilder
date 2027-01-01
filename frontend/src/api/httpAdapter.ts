import { createAdapter } from "./adapter";
import { ApiError, httpError, invalidResponse } from "./errors";
import type { ApiPort } from "./port";

interface HttpConfig {
  baseUrl: string;
  timeoutMs: number;
}

/** Hanya bergantung pada kontrak REST; tidak mengasumsikan framework backend apa pun. */
export function createHttpApiAdapter({
  baseUrl,
  timeoutMs,
}: HttpConfig): ApiPort {
  async function request(
    path: string,
    options: {
      query?: Record<string, string | number | undefined>;
      body?: unknown;
    },
    signal?: AbortSignal,
  ): Promise<unknown> {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined && value !== "") search.set(key, String(value));
    }
    const hasBody = options.body !== undefined;
    const timeout = AbortSignal.timeout(timeoutMs);

    let response: Response;
    let text: string;
    try {
      response = await fetch(
        `${baseUrl}${path}${search.size > 0 ? `?${search}` : ""}`,
        {
          method: hasBody ? "POST" : "GET",
          headers: {
            Accept: "application/json",
            ...(hasBody && { "Content-Type": "application/json" }),
          },
          body: hasBody ? JSON.stringify(options.body) : undefined,
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        },
      );
      text = await response.text();
    } catch (cause) {
      // Pembatalan oleh pemanggil bukan kegagalan; teruskan apa adanya.
      signal?.throwIfAborted();
      if (timeout.aborted) {
        throw new ApiError(
          "TIMEOUT",
          "Server terlalu lama merespons. Coba lagi.",
          { cause },
        );
      }
      throw new ApiError(
        "NETWORK_ERROR",
        "Tidak dapat terhubung ke server. Coba lagi.",
        { cause },
      );
    }

    let body: unknown;
    let parseFailure: unknown;
    try {
      body = JSON.parse(text);
    } catch (cause) {
      parseFailure = cause;
    }
    if (!response.ok) throw httpError(response.status, body);
    if (
      parseFailure !== undefined ||
      !response.headers.get("Content-Type")?.includes("json")
    ) {
      throw invalidResponse(
        [{ message: "Jawaban server bukan JSON" }],
        parseFailure,
      );
    }
    return body;
  }

  const runPath = (runId: string) => `/cp/runs/${encodeURIComponent(runId)}`;

  return createAdapter({
    versions: (signal) => request("/catalog/versions", {}, signal),
    components: (query, signal) => request("/components", { query }, signal),
    createRun: (body, signal) => request("/cp/runs", { body }, signal),
    run: (runId, signal) => request(runPath(runId), {}, signal),
    events: (runId, query, signal) =>
      request(`${runPath(runId)}/events`, { query }, signal),
  });
}
