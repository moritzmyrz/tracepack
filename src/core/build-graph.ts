import path from "node:path";
import { resolveGraphFromSource } from "../resolvers/index.js";
import { detectCycles } from "./cycles.js";
import { sortGraph } from "./graph-utils.js";
import type { BuildGraphOptions, TracepackGraph } from "./types.js";
import { scopeGraphToWorkspace } from "./workspaces.js";

export async function buildGraph(options: BuildGraphOptions = {}): Promise<TracepackGraph> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const resolvedGraph = await resolveGraphFromSource(cwd, options.source ?? "auto");
  const graph = options.workspace
    ? scopeGraphToWorkspace(resolvedGraph, options.workspace)
    : resolvedGraph;
  const cycleAnalysis = detectCycles(graph);

  return sortGraph({
    ...graph,
    meta: {
      ...graph.meta,
      cycleNodeIds: cycleAnalysis.cycleNodeIds,
      cycles: cycleAnalysis.cycles,
    },
  });
}
