import { describe, expect, it } from "vitest";
import { buildGraph, findDuplicates, findReversePaths } from "../src/index.js";
import { fixturePath } from "./helpers.js";

describe("graph resolvers", () => {
  it("builds a graph from a basic lockfile fixture", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("lockfile-basic"),
      source: "lockfile",
    });

    expect(graph.meta.scope).toEqual({
      kind: "repo",
    });
    expect(graph.meta.source).toBe("lockfile");
    expect(graph.roots).toEqual(["."]);
    expect(graph.nodes.map((node) => node.name)).toEqual([
      "basic-app",
      "js-tokens",
      "loose-envify",
      "react",
    ]);
  });

  it("detects duplicate versions from a lockfile fixture", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("lockfile-duplicates"),
      source: "lockfile",
    });

    expect(findDuplicates(graph)).toMatchObject([
      {
        name: "shared",
        occurrenceCount: 2,
        versionCount: 2,
      },
    ]);
  });

  it("keeps multiple reverse parent chains for hoisted lockfile packages", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("lockfile-hoisted-multipath"),
      source: "lockfile",
    });

    expect(findReversePaths(graph, "shared")).toEqual([
      {
        matchId: "node_modules/shared",
        nodeIds: [".", "node_modules/alpha", "node_modules/shared"],
        packageName: "shared",
      },
      {
        matchId: "node_modules/shared",
        nodeIds: [".", "node_modules/beta", "node_modules/gamma", "node_modules/shared"],
        packageName: "shared",
      },
    ]);
  });

  it("aggregates npm workspace packages as graph roots in lockfile mode", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("workspace-lockfile"),
      source: "lockfile",
    });

    const rootNames = graph.roots
      .map((rootId) => graph.nodes.find((node) => node.id === rootId)?.name)
      .filter(Boolean);

    expect(rootNames).toEqual(["workspace-repo", "docs-app", "shared-ui", "web-app"]);
  });

  it("builds declared dependency graphs from manifest-only workspaces", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("manifest-workspaces"),
      source: "manifest",
    });

    expect(graph.meta.source).toBe("manifest");
    expect(graph.roots).toEqual([".", "packages/api", "packages/shared", "packages/web"]);
    expect(
      graph.edges.some(
        (edge) =>
          edge.from === "packages/web" && edge.to === "packages/shared" && edge.type === "prod"
      )
    ).toBe(true);
  });

  it("scopes workspace repos to a selected workspace root", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("workspace-duplicates-lockfile"),
      source: "lockfile",
      workspace: "web",
    });

    expect(graph.meta.scope).toEqual({
      kind: "workspace",
      workspace: {
        id: "packages/web",
        location: "packages/web",
        name: "web-app",
        requested: "web",
      },
    });
    expect(graph.roots).toEqual(["packages/web"]);
    expect(graph.nodes.map((node) => node.name)).toEqual([
      "alpha",
      "shared",
      "beta",
      "shared",
      "shared-ui",
      "web-app",
    ]);
  });

  it("builds installed-tree graphs through Arborist", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("installed-app"),
      source: "installed",
    });

    expect(graph.meta.source).toBe("installed");
    expect(findDuplicates(graph)).toMatchObject([
      {
        name: "shared",
        occurrenceCount: 2,
        versionCount: 2,
      },
    ]);
  });

  it("rejects unsupported lockfile versions with a clear error", async () => {
    await expect(
      buildGraph({
        cwd: fixturePath("lockfile-v1"),
        source: "lockfile",
      })
    ).rejects.toThrow("package-lock.json v2 and v3");
  });
});
