import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { createApiClient } from "../../src/api/client";
import { ApiError } from "../../src/api/errors";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { createHttpApiAdapter } from "../../src/api/httpAdapter";
import type { ApiPort } from "../../src/api/port";
import fixture from "../../src/mocks/mock-data.json";
import type { RunInput } from "../../src/types/cp";

type Handler = (
  request: IncomingMessage,
  response: ServerResponse,
  body: string,
) => void;

let server: Server;
let handler: Handler;
let requests: string[];
let origin: string;
let api: ApiPort;

beforeAll(async () => {
  server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => (body += chunk.toString()));
    request.on("end", () => {
      requests.push(`${request.method} ${request.url}`);
      handler(request, response, body);
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  api = createHttpApiAdapter({
    baseUrl: `${origin}/api/v1`,
    timeoutMs: 5_000,
  });
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  requests = [];
});

const json =
  (body: unknown, status = 200): Handler =>
  (_request, response) => {
    response
      .writeHead(status, { "Content-Type": "application/json; charset=utf-8" })
      .end(JSON.stringify(body));
  };

const scenario = (id: string) => {
  const found = fixture.scenarios.find((s) => s.scenario_id === id);
  if (!found) throw new Error(`Skenario ${id} tidak ada`);
  return found;
};
const INPUT: RunInput = {
  version: "demo-1",
  budgetIdr: 10_000_000,
  selections: { CPU: "DEMO-P2", PSU: "DEMO-U1" },
  revision: 1,
};
const capture = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error("seharusnya gagal");
    },
    (error: unknown) => error,
  );

test("POST run mengirim body kontrak dan hasilnya sama dengan fixture", async () => {
  let sent: unknown;
  let contentType: string | undefined;
  handler = (request, response, body) => {
    sent = JSON.parse(body);
    contentType = request.headers["content-type"];
    json(scenario("demo-r2").response)(request, response, body);
  };
  const viaHttp = await api.runCp(INPUT);
  expect(requests).toEqual(["POST /api/v1/cp/runs"]);
  expect(contentType).toBe("application/json");
  expect(sent).toEqual(scenario("demo-r2").request);

  const viaFixture = await createFixtureApiAdapter().runCp(INPUT);
  expect({ ...viaHttp, runId: viaFixture.runId }).toEqual(viaFixture);
});

test("DATA_INCOMPLETE dengan HTTP 200 adalah hasil, bukan error", async () => {
  handler = json(scenario("demo-d1").response);
  const run = await api.runCp({ ...INPUT, selections: { CPU: "DEMO-P2" } });
  expect(run.status).toBe("DATA_INCOMPLETE");
});

test("GET memakai path dan query kontrak dengan encoding", async () => {
  handler = json(fixture.catalog_versions);
  await api.listVersions();
  handler = json({
    version: "demo-1",
    items: [],
    page: 2,
    limit: 5,
    total: 0,
  });
  await api.listComponents({
    version: "demo-1",
    category: "CPU",
    q: "a&b c",
    page: 2,
    limit: 5,
  });
  handler = json({
    run_id: "a/b?c",
    offset: 50,
    limit: 50,
    total: 0,
    items: [],
  });
  await api.getEvents("a/b?c", { offset: 50 });
  expect(requests).toEqual([
    "GET /api/v1/catalog/versions",
    "GET /api/v1/components?version=demo-1&category=CPU&q=a%26b+c&page=2&limit=5",
    "GET /api/v1/cp/runs/a%2Fb%3Fc/events?offset=50&limit=50",
  ]);
});

test.each(
  fixture.error_fixtures.map(
    (e) => [e.case_id, e.http_status, e.response] as const,
  ),
)("error %s (HTTP %i) terbaca terstruktur", async (_id, status, body) => {
  handler = json(body, status);
  const error = await capture(api.runCp(INPUT));
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({
    kind: "HTTP",
    status,
    code: body.error.code,
    requestId: body.error.request_id,
    details: body.error.details,
    message:
      status >= 500
        ? "Server sedang bermasalah. Coba lagi."
        : body.error.message,
  });
});

test("error non-2xx tanpa envelope tidak membocorkan isi body", async () => {
  handler = (_request, response) => {
    response
      .writeHead(502, { "Content-Type": "text/html" })
      .end("<h1>stack trace</h1>");
  };
  const error = await capture(api.listVersions());
  expect(error).toMatchObject({ kind: "HTTP", status: 502, code: null });
  expect((error as ApiError).message).not.toContain("stack trace");
});

const raw =
  (contentType: string, body: string): Handler =>
  (_request, response) => {
    response.writeHead(200, { "Content-Type": contentType }).end(body);
  };
const run = scenario("demo-r2").response;
test.each<[string, Handler]>([
  ["HTML (rewrite SPA)", raw("text/html", "<!doctype html>")],
  ["JSON rusak", raw("application/json", '{"run_id":')],
  ["body kosong", raw("application/json", "")],
  ["Content-Type bukan JSON", raw("text/plain", JSON.stringify(run))],
  ["field wajib hilang", json({ ...run, metrics: undefined })],
  [
    "revision milik request lain",
    json({ ...run, revision: 7, input: { ...run.input, revision: 7 } }),
  ],
  ["input milik request lain", json(scenario("demo-r8").response)],
])("2xx dengan %s: INVALID_RESPONSE", async (_name, respond) => {
  handler = respond;
  expect(await capture(api.runCp(INPUT))).toMatchObject({
    name: "ApiError",
    kind: "INVALID_RESPONSE",
  });
});

test("run, halaman event, dan halaman katalog yang tertukar ditolak", async () => {
  const mismatch = { kind: "INVALID_RESPONSE" };
  handler = json(run);
  await expect(api.getRun("run-lain")).rejects.toMatchObject(mismatch);
  const events = { run_id: "r", offset: 0, limit: 50, total: 0, items: [] };
  handler = json(events);
  await expect(api.getEvents("r", { offset: 50 })).rejects.toMatchObject(
    mismatch,
  );
  handler = json({ version: "x", items: [], page: 1, limit: 20, total: 0 });
  await expect(api.listComponents({ version: "y" })).rejects.toMatchObject(
    mismatch,
  );
});

test.each<[string, Handler]>([
  ["server tidak menjawab", () => undefined],
  [
    "body berhenti di tengah",
    (_request, response) => {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.write("{");
    },
  ],
])("timeout saat %s", async (_name, respond) => {
  handler = respond;
  const impatient = createHttpApiAdapter({
    baseUrl: `${origin}/api/v1`,
    timeoutMs: 80,
  });
  expect(await capture(impatient.runCp(INPUT))).toMatchObject({
    kind: "TIMEOUT",
    retryable: true,
  });
});

test("pembatalan memutus koneksi dan meneruskan AbortError", async () => {
  const controller = new AbortController();
  const closed = new Promise<void>((done) => {
    handler = (_request, response) => {
      response.on("close", done);
      controller.abort();
    };
  });
  const error = await capture(api.runCp(INPUT, controller.signal));
  expect(error).not.toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ name: "AbortError" });
  await closed;
});

test("koneksi putus: NETWORK_ERROR tanpa fallback ke fixture atau ulang otomatis", async () => {
  handler = (request) => request.socket.destroy();
  // Input ini ada di fixture, jadi fallback diam-diam akan terlihat sebagai keberhasilan.
  const { api: http } = createApiClient({
    VITE_API_MODE: "http",
    VITE_API_BASE_URL: `${origin}/api/v1/`,
  });
  expect(await capture(http.runCp(INPUT))).toMatchObject({
    kind: "NETWORK_ERROR",
  });
  expect(requests).toEqual(["POST /api/v1/cp/runs"]);
});

test("input tidak sah tidak pernah dikirim", async () => {
  expect(await capture(api.runCp({ ...INPUT, budgetIdr: 1.5 }))).toMatchObject({
    kind: "INVALID_REQUEST",
  });
  expect(requests).toEqual([]);
});
