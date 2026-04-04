import { compareStrings, uniqueSorted } from "../utils/sort.js";
import { buildNodeMap } from "./graph-utils.js";
import type {
  DependencyType,
  ExplainPath,
  ExplainRootSummary,
  ReversePath,
  TracepackEdge,
  TracepackGraph,
  TracepackNode,
} from "./types.js";

export function buildEdgeMap(graph: Pick<TracepackGraph, "edges">): Map<string, TracepackEdge> {
  return new Map(graph.edges.map((edge) => [`${edge.from}>${edge.to}`, edge]));
}

export function createExplainPaths(
  graph: Pick<TracepackGraph, "edges" | "nodes">,
  reversePaths: ReversePath[]
): ExplainPath[] {
  const nodeMap = buildNodeMap(graph);
  const edgeMap = buildEdgeMap(graph);

  return reversePaths.map((path) => ({
    matchId: path.matchId,
    rootId: path.nodeIds[0] ?? path.matchId,
    steps: path.nodeIds
      .map((nodeId, index) => {
        const node = nodeMap.get(nodeId);
        if (!node) {
          return null;
        }

        const previousId = path.nodeIds[index - 1];
        const edge = previousId ? edgeMap.get(`${previousId}>${nodeId}`) : undefined;

        return {
          edgeSpecifier: edge?.specifier ?? null,
          edgeType: edge?.type ?? null,
          id: node.id,
          kind: node.kind,
          location: node.location,
          name: node.name,
          version: node.version,
        };
      })
      .filter((step): step is ExplainPath["steps"][number] => step !== null),
  }));
}

export function summarizeRootsFromExplainPaths(paths: ExplainPath[]): ExplainRootSummary[] {
  const byRootId = new Map<string, ExplainRootSummary>();

  for (const path of paths) {
    const rootStep = path.steps[0];
    if (!rootStep) {
      continue;
    }

    const existing = byRootId.get(rootStep.id);
    if (existing) {
      existing.pathCount += 1;
      continue;
    }

    byRootId.set(rootStep.id, {
      id: rootStep.id,
      kind: rootStep.kind,
      location: rootStep.location,
      name: rootStep.name,
      pathCount: 1,
      version: rootStep.version,
    });
  }

  return [...byRootId.values()].sort(compareRootSummaries);
}

export function summarizeRootsFromNodePaths(
  graph: Pick<TracepackGraph, "nodes">,
  nodePaths: string[][]
): ExplainRootSummary[] {
  const nodeMap = buildNodeMap(graph);
  const explainPaths: ExplainPath[] = nodePaths.map((nodeIds) => ({
    matchId: nodeIds.at(-1) ?? "",
    rootId: nodeIds[0] ?? "",
    steps: nodeIds
      .map((nodeId) => {
        const node = nodeMap.get(nodeId);
        if (!node) {
          return null;
        }

        const step: ExplainPath["steps"][number] = {
          edgeSpecifier: null,
          edgeType: null,
          id: node.id,
          kind: node.kind,
          location: node.location,
          name: node.name,
          version: node.version,
        };

        return step;
      })
      .filter((step): step is ExplainPath["steps"][number] => step !== null),
  }));

  return summarizeRootsFromExplainPaths(explainPaths);
}

export function collectExplainEdgeTypes(paths: ExplainPath[]): DependencyType[] {
  return uniqueSorted(
    paths.flatMap((path) =>
      path.steps
        .map((step) => step.edgeType)
        .filter((edgeType): edgeType is DependencyType => edgeType !== null)
    )
  ) as DependencyType[];
}

export function compareRootSummaries(left: ExplainRootSummary, right: ExplainRootSummary): number {
  return (
    compareStrings(left.name, right.name) ||
    compareStrings(left.location, right.location) ||
    compareStrings(left.id, right.id)
  );
}

export function formatInvestigationNode(
  node: Pick<TracepackNode, "kind" | "location" | "name" | "specifier" | "version">
): string {
  const versionOrSpecifier = node.version ?? node.specifier;
  const baseLabel = versionOrSpecifier ? `${node.name}@${versionOrSpecifier}` : node.name;

  if (node.kind === "root") {
    return `${baseLabel} [root]`;
  }

  if (node.kind === "workspace") {
    return `${baseLabel} [workspace:${node.location || "."}]`;
  }

  if (node.kind === "declared") {
    return `${baseLabel} [declared]`;
  }

  return baseLabel;
}
