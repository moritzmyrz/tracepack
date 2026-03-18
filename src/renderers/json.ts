import type {
  DuplicateGroup,
  RenderOptions,
  TracepackGraph,
  TracepackGraphView,
} from "../core/types.js";
import { createGraphView } from "../core/view.js";

export const TRACEPACK_JSON_SCHEMA_VERSION = 1;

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

export function createDuplicateJsonReport(
  graph: TracepackGraph,
  duplicates: DuplicateGroup[],
  pathLimitPerOccurrence: number
) {
  return {
    kind: "duplicates" as const,
    schemaVersion: TRACEPACK_JSON_SCHEMA_VERSION,
    meta: {
      cwd: graph.meta.cwd,
      pathLimitPerOccurrence,
      source: graph.meta.source,
      warnings: [...graph.meta.warnings],
    },
    duplicates: duplicates.map((duplicate) => ({
      name: duplicate.name,
      occurrenceCount: duplicate.occurrenceCount,
      versionCount: duplicate.versionCount,
      versions: duplicate.versions.map((version) => ({
        nodeIds: [...version.nodeIds],
        occurrences: version.occurrences.map((occurrence) => ({
          location: occurrence.location,
          nodeId: occurrence.nodeId,
          parentNodeIds: [...occurrence.parentNodeIds],
          paths: occurrence.paths.map((path) => [...path]),
        })),
        version: version.version,
      })),
    })),
  };
}
