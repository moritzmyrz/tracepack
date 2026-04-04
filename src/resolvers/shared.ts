import path from "node:path";
import { glob } from "tinyglobby";
import type {
  ResolvedTracepackSource,
  TracepackEdge,
  TracepackGraph,
  TracepackNode,
} from "../core/types.js";
import { TracepackError } from "../utils/errors.js";
import { pathExists } from "../utils/fs.js";
import { readJsonFile } from "../utils/json.js";
import {
  inferPackageNameFromLocation,
  isExternalPackageLocation,
  locationToId,
  normalizeLocation,
} from "../utils/path.js";

export interface PackageJsonLike {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  name?: string;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  private?: boolean;
  version?: string;
  workspaces?: string[] | { packages?: string[] };
}

export interface ProjectPackage {
  kind: "root" | "workspace";
  location: string;
  manifest: PackageJsonLike;
  manifestPath: string;
  name: string;
  private: boolean;
  version: string | null;
}

export interface MutableGraphShape {
  edges: TracepackEdge[];
  nodes: TracepackNode[];
  roots: string[];
  warnings: string[];
}

export function createEmptyGraph(): MutableGraphShape {
  return {
    edges: [],
    nodes: [],
    roots: [],
    warnings: [],
  };
}

export function finalizeResolvedGraph(
  graph: MutableGraphShape,
  cwd: string,
  source: ResolvedTracepackSource
): TracepackGraph {
  return {
    edges: graph.edges,
    meta: {
      cwd,
      cycleNodeIds: [],
      cycles: [],
      scope: {
        kind: "repo",
      },
      source,
      warnings: graph.warnings,
    },
    nodes: graph.nodes,
    roots: graph.roots,
  };
}

export async function discoverProjectPackages(
  cwd: string,
  options: { requireRootManifest?: boolean } = {}
): Promise<ProjectPackage[]> {
  const requireRootManifest = options.requireRootManifest ?? true;
  const rootManifestPath = path.join(cwd, "package.json");

  if (!(await pathExists(rootManifestPath))) {
    if (requireRootManifest) {
      throw new TracepackError("TRACEPACK_MISSING_MANIFEST", `No package.json found in ${cwd}.`);
    }

    return [];
  }

  const rootManifest = await readJsonFile<PackageJsonLike>(rootManifestPath);
  const packages: ProjectPackage[] = [
    {
      kind: "root",
      location: "",
      manifest: rootManifest,
      manifestPath: rootManifestPath,
      name: rootManifest.name ?? inferPackageNameFromLocation("", path.basename(cwd)),
      private: rootManifest.private ?? false,
      version: rootManifest.version ?? null,
    },
  ];

  const workspacePatterns = extractWorkspacePatterns(rootManifest.workspaces);
  if (workspacePatterns.length === 0) {
    return packages;
  }

  const workspaceDirs = await glob(workspacePatterns, {
    cwd,
    ignore: ["**/node_modules/**"],
    onlyDirectories: true,
  });

  for (const directory of workspaceDirs.sort((left, right) => left.localeCompare(right))) {
    const location = normalizeLocation(directory);
    const manifestPath = path.join(cwd, location, "package.json");

    if (!(await pathExists(manifestPath))) {
      continue;
    }

    const manifest = await readJsonFile<PackageJsonLike>(manifestPath);
    packages.push({
      kind: "workspace",
      location,
      manifest,
      manifestPath,
      name: manifest.name ?? inferPackageNameFromLocation(location, path.basename(location)),
      private: manifest.private ?? false,
      version: manifest.version ?? null,
    });
  }

  return packages;
}

export function createProjectNode(
  projectPackage: ProjectPackage,
  source: ResolvedTracepackSource
): TracepackNode {
  return {
    id: locationToId(projectPackage.location),
    kind: projectPackage.kind,
    location: projectPackage.location,
    name: projectPackage.name,
    private: projectPackage.private,
    source,
    specifier: null,
    version: projectPackage.version,
  };
}

export function inferNodeKind(location: string): "package" | "root" | "workspace" {
  if (!location) {
    return "root";
  }

  return isExternalPackageLocation(location) ? "package" : "workspace";
}

export function inferNodeName(
  location: string,
  explicitName: string | undefined,
  fallbackName: string
): string {
  return explicitName ?? inferPackageNameFromLocation(location, fallbackName);
}

function extractWorkspacePatterns(workspaces: PackageJsonLike["workspaces"]): string[] {
  if (Array.isArray(workspaces)) {
    return workspaces;
  }

  if (workspaces?.packages && Array.isArray(workspaces.packages)) {
    return workspaces.packages;
  }

  return [];
}
