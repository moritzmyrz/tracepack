import { findDuplicates } from "./duplicates.js";
import {
  createExplainPaths,
  summarizeRootsFromExplainPaths,
  summarizeRootsFromNodePaths,
} from "./investigation-utils.js";
import { TRACEPACK_REPORT_SCHEMA_VERSION } from "./report-schema.js";
import type {
  CreateDuplicateReportOptions,
  DuplicateReport,
  ReversePath,
  TracepackGraph,
} from "./types.js";

const DEFAULT_PATH_LIMIT_PER_VERSION = 2;

export function createDuplicateReport(
  graph: TracepackGraph,
  options: CreateDuplicateReportOptions = {}
): DuplicateReport {
  const pathLimitPerVersion = options.pathLimitPerVersion ?? DEFAULT_PATH_LIMIT_PER_VERSION;
  const duplicates = findDuplicates(graph, {
    pathLimitPerOccurrence: pathLimitPerVersion,
  });

  return {
    kind: "duplicates",
    meta: {
      cwd: graph.meta.cwd,
      pathLimitPerVersion,
      scope: graph.meta.scope,
      source: graph.meta.source,
      warnings: [...graph.meta.warnings],
    },
    packages: duplicates.map((duplicate) => ({
      name: duplicate.name,
      totalOccurrences: duplicate.occurrenceCount,
      versionCount: duplicate.versionCount,
      versions: duplicate.versions.map((version) => {
        const representativeNodePaths = [
          ...new Set(
            version.occurrences.flatMap((occurrence) =>
              occurrence.paths.map((path) => path.join(">"))
            )
          ),
        ]
          .slice(0, pathLimitPerVersion)
          .map((path) => path.split(">"));
        const representativePaths = createExplainPaths(
          graph,
          representativeNodePaths.map(
            (nodeIds) =>
              ({
                matchId: nodeIds.at(-1) ?? "",
                nodeIds,
                packageName: duplicate.name,
              }) satisfies ReversePath
          )
        );

        return {
          introducedBy: summarizeRootsFromNodePaths(
            graph,
            version.occurrences.flatMap((occurrence) => occurrence.paths)
          ),
          occurrenceCount: version.occurrences.length,
          representativePaths,
          version: version.version,
        };
      }),
    })),
    schemaVersion: TRACEPACK_REPORT_SCHEMA_VERSION,
  };
}
