import { TracepackError } from "../utils/errors.js";
import { compareStrings } from "../utils/sort.js";
import {
  collectExplainEdgeTypes,
  createExplainPaths,
  summarizeRootsFromExplainPaths,
} from "./investigation-utils.js";
import { TRACEPACK_REPORT_SCHEMA_VERSION } from "./report-schema.js";
import { findReversePaths } from "./reverse-paths.js";
import type {
  ExplainMatch,
  ExplainPackageOptions,
  ExplainPath,
  ExplainReport,
  TracepackGraph,
} from "./types.js";

const DEFAULT_MAX_PATHS = 20;

export function explainPackage(
  graph: TracepackGraph,
  packageName: string,
  options: ExplainPackageOptions = {}
): ExplainReport {
  const maxPaths = options.maxPaths ?? DEFAULT_MAX_PATHS;
  if (!Number.isInteger(maxPaths) || maxPaths <= 0) {
    throw new TracepackError(
      "TRACEPACK_USAGE",
      `Invalid max path limit "${maxPaths}". Expected a positive integer.`
    );
  }

  const matchingNodes = graph.nodes
    .filter((node) => node.name === packageName)
    .sort((left, right) => compareStrings(left.id, right.id));

  if (matchingNodes.length === 0) {
    throw createExplainNotFoundError(graph, packageName);
  }

  const reversePaths = findReversePaths(graph, packageName, {
    maxPaths: maxPaths + 1,
    maxPathsPerMatch: maxPaths + 1,
  });
  const truncated = reversePaths.length > maxPaths;
  const shownReversePaths = reversePaths.slice(0, maxPaths);
  const paths = createExplainPaths(graph, shownReversePaths);
  const versions = [
    ...new Map(matchingNodes.map((node) => [node.version ?? "<unknown>", node.version])).values(),
  ]
    .sort((left, right) => compareStrings(left ?? "", right ?? ""))
    .map((version) => ({
      occurrenceCount: matchingNodes.filter((node) => node.version === version).length,
      version,
    }));

  return {
    duplicate: versions.length > 1,
    edgeTypes: collectExplainEdgeTypes(paths),
    introducedBy: summarizeRootsFromExplainPaths(paths),
    kind: "explain",
    matches: matchingNodes.map((node) => createExplainMatch(node.id, graph, paths)),
    meta: {
      cwd: graph.meta.cwd,
      maxPaths,
      scope: graph.meta.scope,
      source: graph.meta.source,
      truncated,
      warnings: [...graph.meta.warnings],
    },
    packageName,
    pathCount: paths.length,
    paths,
    schemaVersion: TRACEPACK_REPORT_SCHEMA_VERSION,
    versions,
  };
}

function createExplainMatch(
  nodeId: string,
  graph: TracepackGraph,
  paths: ExplainPath[]
): ExplainMatch {
  const node = graph.nodes.find((candidate) => candidate.id === nodeId);
  if (!node) {
    throw new TracepackError("TRACEPACK_INTERNAL", `Missing explain node "${nodeId}".`);
  }

  const matchingPaths = paths.filter((path) => path.matchId === nodeId);

  return {
    id: node.id,
    introducedBy: summarizeRootsFromExplainPaths(matchingPaths),
    kind: node.kind,
    location: node.location,
    name: node.name,
    pathCount: matchingPaths.length,
    version: node.version,
  };
}

function createExplainNotFoundError(graph: TracepackGraph, packageName: string): TracepackError {
  if (graph.meta.scope.kind === "workspace") {
    return new TracepackError(
      "TRACEPACK_NOT_FOUND",
      `No package named "${packageName}" was found in workspace "${graph.meta.scope.workspace.name}" (${graph.meta.scope.workspace.location}).`
    );
  }

  return new TracepackError(
    "TRACEPACK_NOT_FOUND",
    `No package named "${packageName}" was found in the dependency graph.`
  );
}
