import { Position, type Node } from "@xyflow/react";

export type Point = [x: number, y: number];

/**
 * Posisi, ukuran, dan titik sambung ditentukan di muka, sehingga React Flow tidak mengukur DOM dan
 * tata letak tidak bergeser antar-event.
 */
export function fixedNode(
  id: string,
  [x, y]: Point,
  [width, height]: Point,
  ports: { source: number; target: number } = { source: 0.5, target: 0.5 },
): Omit<Node, "data" | "type"> {
  const port = (type: "source" | "target") => ({
    type,
    position: type === "source" ? Position.Right : Position.Left,
    x: ports[type] * width,
    y: height / 2,
    width: 0,
    height: 0,
  });
  return {
    id,
    position: { x: x - width / 2, y: y - height / 2 },
    width,
    height,
    measured: { width, height },
    handles: [port("source"), port("target")],
  };
}
