import { describe, expect, it } from "vitest";
import {
  buildGraph,
  createDuplicateReport,
  explainPackage,
  formatDuplicateReport,
  formatExplainReport,
  toAscii,
  toDot,
  toJson,
} from "../src/index.js";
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

  it("renders explain reports as readable investigation summaries", async () => {
    const cwd = fixturePath("workspace-duplicates-lockfile");
    const graph = await buildGraph({
      cwd,
      source: "lockfile",
      workspace: "web",
    });

    expect(
      normalizeFixtureOutput(formatExplainReport(explainPackage(graph, "shared")), cwd)
    ).toMatchSnapshot();
  });

  it("renders duplicate reports with workspace-aware diagnostics", async () => {
    const cwd = fixturePath("workspace-duplicates-lockfile");
    const graph = await buildGraph({
      cwd,
      source: "lockfile",
      workspace: "web",
    });

    expect(
      normalizeFixtureOutput(formatDuplicateReport(createDuplicateReport(graph)), cwd)
    ).toMatchSnapshot();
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
