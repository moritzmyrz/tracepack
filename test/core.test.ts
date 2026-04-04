import { describe, expect, it } from "vitest";
import type { TracepackGraph } from "../src/core/types.js";
import { explainPackage, findDuplicates, findReversePaths, toJson } from "../src/index.js";

function createSyntheticGraph(): TracepackGraph {
  return {
    edges: [
      { from: ".", specifier: "^1.0.0", to: "node_modules/alpha", type: "prod" },
      { from: ".", specifier: "^1.0.0", to: "node_modules/beta", type: "prod" },
      {
        from: "node_modules/alpha",
        specifier: "^1.0.0",
        to: "node_modules/alpha/node_modules/shared",
        type: "prod",
      },
      {
        from: "node_modules/beta",
        specifier: "^2.0.0",
        to: "node_modules/beta/node_modules/shared",
        type: "prod",
      },
    ],
    meta: {
      cwd: "/tmp/tracepack",
      cycleNodeIds: [],
      cycles: [],
      scope: {
        kind: "repo",
      },
      source: "lockfile",
      warnings: [],
    },
    nodes: [
      {
        id: ".",
        kind: "root",
        location: "",
        name: "demo-app",
        private: true,
        source: "lockfile",
        specifier: null,
        version: "1.0.0",
      },
      {
        id: "node_modules/alpha",
        kind: "package",
        location: "node_modules/alpha",
        name: "alpha",
        private: false,
        source: "lockfile",
        specifier: null,
        version: "1.0.0",
      },
      {
        id: "node_modules/beta",
        kind: "package",
        location: "node_modules/beta",
        name: "beta",
        private: false,
        source: "lockfile",
        specifier: null,
        version: "1.0.0",
      },
      {
        id: "node_modules/alpha/node_modules/shared",
        kind: "package",
        location: "node_modules/alpha/node_modules/shared",
        name: "shared",
        private: false,
        source: "lockfile",
        specifier: null,
        version: "1.0.0",
      },
      {
        id: "node_modules/beta/node_modules/shared",
        kind: "package",
        location: "node_modules/beta/node_modules/shared",
        name: "shared",
        private: false,
        source: "lockfile",
        specifier: null,
        version: "2.0.0",
      },
    ],
    roots: ["."],
  };
}

describe("core investigation helpers", () => {
  it("groups duplicate versions by package name", () => {
    const duplicates = findDuplicates(createSyntheticGraph());

    expect(duplicates).toMatchObject([
      {
        name: "shared",
        occurrenceCount: 2,
        versionCount: 2,
        versions: [
          {
            nodeIds: ["node_modules/alpha/node_modules/shared"],
            occurrences: [
              {
                location: "node_modules/alpha/node_modules/shared",
                nodeId: "node_modules/alpha/node_modules/shared",
                parentNodeIds: ["node_modules/alpha"],
                paths: [[".", "node_modules/alpha", "node_modules/alpha/node_modules/shared"]],
              },
            ],
            version: "1.0.0",
          },
          {
            nodeIds: ["node_modules/beta/node_modules/shared"],
            occurrences: [
              {
                location: "node_modules/beta/node_modules/shared",
                nodeId: "node_modules/beta/node_modules/shared",
                parentNodeIds: ["node_modules/beta"],
                paths: [[".", "node_modules/beta", "node_modules/beta/node_modules/shared"]],
              },
            ],
            version: "2.0.0",
          },
        ],
      },
    ]);
  });

  it("returns shortest reverse paths from roots to matching packages", () => {
    const paths = findReversePaths(createSyntheticGraph(), "shared");

    expect(paths).toEqual([
      {
        matchId: "node_modules/alpha/node_modules/shared",
        nodeIds: [".", "node_modules/alpha", "node_modules/alpha/node_modules/shared"],
        packageName: "shared",
      },
      {
        matchId: "node_modules/beta/node_modules/shared",
        nodeIds: [".", "node_modules/beta", "node_modules/beta/node_modules/shared"],
        packageName: "shared",
      },
    ]);
  });

  it("keeps alternative reverse parent chains when a package is reachable through multiple depths", () => {
    const graph: TracepackGraph = {
      edges: [
        { from: ".", specifier: "^1.0.0", to: "node_modules/alpha", type: "prod" },
        { from: ".", specifier: "^1.0.0", to: "node_modules/beta", type: "prod" },
        {
          from: "node_modules/alpha",
          specifier: "^1.0.0",
          to: "node_modules/shared",
          type: "prod",
        },
        { from: "node_modules/beta", specifier: "^1.0.0", to: "node_modules/gamma", type: "prod" },
        {
          from: "node_modules/gamma",
          specifier: "^1.0.0",
          to: "node_modules/shared",
          type: "prod",
        },
      ],
      meta: {
        cwd: "/tmp/tracepack",
        cycleNodeIds: [],
        cycles: [],
        scope: {
          kind: "repo",
        },
        source: "lockfile",
        warnings: [],
      },
      nodes: [
        {
          id: ".",
          kind: "root",
          location: "",
          name: "multipath-app",
          private: true,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
        {
          id: "node_modules/alpha",
          kind: "package",
          location: "node_modules/alpha",
          name: "alpha",
          private: false,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
        {
          id: "node_modules/beta",
          kind: "package",
          location: "node_modules/beta",
          name: "beta",
          private: false,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
        {
          id: "node_modules/gamma",
          kind: "package",
          location: "node_modules/gamma",
          name: "gamma",
          private: false,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
        {
          id: "node_modules/shared",
          kind: "package",
          location: "node_modules/shared",
          name: "shared",
          private: false,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
      ],
      roots: ["."],
    };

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

  it("marks cycle metadata in rendered JSON views", () => {
    const graph: TracepackGraph = {
      edges: [
        { from: ".", specifier: "^1.0.0", to: "node_modules/a", type: "prod" },
        { from: "node_modules/a", specifier: "^1.0.0", to: "node_modules/b", type: "prod" },
        { from: "node_modules/b", specifier: "^1.0.0", to: "node_modules/a", type: "prod" },
      ],
      meta: {
        cwd: "/tmp/tracepack",
        cycleNodeIds: [],
        cycles: [],
        scope: {
          kind: "repo",
        },
        source: "lockfile",
        warnings: [],
      },
      nodes: [
        {
          id: ".",
          kind: "root",
          location: "",
          name: "cycle-app",
          private: false,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
        {
          id: "node_modules/a",
          kind: "package",
          location: "node_modules/a",
          name: "a",
          private: false,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
        {
          id: "node_modules/b",
          kind: "package",
          location: "node_modules/b",
          name: "b",
          private: false,
          source: "lockfile",
          specifier: null,
          version: "1.0.0",
        },
      ],
      roots: ["."],
    };

    const payload = JSON.parse(toJson(graph));

    expect(payload.schemaVersion).toBe(2);
    expect(payload.meta.cycleNodeIds).toEqual(["node_modules/a", "node_modules/b"]);
    expect(payload.meta.cycles).toEqual([["node_modules/a", "node_modules/b"]]);
  });

  it("builds explain reports with duplicate and path summaries", () => {
    const report = explainPackage(createSyntheticGraph(), "shared", {
      maxPaths: 5,
    });

    expect(report).toMatchObject({
      duplicate: true,
      edgeTypes: ["prod"],
      introducedBy: [
        {
          name: "demo-app",
          pathCount: 2,
        },
      ],
      kind: "explain",
      meta: {
        maxPaths: 5,
        scope: {
          kind: "repo",
        },
        source: "lockfile",
        truncated: false,
      },
      packageName: "shared",
      pathCount: 2,
      schemaVersion: 2,
      versions: [
        {
          occurrenceCount: 1,
          version: "1.0.0",
        },
        {
          occurrenceCount: 1,
          version: "2.0.0",
        },
      ],
    });
  });
});
