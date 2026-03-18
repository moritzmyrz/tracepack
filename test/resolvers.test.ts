import { describe, expect, it } from "vitest";
import { buildGraph, findDuplicates } from "../src/index.js";
import { fixturePath } from "./helpers.js";

describe("graph resolvers", () => {
  it("builds a graph from a basic lockfile fixture", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("lockfile-basic"),
      source: "lockfile",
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

    expect(findDuplicates(graph)).toEqual([
      {
        name: "shared",
        versions: [
          {
            nodeIds: ["node_modules/alpha/node_modules/shared"],
            version: "1.0.0",
          },
          {
            nodeIds: ["node_modules/beta/node_modules/shared"],
            version: "2.0.0",
          },
        ],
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

  it("builds installed-tree graphs through Arborist", async () => {
    const graph = await buildGraph({
      cwd: fixturePath("installed-app"),
      source: "installed",
    });

    expect(graph.meta.source).toBe("installed");
    expect(findDuplicates(graph)).toEqual([
      {
        name: "shared",
        versions: [
          {
            nodeIds: ["node_modules/alpha/node_modules/shared"],
            version: "1.0.0",
          },
          {
            nodeIds: ["node_modules/beta/node_modules/shared"],
            version: "2.0.0",
          },
        ],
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
