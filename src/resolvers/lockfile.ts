import path from "node:path";
import { TracepackError } from "../utils/errors.js";
import { readJsonFile } from "../utils/json.js";
import {
  dirnameLocation,
  inferPackageNameFromLocation,
  joinNodeModulesPath,
  locationToId,
  normalizeLocation
} from "../utils/path.js";
import type { DependencyType, TracepackGraph } from "../core/types.js";
import {
  createEmptyGraph,
  finalizeResolvedGraph,
  inferNodeKind,
  inferNodeName,
  type MutableGraphShape,
  type PackageJsonLike
} from "./shared.js";

interface LockfilePackageEntry extends PackageJsonLike {
  link?: boolean;
  resolved?: string;
}

interface LockfileDocument extends PackageJsonLike {
  lockfileVersion?: number;
  packages?: Record<string, LockfilePackageEntry>;
}

const dependencyKeys: Array<[DependencyType, keyof LockfilePackageEntry]> = [
  ["prod", "dependencies"],
  ["dev", "devDependencies"],
  ["peer", "peerDependencies"],
  ["optional", "optionalDependencies"]
];

export async function resolveLockfileGraph(cwd: string): Promise<TracepackGraph> {
  const lockfilePath = path.join(cwd, "package-lock.json");
  const lockfile = await readJsonFile<LockfileDocument>(lockfilePath);

  if (lockfile.lockfileVersion === undefined || lockfile.lockfileVersion < 2) {
    throw new TracepackError(
      "TRACEPACK_UNSUPPORTED_LOCKFILE",
      "Tracepack supports package-lock.json v2 and v3 in v0.1.0."
    );
  }

  if (!lockfile.packages) {
    throw new TracepackError(
      "TRACEPACK_INVALID_LOCKFILE",
      "package-lock.json is missing the packages map Tracepack expects."
    );
  }

  const graph = createEmptyGraph();
  const packageEntries = new Map<string, LockfilePackageEntry>();
  const linkTargets = new Map<string, string>();

  for (const [rawLocation, entry] of Object.entries(lockfile.packages)) {
    const location = normalizeLocation(rawLocation);
    if (entry.link) {
      linkTargets.set(location, entry.resolved ?? "");
      continue;
    }
    packageEntries.set(location, entry);
  }

  for (const [location, entry] of packageEntries) {
    const kind = inferNodeKind(location);
    const fallbackName = lockfile.name ?? path.basename(cwd);
    graph.nodes.push({
      id: locationToId(location),
      kind,
      location,
      name: inferNodeName(location, entry.name, fallbackName),
      private: entry.private ?? false,
      source: "lockfile",
      specifier: null,
      version: entry.version ?? null
    });

    if (kind === "root" || kind === "workspace") {
      graph.roots.push(locationToId(location));
    }
  }

  for (const [location, entry] of packageEntries) {
    addEdgesForLockfileEntry(graph, location, entry, packageEntries, linkTargets);
  }

  return finalizeResolvedGraph(graph, cwd, "lockfile");
}

function addEdgesForLockfileEntry(
  graph: MutableGraphShape,
  location: string,
  entry: LockfilePackageEntry,
  packageEntries: Map<string, LockfilePackageEntry>,
  linkTargets: Map<string, string>
): void {
  const fromId = locationToId(location);
  const allDependencyNames = new Set<string>();

  for (const [, key] of dependencyKeys) {
    for (const dependencyName of Object.keys(entry[key] ?? {})) {
      allDependencyNames.add(dependencyName);
    }
  }

  for (const dependencyName of [...allDependencyNames].sort((left, right) => left.localeCompare(right))) {
    const dependencyType = resolveDependencyType(entry, dependencyName);
    const specifier = resolveSpecifier(entry, dependencyName);
    const targetLocation = resolveDependencyLocation(location, dependencyName, packageEntries, linkTargets);

    if (!targetLocation) {
      graph.warnings.push(
        `Could not resolve "${dependencyName}" from ${location || "."} using package-lock.json.`
      );
      continue;
    }

    graph.edges.push({
      from: fromId,
      specifier,
      to: locationToId(targetLocation),
      type: dependencyType
    });
  }
}

function resolveDependencyType(entry: LockfilePackageEntry, dependencyName: string): DependencyType {
  if (entry.optionalDependencies?.[dependencyName] !== undefined) {
    return "optional";
  }

  if (entry.peerDependencies?.[dependencyName] !== undefined) {
    return "peer";
  }

  if (entry.devDependencies?.[dependencyName] !== undefined) {
    return "dev";
  }

  return "prod";
}

function resolveSpecifier(entry: LockfilePackageEntry, dependencyName: string): string | null {
  return (
    entry.optionalDependencies?.[dependencyName] ??
    entry.peerDependencies?.[dependencyName] ??
    entry.devDependencies?.[dependencyName] ??
    entry.dependencies?.[dependencyName] ??
    null
  );
}

function resolveDependencyLocation(
  parentLocation: string,
  dependencyName: string,
  packageEntries: Map<string, LockfilePackageEntry>,
  linkTargets: Map<string, string>
): string | null {
  let currentLocation = normalizeLocation(parentLocation);

  while (true) {
    const candidate = joinNodeModulesPath(currentLocation, dependencyName);
    const resolvedCandidate = resolveLinkTarget(candidate, packageEntries, linkTargets);

    if (packageEntries.has(resolvedCandidate)) {
      return resolvedCandidate;
    }

    if (currentLocation === "") {
      break;
    }

    currentLocation = dirnameLocation(currentLocation);
  }

  return null;
}

function resolveLinkTarget(location: string, linkTargets: Map<string, string>): string {
function resolveLinkTarget(
  location: string,
  packageEntries: Map<string, LockfilePackageEntry>,
  linkTargets: Map<string, string>
): string {
  let currentLocation = normalizeLocation(location);
  const visited = new Set<string>();

  while (linkTargets.has(currentLocation) && !visited.has(currentLocation)) {
    visited.add(currentLocation);
    const rawTarget = linkTargets.get(currentLocation) ?? currentLocation;
    const cleanedTarget = normalizeLocation(rawTarget.replace(/^file:/, ""));
    const candidates = [
      cleanedTarget,
      normalizeLocation(path.posix.join(dirnameLocation(currentLocation), cleanedTarget)),
      normalizeLocation(path.posix.join(currentLocation, cleanedTarget))
    ];

    currentLocation =
      candidates.find((candidate) => packageEntries.has(candidate) || linkTargets.has(candidate)) ??
      cleanedTarget;
  }

  return currentLocation;
}
