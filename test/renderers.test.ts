import { describe, expect, it } from "vitest";
import { buildGraph, toAscii, toDot, toJson } from "../src/index.js";
import { fixturePath, normalizeFixtureOutput } from "./helpers.js";

describe("renderers", () => {
  it("renders readable ASCII output with duplicate summaries", async () => {
    const cwd = fixturePath("lockfile-duplicates");
    const graph = await buildGraph({
      cwd,
      source: "lockfile",
    });

    expect(normalizeFixtureOutput(toAscii(graph), cwd)).toMatchSnapshot();
  });

  it("renders reverse ASCII output with multiple parent chains", async () => {
    const cwd = fixturePath("lockfile-hoisted-multipath");
    const graph = await buildGraph({
      cwd,
      source: "lockfile",
    });

    expect(normalizeFixtureOutput(toAscii(graph, { reverse: "shared" }), cwd)).toMatchSnapshot();
  });

  it("renders stable JSON views for focused output", async () => {
    const cwd = fixturePath("lockfile-basic");
    const graph = await buildGraph({
      cwd,
      source: "lockfile",
    });

    expect(normalizeFixtureOutput(toJson(graph, { focus: "react" }), cwd)).toMatchSnapshot();
  });

  it("renders Graphviz DOT output for reverse views", async () => {
    const cwd = fixturePath("lockfile-hoisted-multipath");
    const graph = await buildGraph({
      cwd,
      source: "lockfile",
    });

    expect(normalizeFixtureOutput(toDot(graph, { reverse: "shared" }), cwd)).toMatchSnapshot();
  });
});
