import { compareStrings } from "../utils/sort.js";
import { buildIncomingEdgeMap, buildNodeMap } from "./graph-utils.js";
import type { FindReversePathsOptions, ReversePath, TracepackGraph } from "./types.js";

export function findReversePaths(
  graph: Pick<TracepackGraph, "edges" | "nodes" | "roots">,
  packageName: string,
  options: FindReversePathsOptions = {}
): ReversePath[] {
  const limit = options.maxPathsPerMatch ?? Number.POSITIVE_INFINITY;
  const nodeMap = buildNodeMap(graph);
  const incoming = buildIncomingEdgeMap(graph);
  const roots = new Set(graph.roots);
  const matches = graph.nodes
    .filter((node) => node.name === packageName)
    .sort((left, right) => compareStrings(left.id, right.id));
  const results: ReversePath[] = [];

  for (const match of matches) {
    if (results.length >= limit) {
      break;
    }

    if (roots.has(match.id)) {
      results.push({
        matchId: match.id,
        nodeIds: [match.id],
        packageName,
      });
      continue;
    }

    const queue: string[][] = [[match.id]];
    const seenDepth = new Map<string, number>([[match.id, 0]]);
    const localResults: string[][] = [];
    let shortestDepth: number | null = null;

    while (queue.length > 0) {
      const path = queue.shift();
      if (!path) {
        break;
      }

      const current = path[0];
      if (!current) {
        continue;
      }

      const depth = path.length - 1;

      if (shortestDepth !== null && depth >= shortestDepth) {
        continue;
      }

      for (const edge of incoming.get(current) ?? []) {
        const previousId = edge.from;

        if (!nodeMap.has(previousId) || path.includes(previousId)) {
          continue;
        }

        const nextPath = [previousId, ...path];
        const nextDepth = nextPath.length - 1;

        if (roots.has(previousId)) {
          shortestDepth = shortestDepth ?? nextDepth;
          if (nextDepth === shortestDepth) {
            localResults.push(nextPath);
          }
          continue;
        }

        const bestDepth = seenDepth.get(previousId);
        if (bestDepth !== undefined && bestDepth < nextDepth) {
          continue;
        }

        seenDepth.set(previousId, nextDepth);
        queue.push(nextPath);
      }
    }

    const uniquePaths = [...new Set(localResults.map((value) => value.join(">")))]
      .sort(compareStrings)
      .map((value) => value.split(">"));

    for (const nodeIds of uniquePaths) {
      if (results.length >= limit) {
        break;
      }

      results.push({
        matchId: match.id,
        nodeIds,
        packageName,
      });
    }
  }

  return results;
}
