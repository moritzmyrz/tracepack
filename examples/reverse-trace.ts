import { buildGraph, findReversePaths } from "tracepack";

const graph = await buildGraph({
  cwd: process.cwd(),
  source: "lockfile",
});

const paths = findReversePaths(graph, "esbuild");

console.log(JSON.stringify(paths, null, 2));
