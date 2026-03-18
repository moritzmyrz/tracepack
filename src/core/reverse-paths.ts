import { compareStrings } from "../utils/sort.js";
import { buildIncomingEdgeMap, buildNodeMap } from "./graph-utils.js";
import type { FindReversePathsOptions, ReversePath, TracepackGraph } from "./types.js";

export function findReversePaths(
  graph: Pick<TracepackGraph, "edges" | "nodes" | "roots">,
  packageName: string,
  options: FindReversePathsOptions = {}
): ReversePath[] {
  const matches = graph.nodes
    .filter((node) => node.name === packageName)
    .sort((left, right) => compareStrings(left.id, right.id))
    .map((node) => node.id);

  return findReversePathsForNodeIds(graph, matches, {
    ...options,
    packageName,
  });
}

export function findReversePathsForNodeIds(
  graph: Pick<TracepackGraph, "edges" | "nodes" | "roots">,
  matchIds: string[],
  options: FindReversePathsOptions & { packageName?: string | undefined } = {}
): ReversePath[] {
  const maxPaths = options.maxPaths ?? Number.POSITIVE_INFINITY;
  const maxPathsPerMatch = options.maxPathsPerMatch ?? Number.POSITIVE_INFINITY;
  const nodeMap = buildNodeMap(graph);
  const incoming = buildIncomingEdgeMap(graph);
  const roots = new Set(graph.roots);
  const results: ReversePath[] = [];
  const matches = [...new Set(matchIds)]
    .filter((matchId) => nodeMap.has(matchId))
    .sort(compareStrings);
  const queue = matches.map((matchId) => ({
    matchId,
    nodeIds: [matchId],
    packageName: options.packageName ?? nodeMap.get(matchId)?.name ?? matchId,
  }));
  const resultsPerMatch = new Map<string, number>();
  const seenPathKeys = new Set<string>();

  while (queue.length > 0 && results.length < maxPaths) {
    const current = queue.shift();
    if (!current) {
      break;
    }

    const currentId = current.nodeIds[0];
    if (!currentId) {
      continue;
    }

    if (roots.has(currentId)) {
      const matchCount = (resultsPerMatch.get(current.matchId) ?? 0) + 1;
      if (matchCount > maxPathsPerMatch) {
        continue;
      }

      resultsPerMatch.set(current.matchId, matchCount);
      results.push(current);
      continue;
    }

    if ((resultsPerMatch.get(current.matchId) ?? 0) >= maxPathsPerMatch) {
      continue;
    }

    for (const edge of incoming.get(currentId) ?? []) {
      const previousId = edge.from;

      if (!nodeMap.has(previousId) || current.nodeIds.includes(previousId)) {
        continue;
      }

      const nodeIds = [previousId, ...current.nodeIds];
      const pathKey = `${current.matchId}:${nodeIds.join(">")}`;
      if (seenPathKeys.has(pathKey)) {
        continue;
      }

      seenPathKeys.add(pathKey);
      queue.push({
        ...current,
        nodeIds,
      });
    }
  }

  return results.sort(
    (left, right) =>
      left.nodeIds.length - right.nodeIds.length ||
      compareStrings(left.nodeIds.join(">"), right.nodeIds.join(">")) ||
      compareStrings(left.matchId, right.matchId)
  );
}
