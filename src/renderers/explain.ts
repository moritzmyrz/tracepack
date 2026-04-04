import { formatInvestigationNode } from "../core/investigation-utils.js";
import type { ExplainPath, ExplainReport, InvestigationScope } from "../core/types.js";

export function formatExplainReport(report: ExplainReport): string {
  const lines = [`Tracepack explain for "${report.packageName}" (${report.meta.source})`];

  lines.push(`Scope: ${formatScope(report.meta.scope)}`);
  lines.push("");
  lines.push("Package summary");
  lines.push(`- matches: ${report.matches.length}`);
  lines.push(
    `- versions: ${report.versions.map((version) => formatVersionSummary(version.version, version.occurrenceCount)).join(", ")}`
  );
  lines.push(
    `- duplicate status: ${report.duplicate ? "multiple versions found" : "single version"}`
  );
  lines.push(
    `- dependency edge types: ${report.edgeTypes.length > 0 ? report.edgeTypes.join(", ") : "unknown"}`
  );
  lines.push(`- reverse paths shown: ${report.pathCount}${report.meta.truncated ? "+" : ""}`);

  lines.push("");
  lines.push("Introduced by");
  if (report.introducedBy.length === 0) {
    lines.push("- (no roots discovered)");
  } else {
    for (const root of report.introducedBy) {
      lines.push(
        `- ${formatRootSummary(root.name, root.version, root.kind, root.location, root.pathCount)}`
      );
    }
  }

  lines.push("");
  lines.push("Reverse paths");
  if (report.paths.length === 0) {
    lines.push("- (no reverse paths found)");
  } else {
    report.paths.forEach((path, index) => {
      lines.push(`${index + 1}. ${formatExplainPath(path)}`);
    });
  }

  lines.push("");
  lines.push("Matches");
  for (const match of report.matches) {
    const label = formatInvestigationNode({
      kind: match.kind,
      location: match.location,
      name: match.name,
      specifier: null,
      version: match.version,
    });
    const introducedBy =
      match.introducedBy.length > 0
        ? match.introducedBy.map((root) => root.name).join(", ")
        : "no roots discovered";
    lines.push(
      `- ${label} at ${match.location || "."} (${match.pathCount} path${match.pathCount === 1 ? "" : "s"}; introduced by ${introducedBy})`
    );
  }

  if (report.meta.truncated) {
    lines.push("");
    lines.push(
      `Reverse paths truncated at ${report.meta.maxPaths}. Re-run with --max-paths for more detail.`
    );
  }

  if (report.meta.warnings.length > 0) {
    lines.push("");
    lines.push("Warnings");
    for (const warning of report.meta.warnings) {
      lines.push(`- ${warning}`);
    }
  }

  return lines.join("\n");
}

export function explainReportToJson(report: ExplainReport): string {
  return JSON.stringify(report, null, 2);
}

function formatExplainPath(path: ExplainPath): string {
  return path.steps
    .map((step, index) => {
      const label = formatInvestigationNode({
        kind: step.kind,
        location: step.location,
        name: step.name,
        specifier: null,
        version: step.version,
      });

      if (index === 0) {
        return label;
      }

      const edge = step.edgeType
        ? `${step.edgeType}${step.edgeSpecifier ? `:${step.edgeSpecifier}` : ""}`
        : "unknown";
      return `--${edge}--> ${label}`;
    })
    .join(" ");
}

function formatRootSummary(
  name: string,
  version: string | null,
  kind: string,
  location: string,
  pathCount: number
): string {
  const versionLabel = version ? `@${version}` : "";
  const kindLabel =
    kind === "workspace" ? ` [workspace:${location || "."}]` : kind === "root" ? " [root]" : "";
  return `${name}${versionLabel}${kindLabel} (${pathCount} path${pathCount === 1 ? "" : "s"})`;
}

function formatVersionSummary(version: string | null, occurrenceCount: number): string {
  return `${version ?? "<unknown>"} (${occurrenceCount})`;
}

function formatScope(scope: InvestigationScope): string {
  if (scope.kind === "workspace") {
    return `workspace ${scope.workspace.name} (${scope.workspace.location})`;
  }

  return "whole repo";
}
