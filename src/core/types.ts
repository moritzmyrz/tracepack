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
  cwd?: string;
  source?: TracepackSource;
}

export interface DuplicateVersionGroup {
  nodeIds: string[];
  version: string;
}

export interface DuplicateGroup {
  name: string;
  versions: DuplicateVersionGroup[];
}

export interface FindReversePathsOptions {
  maxPathsPerMatch?: number;
}

export interface ReversePath {
  matchId: string;
  nodeIds: string[];
  packageName: string;
}

export interface RenderOptions {
  focus?: string;
  maxDepth?: number;
  omit?: DependencyType[];
  reverse?: string;
  reversePathLimit?: number;
}

export interface TracepackGraphViewMeta extends TracepackGraphMeta {
  focus?: string;
  omittedTypes: DependencyType[];
  reverse?: string;
  truncatedReversePaths?: {
    shown: number;
    total: number;
  };
}

export interface TracepackGraphView {
  edges: TracepackEdge[];
  meta: TracepackGraphViewMeta;
  nodes: TracepackNode[];
  roots: string[];
}
