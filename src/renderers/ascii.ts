import { findDuplicates } from "../core/duplicates.js";
import { buildNodeMap, buildOutgoingEdgeMap } from "../core/graph-utils.js";
import type {
  RenderOptions,
  TracepackGraph,
  TracepackGraphView,
  TracepackNode,
} from "../core/types.js";
import { createGraphView } from "../core/view.js";
import { compareStrings } from "../utils/sort.js";

export function toAscii(graph: TracepackGraph, options: RenderOptions = {}): string {
  const view = createGraphView(graph, {
    ...options,
    reversePathLimit: options.reversePathLimit ?? 40,
  });
  const lines: string[] = [];
  const nodeMap = buildNodeMap(view);
  const outgoing = buildOutgoingEdgeMap(view);
  const duplicateNames = new Set(findDuplicates(view).map((group) => group.name));

  lines.push(formatHeader(view));
  const selectionSummary = formatSelectionSummary(view);
  if (selectionSummary) {
    lines.push(selectionSummary);
  }
  lines.push("");

  if (view.roots.length === 0) {
    lines.push("(no dependency roots found)");
  } else {
    const expanded = new Set<string>();
    const roots = [...view.roots].sort(compareStrings);

    roots.forEach((rootId, index) => {
      renderTree({
        depthPrefix: "",
        duplicateNames,
        expanded,
        isLast: index === roots.length - 1,
        lines,
        nodeId: rootId,
        nodeMap,
        outgoing,
        parentPath: new Set<string>(),
        showConnector: false,
      });
    });
  }

  const duplicates = findDuplicates(view);
  if (duplicates.length > 0) {
    lines.push("");
    lines.push("Duplicate versions");
    for (const duplicate of duplicates) {
      const versions = duplicate.versions
        .map((version) => `${version.version} (${version.nodeIds.length})`)
        .join(", ");
      lines.push(`- ${duplicate.name}: ${versions}`);
    }
  }

  if (view.meta.truncatedReversePaths) {
    lines.push("");
    lines.push(
      `Reverse paths truncated: showing the first ${view.meta.truncatedReversePaths.shown} paths.`
    );
  }

  if (view.meta.warnings.length > 0) {
    lines.push("");
    lines.push("Warnings");
    for (const warning of view.meta.warnings) {
      lines.push(`- ${warning}`);
    }
  }

  return lines.join("\n");
}

function formatHeader(view: TracepackGraphView): string {
  const scopeSuffix =
    view.meta.scope.kind === "workspace" ? `, workspace: ${view.meta.scope.workspace.name}` : "";

  if (view.meta.reverse) {
    return `Tracepack reverse view for "${view.meta.reverse}" (${view.meta.source}${scopeSuffix})`;
  }

  if (view.meta.focus) {
    return `Tracepack focus view for "${view.meta.focus}" (${view.meta.source}${scopeSuffix})`;
  }

  if (view.meta.omittedTypes.length > 0) {
    return `Tracepack graph (${view.meta.source}${scopeSuffix}, omit: ${view.meta.omittedTypes.join(", ")})`;
  }

  return `Tracepack graph (${view.meta.source}${scopeSuffix})`;
}

function formatSelectionSummary(view: TracepackGraphView): string | null {
  const summary = view.meta.selectionSummary;
  if (!summary || (!view.meta.focus && !view.meta.reverse)) {
    return null;
  }

  const details = [`matches: ${summary.matchCount}`];
  if (summary.matchedVersions.length > 0) {
    details.push(`versions: ${summary.matchedVersions.join(", ")}`);
  }
  if (view.meta.reverse && view.meta.displayedReversePathCount !== undefined) {
    const suffix = view.meta.truncatedReversePaths?.hasMore ? "+" : "";
    details.push(`paths: ${view.meta.displayedReversePathCount}${suffix}`);
  }
  if (summary.omittedMatchCount > 0) {
    details.push(`omitted by filters: ${summary.omittedMatchCount}`);
  }

  return details.join(" | ");
}

interface RenderTreeOptions {
  depthPrefix: string;
  duplicateNames: Set<string>;
  expanded: Set<string>;
  isLast: boolean;
  lines: string[];
  nodeId: string;
  nodeMap: Map<string, TracepackNode>;
  outgoing: ReturnType<typeof buildOutgoingEdgeMap>;
  parentPath: Set<string>;
  showConnector: boolean;
}

function renderTree(options: RenderTreeOptions): void {
  const node = options.nodeMap.get(options.nodeId);
  if (!node) {
    return;
  }

  const connector = options.showConnector ? (options.isLast ? "└─ " : "├─ ") : "";
  options.lines.push(
    `${options.depthPrefix}${connector}${formatNodeLabel(node, options.duplicateNames)}`
  );

  const nextPrefix =
    options.depthPrefix + (options.showConnector ? (options.isLast ? "   " : "│  ") : "");
  const nextPath = new Set(options.parentPath);
  nextPath.add(node.id);
  options.expanded.add(node.id);

  const children = [...(options.outgoing.get(node.id) ?? [])].sort((left, right) => {
    const leftNode = options.nodeMap.get(left.to);
    const rightNode = options.nodeMap.get(right.to);
    return (
      compareStrings(left.type, right.type) ||
      compareStrings(leftNode?.name ?? left.to, rightNode?.name ?? right.to) ||
      compareStrings(leftNode?.version ?? "", rightNode?.version ?? "")
    );
  });

  children.forEach((edge, index) => {
    const child = options.nodeMap.get(edge.to);
    if (!child) {
      return;
    }

    const childConnector = index === children.length - 1 ? "└─ " : "├─ ";
    if (nextPath.has(child.id)) {
      options.lines.push(
        `${nextPrefix}${childConnector}${formatNodeLabel(child, options.duplicateNames)} [cycle]`
      );
      return;
    }

    if (options.expanded.has(child.id)) {
      options.lines.push(
        `${nextPrefix}${childConnector}${formatNodeLabel(child, options.duplicateNames)} [seen]`
      );
      return;
    }

    renderTree({
      depthPrefix: nextPrefix,
      duplicateNames: options.duplicateNames,
      expanded: options.expanded,
      isLast: index === children.length - 1,
      lines: options.lines,
      nodeId: child.id,
      nodeMap: options.nodeMap,
      outgoing: options.outgoing,
      parentPath: nextPath,
      showConnector: true,
    });
  });
}

function formatNodeLabel(node: TracepackNode, duplicateNames: Set<string>): string {
  const versionOrSpecifier = node.version ?? node.specifier;
  const baseLabel = versionOrSpecifier ? `${node.name}@${versionOrSpecifier}` : node.name;
  const annotations: string[] = [];

  if (node.kind === "root") {
    annotations.push("root");
  } else if (node.kind === "workspace") {
    annotations.push(`workspace:${node.location || "."}`);
  } else if (node.kind === "declared") {
    annotations.push("declared");
  }

  if (duplicateNames.has(node.name)) {
    annotations.push("duplicate versions");
  }

  return annotations.length > 0 ? `${baseLabel} [${annotations.join(", ")}]` : baseLabel;
}
