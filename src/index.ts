export { buildGraph } from "./core/build-graph.js";
export { createDuplicateReport } from "./core/duplicate-report.js";
export { explainPackage } from "./core/explain.js";
export { findDuplicates } from "./core/duplicates.js";
export { findReversePaths } from "./core/reverse-paths.js";
export { TRACEPACK_REPORT_SCHEMA_VERSION } from "./core/report-schema.js";
export { toAscii } from "./renderers/ascii.js";
export { toDot } from "./renderers/dot.js";
export { duplicateReportToJson, formatDuplicateReport } from "./renderers/duplicates.js";
export { explainReportToJson, formatExplainReport } from "./renderers/explain.js";
export {
  createGraphJsonReport,
  TRACEPACK_JSON_SCHEMA_VERSION,
  toJson,
} from "./renderers/json.js";

export type {
  BuildGraphOptions,
  CreateDuplicateReportOptions,
  DuplicateReport,
  DuplicateReportMeta,
  DuplicateReportPackage,
  DuplicateReportVersion,
  DuplicateOccurrence,
  DependencyType,
  DuplicateGroup,
  DuplicateVersionGroup,
  ExplainMatch,
  ExplainPackageOptions,
  ExplainPath,
  ExplainReport,
  ExplainReportMeta,
  ExplainRootSummary,
  ExplainStep,
  FindDuplicatesOptions,
  FindReversePathsOptions,
  InvestigationScope,
  RenderOptions,
  ResolvedTracepackSource,
  ReversePath,
  SelectionSummary,
  TracepackEdge,
  TracepackGraph,
  TracepackGraphMeta,
  TracepackGraphView,
  TracepackGraphViewMeta,
  TracepackNode,
  TracepackNodeKind,
  TracepackSource,
  WorkspaceSelection,
} from "./core/types.js";
