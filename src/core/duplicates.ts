import { compareStrings } from "../utils/sort.js";
import { buildIncomingEdgeMap } from "./graph-utils.js";
import { findReversePathsForNodeIds } from "./reverse-paths.js";
import type { DuplicateGroup, FindDuplicatesOptions, TracepackGraph } from "./types.js";

export function findDuplicates(
  graph: Pick<TracepackGraph, "nodes"> & Partial<Pick<TracepackGraph, "edges" | "roots">>,
  options: FindDuplicatesOptions = {}
): DuplicateGroup[] {
  const byName = new Map<string, Map<string, TracepackGraph["nodes"]>>();
  const incoming = graph.edges ? buildIncomingEdgeMap({ edges: graph.edges }) : undefined;
  const pathLimitPerOccurrence = options.pathLimitPerOccurrence ?? 3;

  for (const node of graph.nodes) {
    if (node.kind !== "package" || !node.version) {
      continue;
    }

    const versions = byName.get(node.name) ?? new Map<string, TracepackGraph["nodes"]>();
    const versionNodes = versions.get(node.version) ?? [];
    versionNodes.push(node);
    versions.set(node.version, versionNodes);
    byName.set(node.name, versions);
  }

  return [...byName.entries()]
    .filter(([, versions]) => versions.size > 1)
    .map(([name, versions]) => {
      const formattedVersions = [...versions.entries()]
        .sort(([left], [right]) => compareStrings(left, right))
        .map(([version, nodes]) => ({
          nodeIds: nodes.map((node) => node.id).sort(compareStrings),
          occurrences: nodes
            .map((node) => ({
              location: node.location,
              nodeId: node.id,
              parentNodeIds: [
                ...new Set((incoming?.get(node.id) ?? []).map((edge) => edge.from)),
              ].sort(compareStrings),
              paths:
                graph.edges && graph.roots
                  ? findReversePathsForNodeIds(
                      graph as Pick<TracepackGraph, "edges" | "nodes" | "roots">,
                      [node.id],
                      {
                        maxPaths: pathLimitPerOccurrence,
                        maxPathsPerMatch: pathLimitPerOccurrence,
                      }
                    ).map((path) => [...path.nodeIds])
                  : [],
            }))
            .sort((left, right) => compareStrings(left.nodeId, right.nodeId)),
          version,
        }));

      return {
        name,
        occurrenceCount: formattedVersions.reduce(
          (count, version) => count + version.nodeIds.length,
          0
        ),
        versionCount: formattedVersions.length,
        versions: formattedVersions,
      };
    })
    .sort((left, right) => compareStrings(left.name, right.name));
}
