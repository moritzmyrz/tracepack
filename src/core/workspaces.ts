import path from "node:path";
import { TracepackError } from "../utils/errors.js";
import { compareStrings } from "../utils/sort.js";
import { collectReachableNodeIds, sortGraph } from "./graph-utils.js";
import type { TracepackGraph, WorkspaceSelection } from "./types.js";

interface WorkspaceCandidate extends WorkspaceSelection {}

export function scopeGraphToWorkspace(
  graph: TracepackGraph,
  requestedWorkspace: string
): TracepackGraph {
  const workspace = resolveWorkspaceSelection(graph, requestedWorkspace);
  const reachableIds = collectReachableNodeIds(graph.nodes, graph.edges, [workspace.id]);

  return sortGraph({
    edges: graph.edges.filter((edge) => reachableIds.has(edge.from) && reachableIds.has(edge.to)),
    meta: {
      ...graph.meta,
      scope: {
        kind: "workspace",
        workspace,
      },
    },
    nodes: graph.nodes.filter((node) => reachableIds.has(node.id)),
    roots: [workspace.id],
  });
}

export function resolveWorkspaceSelection(
  graph: Pick<TracepackGraph, "nodes">,
  requestedWorkspace: string
): WorkspaceSelection {
  const candidates = getWorkspaceCandidates(graph);

  if (candidates.length === 0) {
    throw new TracepackError(
      "TRACEPACK_NO_WORKSPACES",
      "This project does not define npm workspace packages that Tracepack can scope to."
    );
  }

  const normalizedRequested = normalizeWorkspaceSelector(requestedWorkspace);
  const tiers = [
    candidates.filter((candidate) => candidate.name === requestedWorkspace),
    candidates.filter((candidate) => candidate.location === normalizedRequested),
    candidates.filter((candidate) => candidate.id === normalizedRequested),
    candidates.filter(
      (candidate) => path.posix.basename(candidate.location || ".") === normalizedRequested
    ),
  ];

  const matches = tiers.find((tier) => tier.length > 0) ?? [];

  if (matches.length === 1) {
    const match = matches[0];
    if (!match) {
      throw new TracepackError(
        "TRACEPACK_INTERNAL",
        `Expected one workspace match for "${requestedWorkspace}".`
      );
    }

    return {
      id: match.id,
      location: match.location,
      name: match.name,
      requested: requestedWorkspace,
    };
  }

  if (matches.length > 1) {
    throw new TracepackError(
      "TRACEPACK_WORKSPACE_AMBIGUOUS",
      `Workspace selector "${requestedWorkspace}" is ambiguous. Matches: ${matches
        .map((candidate) => formatWorkspaceCandidate(candidate))
        .join(", ")}.`
    );
  }

  throw new TracepackError(
    "TRACEPACK_WORKSPACE_NOT_FOUND",
    `Workspace "${requestedWorkspace}" was not found. Available workspaces: ${candidates
      .map((candidate) => formatWorkspaceCandidate(candidate))
      .join(", ")}.`
  );
}

export function getWorkspaceCandidates(graph: Pick<TracepackGraph, "nodes">): WorkspaceCandidate[] {
  return graph.nodes
    .filter((node) => node.kind === "workspace")
    .map((node) => ({
      id: node.id,
      location: node.location,
      name: node.name,
      requested: node.name,
    }))
    .sort((left, right) => {
      return (
        compareStrings(left.name, right.name) ||
        compareStrings(left.location, right.location) ||
        compareStrings(left.id, right.id)
      );
    });
}

function normalizeWorkspaceSelector(value: string): string {
  return value
    .replaceAll("\\", "/")
    .replace(/^\.\/+/, "")
    .replace(/\/+$/, "");
}

function formatWorkspaceCandidate(candidate: WorkspaceCandidate): string {
  return `${candidate.name} (${candidate.location || "."})`;
}
