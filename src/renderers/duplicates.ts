import { formatInvestigationNode } from "../core/investigation-utils.js";
import type { DuplicateReport, ExplainPath, InvestigationScope } from "../core/types.js";

export function formatDuplicateReport(report: DuplicateReport): string {
  if (report.packages.length === 0) {
    return `No duplicate versions found (${formatScope(report.meta.scope)}).`;
  }

  const lines = ["Duplicate versions", `Scope: ${formatScope(report.meta.scope)}`];

  for (const duplicatePackage of report.packages) {
    lines.push("");
    lines.push(
      `- ${duplicatePackage.name} (${duplicatePackage.versionCount} version${duplicatePackage.versionCount === 1 ? "" : "s"}, ${duplicatePackage.totalOccurrences} occurrence${duplicatePackage.totalOccurrences === 1 ? "" : "s"})`
    );

    for (const version of duplicatePackage.versions) {
      lines.push(
        `  - ${version.version} (${version.occurrenceCount} occurrence${version.occurrenceCount === 1 ? "" : "s"})`
      );

      if (version.introducedBy.length > 0) {
        lines.push(
          `    introduced by: ${version.introducedBy
            .map(
              (root) =>
                `${root.name}${root.version ? `@${root.version}` : ""}${root.kind === "workspace" ? ` [workspace:${root.location || "."}]` : root.kind === "root" ? " [root]" : ""}`
            )
            .join(", ")}`
        );
      }

      if (version.representativePaths.length === 0) {
        lines.push("    representative path: (no root path found)");
        continue;
      }

      version.representativePaths.forEach((path, index) => {
        const prefix = index === 0 ? "representative path" : "alt path";
        lines.push(`    ${prefix}: ${formatExplainPath(path)}`);
      });
    }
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

export function duplicateReportToJson(report: DuplicateReport): string {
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

function formatScope(scope: InvestigationScope): string {
  if (scope.kind === "workspace") {
    return `workspace ${scope.workspace.name} (${scope.workspace.location})`;
  }

  return "whole repo";
}
