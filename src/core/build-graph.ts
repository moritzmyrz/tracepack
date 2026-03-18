import path from "node:path";
import { resolveGraphFromSource } from "../resolvers/index.js";
import { detectCycles } from "./cycles.js";
import { sortGraph } from "./graph-utils.js";
import type { BuildGraphOptions, TracepackGraph } from "./types.js";

export async function buildGraph(options: BuildGraphOptions = {}): Promise<TracepackGraph> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const graph = await resolveGraphFromSource(cwd, options.source ?? "auto");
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
