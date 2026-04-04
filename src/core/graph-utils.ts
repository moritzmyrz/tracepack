import { compareStrings, uniqueSorted } from "../utils/sort.js";
import type { TracepackEdge, TracepackGraph, TracepackNode } from "./types.js";

export interface GraphLike {
  edges: TracepackEdge[];
  nodes: TracepackNode[];
  roots: string[];
}

export function buildNodeMap(graph: Pick<GraphLike, "nodes">): Map<string, TracepackNode> {
  return new Map(graph.nodes.map((node) => [node.id, node]));
}

export function collectReachableNodeIds(
  nodes: TracepackNode[],
  edges: TracepackEdge[],
  startIds: string[]
): Set<string> {
  const outgoing = buildOutgoingEdgeMap({
    edges,
  });
  const nodeMap = buildNodeMap({
    nodes,
  });
  const reachable = new Set<string>();
  const queue = [...startIds];

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId || reachable.has(currentId) || !nodeMap.has(currentId)) {
      continue;
    }

    reachable.add(currentId);

    for (const edge of outgoing.get(currentId) ?? []) {
      if (!reachable.has(edge.to)) {
        queue.push(edge.to);
      }
    }
  }

  return reachable;
}

export function buildOutgoingEdgeMap(
  graph: Pick<GraphLike, "edges">
): Map<string, TracepackEdge[]> {
  const outgoing = new Map<string, TracepackEdge[]>();

  for (const edge of graph.edges) {
    const current = outgoing.get(edge.from);
    if (current) {
      current.push(edge);
      continue;
    }
    outgoing.set(edge.from, [edge]);
  }

  for (const [nodeId, edges] of outgoing) {
    edges.sort(compareEdges);
    outgoing.set(nodeId, edges);
  }

  return outgoing;
}

export function buildIncomingEdgeMap(
  graph: Pick<GraphLike, "edges">
): Map<string, TracepackEdge[]> {
  const incoming = new Map<string, TracepackEdge[]>();

  for (const edge of graph.edges) {
    const current = incoming.get(edge.to);
    if (current) {
      current.push(edge);
      continue;
    }
    incoming.set(edge.to, [edge]);
  }

  for (const [nodeId, edges] of incoming) {
    edges.sort(compareEdges);
    incoming.set(nodeId, edges);
  }

  return incoming;
}

export function compareEdges(left: TracepackEdge, right: TracepackEdge): number {
  return (
    compareStrings(left.from, right.from) ||
    compareStrings(left.to, right.to) ||
    compareStrings(left.type, right.type) ||
    compareStrings(left.specifier ?? "", right.specifier ?? "")
  );
}

export function compareNodes(left: TracepackNode, right: TracepackNode): number {
  return compareStrings(left.id, right.id);
}

export function sortGraph(graph: TracepackGraph): TracepackGraph {
  return {
    ...graph,
    edges: [...graph.edges].sort(compareEdges),
    meta: {
      ...graph.meta,
      cycleNodeIds: uniqueSorted(graph.meta.cycleNodeIds),
      cycles: [...graph.meta.cycles]
        .map((cycle) => uniqueSorted(cycle))
        .sort((left, right) => compareStrings(left.join(">"), right.join(">"))),
      warnings: [...graph.meta.warnings],
    },
    nodes: [...graph.nodes].sort(compareNodes),
    roots: uniqueSorted(graph.roots),
  };
}
