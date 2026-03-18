export { buildGraph } from "./core/build-graph.js";
export { findDuplicates } from "./core/duplicates.js";
export { findReversePaths } from "./core/reverse-paths.js";
export { toAscii } from "./renderers/ascii.js";
export { toDot } from "./renderers/dot.js";
export {
  createDuplicateJsonReport,
  createGraphJsonReport,
  TRACEPACK_JSON_SCHEMA_VERSION,
  toJson,
} from "./renderers/json.js";

export type {
  BuildGraphOptions,
  DuplicateOccurrence,
  DependencyType,
  DuplicateGroup,
  DuplicateVersionGroup,
  FindDuplicatesOptions,
  FindReversePathsOptions,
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
} from "./core/types.js";
