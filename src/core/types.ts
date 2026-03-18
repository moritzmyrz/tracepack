export type TracepackSource = "auto" | "installed" | "lockfile" | "manifest";
export type ResolvedTracepackSource = Exclude<TracepackSource, "auto">;
export type DependencyType = "dev" | "optional" | "peer" | "prod";
export type TracepackNodeKind = "declared" | "package" | "root" | "workspace";

export interface TracepackNode {
  id: string;
  kind: TracepackNodeKind;
  location: string;
  name: string;
  private: boolean;
  source: ResolvedTracepackSource;
  specifier: string | null;
  version: string | null;
}

export interface TracepackEdge {
  from: string;
  specifier: string | null;
  to: string;
  type: DependencyType;
}

export interface TracepackGraphMeta {
  cwd: string;
  cycleNodeIds: string[];
  cycles: string[][];
  source: ResolvedTracepackSource;
  warnings: string[];
}

export interface TracepackGraph {
  edges: TracepackEdge[];
  meta: TracepackGraphMeta;
  nodes: TracepackNode[];
  roots: string[];
}

export interface BuildGraphOptions {
  cwd?: string | undefined;
  source?: TracepackSource | undefined;
}

export interface DuplicateOccurrence {
  location: string;
  nodeId: string;
  parentNodeIds: string[];
  paths: string[][];
}

export interface DuplicateVersionGroup {
  nodeIds: string[];
  occurrences: DuplicateOccurrence[];
  version: string;
}

export interface DuplicateGroup {
  name: string;
  occurrenceCount: number;
  versionCount: number;
  versions: DuplicateVersionGroup[];
}

export interface FindDuplicatesOptions {
  pathLimitPerOccurrence?: number;
}

export interface FindReversePathsOptions {
  maxPaths?: number;
  maxPathsPerMatch?: number;
}

export interface ReversePath {
  matchId: string;
  nodeIds: string[];
  packageName: string;
}

export interface SelectionSummary {
  matchCount: number;
  matchedNodeIds: string[];
  matchedVersions: string[];
  omittedMatchCount: number;
}

export interface RenderOptions {
  focus?: string | undefined;
  maxDepth?: number | undefined;
  omit?: DependencyType[] | undefined;
  reverse?: string | undefined;
  reversePathLimit?: number | undefined;
}

export interface TracepackGraphViewMeta extends TracepackGraphMeta {
  displayedReversePathCount?: number | undefined;
  focus?: string | undefined;
  omittedTypes: DependencyType[];
  reverse?: string | undefined;
  selectionSummary?: SelectionSummary | undefined;
  truncatedReversePaths?:
    | {
        hasMore: boolean;
        shown: number;
        total?: number;
      }
    | undefined;
}

export interface TracepackGraphView {
  edges: TracepackEdge[];
  meta: TracepackGraphViewMeta;
  nodes: TracepackNode[];
  roots: string[];
}
