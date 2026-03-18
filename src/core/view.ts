import { TracepackError } from "../utils/errors.js";
import { uniqueSorted } from "../utils/sort.js";
import { detectCycles } from "./cycles.js";
import { buildNodeMap, buildOutgoingEdgeMap, sortGraph } from "./graph-utils.js";
import { findReversePaths } from "./reverse-paths.js";
import type {
  DependencyType,
  RenderOptions,
  TracepackEdge,
  TracepackGraph,
  TracepackGraphView,
  TracepackNode,
} from "./types.js";

interface GraphSubset {
  edges: TracepackEdge[];
  nodes: TracepackNode[];
  roots: string[];
}

export function createGraphView(
  graph: TracepackGraph,
  options: RenderOptions = {}
): TracepackGraphView {
  if (options.focus && options.reverse) {
    throw new TracepackError(
      "TRACEPACK_USAGE",
      "Choose either --focus or --reverse for a single view, not both."
    );
  }

  const omittedTypes = uniqueSorted(options.omit ?? []) as DependencyType[];
  const omittedGraph = applyOmit(graph, omittedTypes);
  let subset: GraphSubset = omittedGraph;
  let displayedReversePathCount: number | undefined;
  let truncatedReversePaths: TracepackGraphView["meta"]["truncatedReversePaths"];
  let selectionSummary: TracepackGraphView["meta"]["selectionSummary"];

  if (options.focus) {
    selectionSummary = summarizeMatches(graph, omittedGraph, options.focus);
    if ((selectionSummary?.matchCount ?? 0) === 0) {
      throw createMissingPackageError(graph, omittedGraph, options.focus, omittedTypes);
    }
    const focused = createFocusedSubset(omittedGraph, options.focus);
    subset = focused;
  }

  if (options.reverse) {
    const reversePathLimit = options.reversePathLimit ?? Number.POSITIVE_INFINITY;
    selectionSummary = summarizeMatches(graph, omittedGraph, options.reverse);
    if ((selectionSummary?.matchCount ?? 0) === 0) {
      throw createMissingPackageError(graph, omittedGraph, options.reverse, omittedTypes);
    }
    const allPaths = Number.isFinite(reversePathLimit)
      ? findReversePaths(omittedGraph, options.reverse, {
          maxPaths: reversePathLimit + 1,
          maxPathsPerMatch: reversePathLimit + 1,
        })
      : findReversePaths(omittedGraph, options.reverse);

    const shownPaths = allPaths.slice(0, reversePathLimit);
    displayedReversePathCount = shownPaths.length;
    if (shownPaths.length < allPaths.length) {
      truncatedReversePaths = {
        hasMore: true,
        shown: shownPaths.length,
      };
    }

    subset = createReverseSubset(omittedGraph, shownPaths);
  }

  if (options.maxDepth !== undefined) {
    subset = applyMaxDepth(subset, options.maxDepth);
  }

  const cycleAnalysis = detectCycles(subset);
  const sortedGraph = sortGraph({
    edges: subset.edges,
    meta: {
      ...graph.meta,
      cycleNodeIds: cycleAnalysis.cycleNodeIds,
      cycles: cycleAnalysis.cycles,
    },
    nodes: subset.nodes,
    roots: subset.roots,
  });

  return {
    edges: sortedGraph.edges,
    meta: {
      ...sortedGraph.meta,
      displayedReversePathCount,
      focus: options.focus,
      omittedTypes,
      reverse: options.reverse,
      selectionSummary,
      truncatedReversePaths,
    },
    nodes: sortedGraph.nodes,
    roots: sortedGraph.roots,
  };
}

function applyOmit(graph: TracepackGraph, omittedTypes: string[]): GraphSubset {
  const filteredEdges = graph.edges.filter((edge) => !omittedTypes.includes(edge.type));
  const reachableIds = collectReachableNodeIds(graph.nodes, filteredEdges, graph.roots);

  return {
    edges: filteredEdges.filter((edge) => reachableIds.has(edge.from) && reachableIds.has(edge.to)),
    nodes: graph.nodes.filter((node) => reachableIds.has(node.id)),
    roots: graph.roots.filter((rootId) => reachableIds.has(rootId)),
  };
}

function createFocusedSubset(graph: GraphSubset, packageName: string): GraphSubset {
  const matches = graph.nodes.filter((node) => node.name === packageName).map((node) => node.id);

  if (matches.length === 0) {
    throw new TracepackError(
      "TRACEPACK_NOT_FOUND",
      `No package named "${packageName}" was found in the dependency graph.`
    );
  }

  const reachableIds = collectReachableNodeIds(graph.nodes, graph.edges, matches);

  return {
    edges: graph.edges.filter((edge) => reachableIds.has(edge.from) && reachableIds.has(edge.to)),
    nodes: graph.nodes.filter((node) => reachableIds.has(node.id)),
    roots: matches,
  };
}

function createReverseSubset(
  graph: GraphSubset,
  reversePaths: ReturnType<typeof findReversePaths>
): GraphSubset {
  const nodeIds = new Set<string>();
  const edgeIds = new Set<string>();
  const roots = new Set<string>();

  for (const path of reversePaths) {
    const rootId = path.nodeIds[0];
    if (rootId) {
      roots.add(rootId);
    }

    for (let index = 0; index < path.nodeIds.length; index += 1) {
      const currentId = path.nodeIds[index];
      if (currentId) {
        nodeIds.add(currentId);
      }

      const nextId = path.nodeIds[index + 1];
      if (currentId && nextId) {
        edgeIds.add(`${currentId}>${nextId}`);
      }
    }
  }

  return {
    edges: graph.edges.filter((edge) => edgeIds.has(`${edge.from}>${edge.to}`)),
    nodes: graph.nodes.filter((node) => nodeIds.has(node.id)),
    roots: [...roots],
  };
}

function applyMaxDepth(graph: GraphSubset, maxDepth: number): GraphSubset {
  if (maxDepth < 0) {
    throw new TracepackError("TRACEPACK_USAGE", "--max-depth must be zero or a positive integer.");
  }

  const outgoing = buildOutgoingEdgeMap(graph);
  const queue = graph.roots.map((rootId) => ({ depth: 0, nodeId: rootId }));
  const depths = new Map<string, number>();

  for (const rootId of graph.roots) {
    depths.set(rootId, 0);
  }

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) {
      break;
    }

    if (current.depth >= maxDepth) {
      continue;
    }

    for (const edge of outgoing.get(current.nodeId) ?? []) {
      const nextDepth = current.depth + 1;
      const knownDepth = depths.get(edge.to);
      if (knownDepth !== undefined && knownDepth <= nextDepth) {
        continue;
      }

      depths.set(edge.to, nextDepth);
      queue.push({
        depth: nextDepth,
        nodeId: edge.to,
      });
    }
  }

  const keptNodeIds = new Set(
    [...depths.entries()].filter(([, depth]) => depth <= maxDepth).map(([nodeId]) => nodeId)
  );

  return {
    edges: graph.edges.filter((edge) => keptNodeIds.has(edge.from) && keptNodeIds.has(edge.to)),
    nodes: graph.nodes.filter((node) => keptNodeIds.has(node.id)),
    roots: graph.roots.filter((rootId) => keptNodeIds.has(rootId)),
  };
}

function collectReachableNodeIds(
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

function summarizeMatches(
  graph: TracepackGraph,
  filteredGraph: GraphSubset,
  packageName: string
): TracepackGraphView["meta"]["selectionSummary"] {
  const originalMatches = findNodeIdsByName(graph.nodes, packageName);
  const filteredMatches = findNodeIdsByName(filteredGraph.nodes, packageName);
  const filteredNodeMap = buildNodeMap({
    nodes: filteredGraph.nodes,
  });

  return {
    matchCount: filteredMatches.length,
    matchedNodeIds: filteredMatches,
    matchedVersions: uniqueSorted(
      filteredMatches
        .map((nodeId) => filteredNodeMap.get(nodeId)?.version)
        .filter((version): version is string => Boolean(version))
    ),
    omittedMatchCount: Math.max(0, originalMatches.length - filteredMatches.length),
  };
}

function createMissingPackageError(
  graph: TracepackGraph,
  filteredGraph: GraphSubset,
  packageName: string,
  omittedTypes: DependencyType[]
): TracepackError {
  const originalMatches = findNodeIdsByName(graph.nodes, packageName);
  const filteredMatches = findNodeIdsByName(filteredGraph.nodes, packageName);

  if (filteredMatches.length === 0 && originalMatches.length > 0 && omittedTypes.length > 0) {
    return new TracepackError(
      "TRACEPACK_FILTERED_OUT",
      `Package "${packageName}" exists in the dependency graph, but every matching node was omitted by --omit ${omittedTypes.join(", ")}.`
    );
  }

  return new TracepackError(
    "TRACEPACK_NOT_FOUND",
    `No package named "${packageName}" was found in the dependency graph.`
  );
}

function findNodeIdsByName(nodes: TracepackNode[], packageName: string): string[] {
  return nodes
    .filter((node) => node.name === packageName)
    .map((node) => node.id)
    .sort((left, right) => left.localeCompare(right));
}
