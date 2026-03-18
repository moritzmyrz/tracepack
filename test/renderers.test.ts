import { describe, expect, it } from "vitest";
import { buildGraph, toAscii, toDot, toJson } from "../src/index.js";
import { fixturePath } from "./helpers.js";

describe("renderers", () => {
  it("renders readable ASCII output with duplicate summaries", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("lockfile-duplicates"),
      source: "lockfile",
    });

    const output = toAscii(graph);

    expect(output).toContain("Tracepack graph (lockfile)");
    expect(output).toContain("alpha@1.0.0");
    expect(output).toContain("Duplicate versions");
    expect(output).toContain("shared: 1.0.0, 2.0.0");
  });

  it("renders stable JSON views for focused output", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("lockfile-basic"),
      source: "lockfile",
    });

    const payload = JSON.parse(toJson(graph, { focus: "react" }));

    expect(payload.meta.focus).toBe("react");
    expect(payload.roots).toEqual(["node_modules/react"]);
    expect(payload.nodes.map((node: { name: string }) => node.name)).toEqual([
      "js-tokens",
      "loose-envify",
      "react",
    ]);
  });

  it("renders Graphviz DOT output for reverse views", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("lockfile-basic"),
      source: "lockfile",
    });

    const output = toDot(graph, { reverse: "js-tokens" });

    expect(output).toContain("digraph tracepack");
    expect(output).toContain('"." -> "node_modules/react"');
    expect(output).toContain('"node_modules/loose-envify" -> "node_modules/js-tokens"');
  });
});
