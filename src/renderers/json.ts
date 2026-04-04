import { TRACEPACK_REPORT_SCHEMA_VERSION } from "../core/report-schema.js";
import type { RenderOptions, TracepackGraph, TracepackGraphView } from "../core/types.js";
import { createGraphView } from "../core/view.js";

export const TRACEPACK_JSON_SCHEMA_VERSION = TRACEPACK_REPORT_SCHEMA_VERSION;

export function toJson(graph: TracepackGraph, options: RenderOptions = {}): string {
  const view = createGraphView(graph, options);
  return JSON.stringify(createGraphJsonReport(view), null, 2);
}

export function createGraphJsonReport(view: TracepackGraphView) {
  return {
    kind: "graph" as const,
    schemaVersion: TRACEPACK_JSON_SCHEMA_VERSION,
    meta: {
      cwd: view.meta.cwd,
      cycleNodeIds: [...view.meta.cycleNodeIds],
      cycles: view.meta.cycles.map((cycle) => [...cycle]),
      displayedReversePathCount: view.meta.displayedReversePathCount,
      focus: view.meta.focus,
      omittedTypes: [...view.meta.omittedTypes],
      reverse: view.meta.reverse,
      scope:
        view.meta.scope.kind === "workspace"
          ? {
              kind: "workspace" as const,
              workspace: {
                id: view.meta.scope.workspace.id,
                location: view.meta.scope.workspace.location,
                name: view.meta.scope.workspace.name,
                requested: view.meta.scope.workspace.requested,
              },
            }
          : {
              kind: "repo" as const,
            },
      selectionSummary: view.meta.selectionSummary
        ? {
            matchCount: view.meta.selectionSummary.matchCount,
            matchedNodeIds: [...view.meta.selectionSummary.matchedNodeIds],
            matchedVersions: [...view.meta.selectionSummary.matchedVersions],
            omittedMatchCount: view.meta.selectionSummary.omittedMatchCount,
          }
        : undefined,
      source: view.meta.source,
      truncatedReversePaths: view.meta.truncatedReversePaths
        ? {
            hasMore: view.meta.truncatedReversePaths.hasMore,
            shown: view.meta.truncatedReversePaths.shown,
            total: view.meta.truncatedReversePaths.total,
          }
        : undefined,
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
}
