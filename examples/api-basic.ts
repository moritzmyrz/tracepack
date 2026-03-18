import { buildGraph, toAscii } from "tracepack";

const graph = await buildGraph({
  cwd: process.cwd(),
  source: "auto",
});

console.log(toAscii(graph));
