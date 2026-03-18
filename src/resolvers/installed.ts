import Arborist from "@npmcli/arborist";
import type { DependencyType, TracepackGraph } from "../core/types.js";
import { locationToId, toRelativePosixPath } from "../utils/path.js";
import {
  type MutableGraphShape,
  createEmptyGraph,
  createProjectNode,
  discoverProjectPackages,
  finalizeResolvedGraph,
} from "./shared.js";

interface ArboristEdgeLike {
  spec?: string;
  to?: ArboristNodeLike | null;
  type?: string;
}

interface ArboristNodeLike {
  edgesOut?: Map<string, ArboristEdgeLike>;
  isLink?: boolean;
  location?: string;
  name?: string;
  package?: {
    name?: string;
    private?: boolean;
    version?: string;
  };
  path?: string;
  target?: ArboristNodeLike | null;
}

interface ArboristTreeLike extends ArboristNodeLike {
  inventory?: Map<string, ArboristNodeLike>;
}

export async function resolveInstalledGraph(cwd: string): Promise<TracepackGraph> {
  const projectPackages = await discoverProjectPackages(cwd, {
    requireRootManifest: false,
  });
  const projectLocations = new Map(
    projectPackages.map((projectPackage) => [projectPackage.location, projectPackage])
  );
  const graph = createEmptyGraph();
  const arborist = new Arborist({
    path: cwd,
  });
  const tree = (await arborist.loadActual()) as ArboristTreeLike;
  const inventory = [...(tree.inventory?.values() ?? [])];

  for (const projectPackage of projectPackages) {
    graph.nodes.push(createProjectNode(projectPackage, "installed"));
    graph.roots.push(locationToId(projectPackage.location));
  }

  for (const node of inventory) {
    const resolvedNode = resolveTargetNode(node);
    const location = getNodeLocation(cwd, resolvedNode);

    if (!location || location === "") {
      continue;
    }

    if (projectLocations.has(location)) {
      continue;
    }

    graph.nodes.push({
      id: locationToId(location),
      kind: "package",
      location,
      name: resolvedNode.package?.name ?? resolvedNode.name ?? locationToId(location),
      private: resolvedNode.package?.private ?? false,
      source: "installed",
      specifier: null,
      version: resolvedNode.package?.version ?? null,
    });
  }

  for (const node of inventory) {
    const resolvedNode = resolveTargetNode(node);
    addInstalledEdges(graph, cwd, resolvedNode);
  }

  return finalizeResolvedGraph(graph, cwd, "installed");
}

function addInstalledEdges(graph: MutableGraphShape, cwd: string, node: ArboristNodeLike): void {
  const fromLocation = getNodeLocation(cwd, node);
  if (fromLocation === null) {
    return;
  }

  const fromId = locationToId(fromLocation);
  if (!graph.nodes.some((graphNode) => graphNode.id === fromId)) {
    return;
  }

  for (const edge of node.edgesOut?.values() ?? []) {
    const targetNode = resolveTargetNode(edge.to);
    const targetLocation = getNodeLocation(cwd, targetNode);
    if (targetLocation === null) {
      continue;
    }

    const toId = locationToId(targetLocation);
    if (!graph.nodes.some((graphNode) => graphNode.id === toId)) {
      continue;
    }

    graph.edges.push({
      from: fromId,
      specifier: edge.spec ?? null,
      to: toId,
      type: mapInstalledDependencyType(edge.type),
    });
  }
}

function resolveTargetNode(node: ArboristNodeLike | null | undefined): ArboristNodeLike {
  if (!node) {
    return {};
  }

  if (node.isLink && node.target) {
    return resolveTargetNode(node.target);
  }

  return node;
}

function getNodeLocation(cwd: string, node: ArboristNodeLike): string | null {
  if (node.location !== undefined) {
    return node.location;
  }

  if (!node.path) {
    return null;
  }

  return toRelativePosixPath(cwd, node.path);
}

function mapInstalledDependencyType(type: string | undefined): DependencyType {
  switch (type) {
    case "dev":
      return "dev";
    case "optional":
      return "optional";
    case "peer":
    case "peerOptional":
      return "peer";
    default:
      return "prod";
  }
}
