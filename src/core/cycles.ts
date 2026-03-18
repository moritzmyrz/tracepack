import { uniqueSorted } from "../utils/sort.js";
import { buildOutgoingEdgeMap } from "./graph-utils.js";
import type { TracepackGraph } from "./types.js";

export interface CycleAnalysis {
  cycleNodeIds: string[];
  cycles: string[][];
}

export function detectCycles(graph: Pick<TracepackGraph, "edges" | "nodes">): CycleAnalysis {
  const outgoing = buildOutgoingEdgeMap(graph);
  const ids = graph.nodes.map((node) => node.id);
  const indexes = new Map<string, number>();
  const lowLinks = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  let index = 0;

  function strongConnect(nodeId: string): void {
    indexes.set(nodeId, index);
    lowLinks.set(nodeId, index);
    index += 1;
    stack.push(nodeId);
    onStack.add(nodeId);

    for (const edge of outgoing.get(nodeId) ?? []) {
      const nextId = edge.to;
      if (!indexes.has(nextId)) {
        strongConnect(nextId);
        lowLinks.set(
          nodeId,
          Math.min(
            lowLinks.get(nodeId) ?? Number.MAX_SAFE_INTEGER,
            lowLinks.get(nextId) ?? Number.MAX_SAFE_INTEGER
          )
        );
      } else if (onStack.has(nextId)) {
        lowLinks.set(
          nodeId,
          Math.min(
            lowLinks.get(nodeId) ?? Number.MAX_SAFE_INTEGER,
            indexes.get(nextId) ?? Number.MAX_SAFE_INTEGER
          )
        );
      }
    }

    if (lowLinks.get(nodeId) !== indexes.get(nodeId)) {
      return;
    }

    const component: string[] = [];

    while (stack.length > 0) {
      const current = stack.pop();
      if (!current) {
        break;
      }

      onStack.delete(current);
      component.push(current);

      if (current === nodeId) {
        break;
      }
    }

    const hasSelfLoop = (outgoing.get(nodeId) ?? []).some((edge) => edge.to === nodeId);
    if (component.length > 1 || hasSelfLoop) {
      cycles.push(uniqueSorted(component));
    }
  }

  for (const nodeId of ids) {
    if (!indexes.has(nodeId)) {
      strongConnect(nodeId);
    }
  }

  const cycleNodeIds = uniqueSorted(cycles.flat());

  return {
    cycleNodeIds,
    cycles: cycles.sort((left, right) => left.join(">").localeCompare(right.join(">"))),
  };
}
