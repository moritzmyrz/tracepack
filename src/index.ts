export { buildGraph } from "./core/build-graph.js";
export { findDuplicates } from "./core/duplicates.js";
export { findReversePaths } from "./core/reverse-paths.js";
export { toAscii } from "./renderers/ascii.js";
export { toDot } from "./renderers/dot.js";
export { toJson } from "./renderers/json.js";

export type {
  BuildGraphOptions,
  DependencyType,
  DuplicateGroup,
  DuplicateVersionGroup,
  FindReversePathsOptions,
  RenderOptions,
  ResolvedTracepackSource,
  ReversePath,
  TracepackEdge,
  TracepackGraph,
  TracepackGraphMeta,
  TracepackGraphView,
  TracepackGraphViewMeta,
  TracepackNode,
  TracepackNodeKind,
  TracepackSource,
} from "./core/types.js";
