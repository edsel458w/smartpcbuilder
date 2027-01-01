import { expect, test } from "vitest";
import { createFixtureApiAdapter } from "../../src/api/fixtureAdapter";
import { domainGraph } from "../../src/components/visualizer/domainModel";
import { planGraph } from "../../src/components/visualizer/planModel";
import { buildReplay, finalFrame } from "../../src/lib/trace";
import fixture from "../../src/mocks/mock-data.json";
import { CATEGORIES } from "../../src/types/component";

const api = createFixtureApiAdapter();
const ALL = { ORDERING: true, CAUSAL: true };
async function completePlan() {
  const { plan } = await api.getRun("demo-r2");
  if (!plan) throw new Error("fixture berubah");
  return plan;
}

test("graph domain memuat 8 variabel dan scope 13 constraint apa adanya", async () => {
  const run = await api.getRun("demo-r1");
  const { nodes, edges } = domainGraph(run, finalFrame(run), null, true, null);
  expect(
    nodes.filter(({ type }) => type === "variable").map(({ id }) => id),
  ).toEqual([...CATEGORIES]);
  const rules = nodes.filter((node) => node.type === "rule");
  expect(rules).toHaveLength(13);
  for (const { rule_id, scope } of fixture.constraint_registry)
    expect(
      edges.filter((e) => e.source === rule_id).map((e) => e.target),
    ).toEqual(scope);
  // Constraint n-ary tetap satu hub; tidak ada edge antarvariabel.
  expect(rules.filter(({ data }) => data.hub).map(({ id }) => id)).toEqual([
    "C11",
    "C12",
    "C13",
  ]);
  expect(
    edges.every(
      ({ source }) => source.startsWith("C1") || source.startsWith("C0"),
    ),
  ).toBe(true);
  expect(edges).toHaveLength(34);
});

test("keadaan variabel: pilihan, singleton, jamak, kosong", async () => {
  const states = async (id: string) => {
    const run = await api.getRun(id);
    return Object.fromEntries(
      domainGraph(run, finalFrame(run), null, true, null).nodes.flatMap(
        (node) =>
          node.type === "variable" ? [[node.id, node.data.state]] : [],
      ),
    );
  };
  expect(await states("demo-r1")).toMatchObject({
    CPU: "SELECTED",
    MB: "INFERRED",
    PSU: "REMAINING",
  });
  expect(await states("demo-r4")).toMatchObject({ MB: "EMPTY" });
});

test("event menyorot constraint dan variabelnya; posisi tidak berubah", async () => {
  const run = await api.getRun("demo-r1");
  const { items } = await api.getEvents("demo-r1");
  const replay = buildReplay(run, items);
  if (replay.problem !== null) throw new Error(replay.problem);
  const graphs = replay.frames.map((frame, i) =>
    domainGraph(run, frame, replay.events[i] ?? null, false, null),
  );
  expect(
    graphs[2]?.nodes.filter(({ data }) => data.active).map(({ id }) => id),
  ).toEqual(["MB", "C01"]);
  expect(
    graphs[2]?.edges.filter((e) => e.className === "edge-lit"),
  ).toHaveLength(2);
  const place = (graph: (typeof graphs)[number]) =>
    graph.nodes.map(({ id, position }) => [id, position]);
  for (const graph of graphs)
    expect(place(graph)).toEqual(place(graphs[0] ?? graph));
});

test("graph plan COMPLETE memuat 15 operator dan seluruh 75 link", async () => {
  const plan = await completePlan();
  const { nodes, edges } = planGraph(plan, ALL, false, null);
  expect(nodes.map(({ id }) => id)).toEqual(plan.nodes.map(({ id }) => id));
  expect(nodes).toHaveLength(15);
  expect(edges.map(({ id }) => id)).toEqual(plan.edges.map(({ id }) => id));
  expect(edges).toHaveLength(75);
  const at = nodes.map(({ position: { x, y } }) => `${x},${y}`);
  expect(new Set(at).size).toBe(15);
});

test("PrepareBoard dan PrepareCase sejajar tanpa edge di antaranya", async () => {
  const { nodes, edges } = planGraph(await completePlan(), ALL, false, null);
  const pair = ["prepare-board", "prepare-case"];
  expect(
    edges.filter((e) => pair.includes(e.source) && pair.includes(e.target)),
  ).toEqual([]);
  const [board, box] = pair.map((id) => nodes.find((n) => n.id === id));
  expect(board?.position.x).toBe(box?.position.x);
});

test("filter jenis link dan ancaman hanya mengubah tampilan", async () => {
  const plan = await completePlan();
  const causal = plan.edges.find(({ kind }) => kind === "CAUSAL");
  if (!causal) throw new Error("fixture berubah");
  const only = planGraph(plan, { ...ALL, CAUSAL: false }, false, null).edges;
  expect(only).toHaveLength(22);
  expect(only.every(({ data }) => data?.kind === "ORDERING")).toBe(true);
  // Ancaman buatan khusus tes: tidak ada fixture yang memuatnya.
  const threat = {
    id: "t1",
    nodeId: "integrate",
    causalEdgeId: causal.id,
    predicate: "p",
    status: "OPEN" as const,
    reason: "uji",
  };
  const graph = planGraph({ ...plan, threats: [threat] }, ALL, false, null);
  expect(
    graph.edges.filter((e) => e.className?.includes("edge-threat")),
  ).toHaveLength(1);
  expect(
    graph.nodes.filter(({ data }) => data.threatened).map(({ id }) => id),
  ).toEqual(["integrate"]);
});
