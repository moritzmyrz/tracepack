import { buildGraph, explainPackage, formatExplainReport } from "tracepack";

const graph = await buildGraph({
  cwd: process.cwd(),
  source: "auto",
});

const report = explainPackage(graph, "esbuild");

console.log(formatExplainReport(report));
