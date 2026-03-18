import type { DependencyType, TracepackGraph } from "../core/types.js";
import { locationToId, normalizeLocation } from "../utils/path.js";
import type { MutableGraphShape, ProjectPackage } from "./shared.js";
import {
  createEmptyGraph,
  createProjectNode,
  discoverProjectPackages,
  finalizeResolvedGraph,
} from "./shared.js";

const dependencyKeys: Array<[DependencyType, keyof ProjectPackage["manifest"]]> = [
  ["prod", "dependencies"],
  ["dev", "devDependencies"],
  ["peer", "peerDependencies"],
  ["optional", "optionalDependencies"],
];

export async function resolveManifestGraph(cwd: string): Promise<TracepackGraph> {
  const projectPackages = await discoverProjectPackages(cwd, {
    requireRootManifest: true,
  });
  const graph = createEmptyGraph();
  const workspaceByName = new Map(
    projectPackages.map((projectPackage) => [projectPackage.name, projectPackage])
  );
  const declaredNodeCache = new Map<string, string>();

  for (const projectPackage of projectPackages) {
    graph.nodes.push(createProjectNode(projectPackage, "manifest"));
    graph.roots.push(locationToId(projectPackage.location));
  }

  for (const projectPackage of projectPackages) {
    addManifestEdges(graph, projectPackage, workspaceByName, declaredNodeCache);
  }

  return finalizeResolvedGraph(graph, cwd, "manifest");
}

function addManifestEdges(
  graph: MutableGraphShape,
  projectPackage: ProjectPackage,
  workspaceByName: Map<string, ProjectPackage>,
  declaredNodeCache: Map<string, string>
): void {
  const fromId = locationToId(projectPackage.location);

  for (const [dependencyType, key] of dependencyKeys) {
    const dependencies = projectPackage.manifest[key];
    if (!dependencies) {
      continue;
    }

    for (const [dependencyName, specifier] of Object.entries(dependencies)) {
      const workspaceDependency = workspaceByName.get(dependencyName);

      if (workspaceDependency) {
        graph.edges.push({
          from: fromId,
          specifier,
          to: locationToId(workspaceDependency.location),
          type: dependencyType,
        });
        continue;
      }

      const declaredNodeId = getDeclaredNodeId(
        graph,
        projectPackage.location,
        dependencyType,
        dependencyName,
        specifier,
        declaredNodeCache
      );

      graph.edges.push({
        from: fromId,
        specifier,
        to: declaredNodeId,
        type: dependencyType,
      });
    }
  }
}

function getDeclaredNodeId(
  graph: MutableGraphShape,
  ownerLocation: string,
  dependencyType: DependencyType,
  dependencyName: string,
  specifier: string,
  declaredNodeCache: Map<string, string>
): string {
  const normalizedOwner = normalizeLocation(ownerLocation) || ".";
  const nodeId = `decl:${normalizedOwner}:${dependencyType}:${dependencyName}`;

  if (declaredNodeCache.has(nodeId)) {
    return nodeId;
  }

  declaredNodeCache.set(nodeId, nodeId);
  graph.nodes.push({
    id: nodeId,
    kind: "declared",
    location: `${normalizedOwner}/package.json#${dependencyType}:${dependencyName}`,
    name: dependencyName,
    private: false,
    source: "manifest",
    specifier,
    version: null,
  });

  return nodeId;
}
