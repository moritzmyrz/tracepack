import { compareStrings } from "../utils/sort.js";
import type { DuplicateGroup, TracepackGraph } from "./types.js";

export function findDuplicates(graph: Pick<TracepackGraph, "nodes">): DuplicateGroup[] {
  const byName = new Map<string, Map<string, string[]>>();

  for (const node of graph.nodes) {
    if (node.kind !== "package" || !node.version) {
      continue;
    }

    const versions = byName.get(node.name) ?? new Map<string, string[]>();
    const nodeIds = versions.get(node.version) ?? [];
    nodeIds.push(node.id);
    versions.set(node.version, nodeIds);
    byName.set(node.name, versions);
  }

  return [...byName.entries()]
    .filter(([, versions]) => versions.size > 1)
    .map(([name, versions]) => ({
      name,
      versions: [...versions.entries()]
        .sort(([left], [right]) => compareStrings(left, right))
        .map(([version, nodeIds]) => ({
          nodeIds: [...nodeIds].sort(compareStrings),
          version,
        })),
    }))
    .sort((left, right) => compareStrings(left.name, right.name));
}
