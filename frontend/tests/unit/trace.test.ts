import { describe, expect, test } from "vitest";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { buildReplay } from "../../src/lib/trace";
import fixture from "../../src/mocks/mock-data.json";
import { CATEGORIES } from "../../src/types/component";
import type { Domains, TraceEvent } from "../../src/types/cp";

const api = createFixtureApiAdapter();
async function recorded(runId: string, source = api) {
  const run = await source.getRun(runId);
  const { items } = await source.getEvents(runId, { limit: 200 });
  return { run, events: items };
}
/** Replay yang harus sah; masalah apa pun menggagalkan tes. */
function play(...args: Parameters<typeof buildReplay>) {
  const replay = buildReplay(...args);
  if (replay.problem !== null) throw new Error(replay.problem);
  return replay;
}
const size = (domains: Domains | null) =>
  domains && CATEGORIES.reduce((sum, key) => sum + domains[key].length, 0);

test("replay AM5 menurunkan kandidat 13, 12, lalu 9", async () => {
  const { run, events } = await recorded("demo-r1");
  const { frames } = play(run, events);
  expect(frames.map(({ domains }) => size(domains))).toEqual([
    13, 12, 11, 10, 9, 9, 9, 9,
  ]);
  expect(frames[0]?.bound).toEqual({});
  expect(frames[1]?.bound).toEqual({ CPU: "DEMO-P2" });
  expect(frames[2]?.domains?.MB).toEqual(["DEMO-M2"]);
});

test("replay COMPLETE berakhir pada delapan singleton dan plan run", async () => {
  const { run, events } = await recorded("demo-r2");
  const { frames } = play(run, events);
  const last = frames.at(-1);
  for (const key of CATEGORIES) expect(last?.domains?.[key]).toHaveLength(1);
  expect(last?.plan).toEqual(run.plan);
  // Plan hanya ada sejak STEP_ADDITION pertama dan bertambah satu operator per event.
  expect(frames.slice(20, 24).map(({ plan }) => plan?.nodes.length)).toEqual([
    undefined,
    1,
    2,
    3,
  ]);
});

test.each(fixture.scenarios.map((s) => [s.scenario_id, s.match_mode]))(
  "rekaman %s konsisten dengan hasil run",
  async (id, mode) => {
    const source =
      mode === "exact_input"
        ? api
        : createFixtureApiAdapter({ diagnosticScenarioId: id });
    const { run, events } = await recorded(id, source);
    const { frames } = play(run, events);
    expect(frames).toHaveLength(run.eventCount);
    expect(frames.at(-1)?.domains).toEqual(run.domains);
  },
);

test("urutan terima dan duplikat identik tidak berpengaruh", async () => {
  const { run, events } = await recorded("demo-r1");
  const shuffled = [...events].reverse().concat(events.slice(2, 4));
  expect(play(run, shuffled)).toEqual(play(run, events));
});

describe("log yang tidak dapat dipercaya menghentikan replay", () => {
  const edit = (seq: number, change: Partial<TraceEvent>) => (e: TraceEvent) =>
    e.seq === seq ? { ...e, ...change } : e;
  test.each<[string, RegExp, (events: TraceEvent[]) => TraceEvent[]]>([
    ["kosong", /0 event, sedangkan run mencatat 8/, () => []],
    ["terpotong", /7 event, sedangkan/, (e) => e.slice(0, 7)],
    ["seq melompat", /Event 4 tidak ada/, (e) => e.filter((x) => x.seq !== 4)],
    [
      "duplikat berbeda isi",
      /Event 3 tercatat dua kali/,
      (e) => [...e, ...e.slice(2, 3).map((x) => ({ ...x, reason: "lain" }))],
    ],
    [
      "INIT tanpa snapshot",
      /tidak diawali INIT/,
      (e) => e.map(edit(1, { snapshot: null })),
    ],
    [
      "RESULT hilang",
      /tidak diakhiri/,
      (e) => e.map(edit(8, { eventType: "PASS_END" })),
    ],
    [
      "SKU tidak dikenal",
      /Event 3: DEMO-X sudah tidak ada/,
      (e) => e.map(edit(3, { removedSkus: ["DEMO-X"] })),
    ],
    [
      "value_sku tidak dikenal",
      /Event 3: DEMO-X tidak ada pada domain awal/,
      (e) => e.map(edit(3, { valueSku: "DEMO-X" })),
    ],
    [
      "jumlah sesudah salah",
      /Event 3: tercatat 2 → 0/,
      (e) => e.map(edit(3, { afterCount: 0 })),
    ],
    [
      "penghapusan tanpa kategori",
      /Event 3: SKU dihapus tanpa/,
      (e) => e.map(edit(3, { variable: null })),
    ],
    [
      "pilihan berbeda dari input",
      /Event 2: pilihan CPU berbeda/,
      (e) => e.map(edit(2, { valueSku: "DEMO-P1" })),
    ],
    [
      "eliminasi yang tidak tercatat",
      /Event 6: snapshot domain tidak cocok/,
      (e) =>
        e.map(
          edit(4, { removedSkus: [], beforeCount: null, afterCount: null }),
        ),
    ],
  ])("%s", async (_name, message, damage) => {
    const { run, events } = await recorded("demo-r1");
    expect(buildReplay(run, damage(events)).problem).toMatch(message);
  });

  test("RESULT berbeda dari domain atau plan run", async () => {
    const { run, events } = await recorded("demo-r2");
    const { domains, plan } = run;
    if (!domains || !plan) throw new Error("fixture berubah");
    expect(
      buildReplay({ ...run, domains: { ...domains, CPU: [] } }, events).problem,
    ).toMatch(/Domain pada RESULT berbeda/);
    expect(
      buildReplay(
        { ...run, plan: { ...plan, edges: plan.edges.slice(1) } },
        events,
      ).problem,
    ).toMatch(/Rencana pada RESULT berbeda/);
  });

  test("snapshot plan dengan edge ke node yang tidak ada", async () => {
    const { run, events } = await recorded("demo-r2");
    const broken = events.map((event) =>
      event.seq === 37 && event.planSnapshot
        ? {
            ...event,
            planSnapshot: {
              ...event.planSnapshot,
              nodes: event.planSnapshot.nodes.slice(1),
            },
          }
        : event,
    );
    expect(buildReplay(run, broken).problem).toMatch(/Event 37: snapshot/);
  });
});
