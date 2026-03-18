import type { RenderOptions, TracepackGraph } from "../core/types.js";
import { createGraphView } from "../core/view.js";

export function toJson(graph: TracepackGraph, options: RenderOptions = {}): string {
  const view = createGraphView(graph, options);

  const payload = {
    meta: {
      cwd: view.meta.cwd,
      cycleNodeIds: [...view.meta.cycleNodeIds],
      cycles: view.meta.cycles.map((cycle) => [...cycle]),
      focus: view.meta.focus,
      omittedTypes: [...view.meta.omittedTypes],
      reverse: view.meta.reverse,
      source: view.meta.source,
      truncatedReversePaths: view.meta.truncatedReversePaths,
      warnings: [...view.meta.warnings],
    },
    roots: [...view.roots],
    nodes: view.nodes.map((node) => ({
      id: node.id,
      kind: node.kind,
      location: node.location,
      name: node.name,
      private: node.private,
      source: node.source,
      specifier: node.specifier,
      version: node.version,
    })),
    edges: view.edges.map((edge) => ({
      from: edge.from,
      specifier: edge.specifier,
      to: edge.to,
      type: edge.type,
    })),
  };

  return JSON.stringify(payload, null, 2);
}
