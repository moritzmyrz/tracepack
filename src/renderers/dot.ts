import { createGraphView } from "../core/view.js";
import type { RenderOptions, TracepackGraph, TracepackNode } from "../core/types.js";
import { escapeDotLabel } from "../utils/text.js";

export function toDot(graph: TracepackGraph, options: RenderOptions = {}): string {
  const view = createGraphView(graph, options);
  const lines = [
    "digraph tracepack {",
    '  rankdir="LR";'
  ];

  for (const node of view.nodes) {
    lines.push(`  "${escapeDotLabel(node.id)}" [${formatNodeAttributes(node)}];`);
  }

  for (const edge of view.edges) {
    const label = edge.specifier ? `${edge.type}: ${edge.specifier}` : edge.type;
    lines.push(
      `  "${escapeDotLabel(edge.from)}" -> "${escapeDotLabel(edge.to)}" [label="${escapeDotLabel(label)}"];`
    );
  }

  lines.push("}");
  return lines.join("\n");
}

function formatNodeAttributes(node: TracepackNode): string {
  const suffix =
    node.kind === "root"
      ? "\\n[root]"
      : node.kind === "workspace"
        ? `\\n[workspace:${escapeDotLabel(node.location || ".")}]`
        : node.kind === "declared"
          ? "\\n[declared]"
          : "";

  const versionOrSpecifier = node.version ?? node.specifier;
  const label = versionOrSpecifier ? `${node.name}@${versionOrSpecifier}` : node.name;
  const shape =
    node.kind === "package" ? "ellipse" : node.kind === "declared" ? "note" : "box";

  return `label="${escapeDotLabel(label)}${suffix}", shape="${shape}"`;
}
