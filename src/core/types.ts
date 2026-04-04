export type TracepackSource = "auto" | "installed" | "lockfile" | "manifest";
export type ResolvedTracepackSource = Exclude<TracepackSource, "auto">;
export type DependencyType = "dev" | "optional" | "peer" | "prod";
export type TracepackNodeKind = "declared" | "package" | "root" | "workspace";

export interface WorkspaceSelection {
  id: string;
  location: string;
  name: string;
  requested: string;
}

export type InvestigationScope =
  | {
      kind: "repo";
    }
  | {
      kind: "workspace";
      workspace: WorkspaceSelection;
    };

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
  scope: InvestigationScope;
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
  workspace?: string | undefined;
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

export interface ExplainStep {
  edgeSpecifier: string | null;
  edgeType: DependencyType | null;
  id: string;
  kind: TracepackNodeKind;
  location: string;
  name: string;
  version: string | null;
}

export interface ExplainPath {
  matchId: string;
  rootId: string;
  steps: ExplainStep[];
}

export interface ExplainRootSummary {
  id: string;
  kind: TracepackNodeKind;
  location: string;
  name: string;
  pathCount: number;
  version: string | null;
}

export interface ExplainMatch {
  id: string;
  introducedBy: ExplainRootSummary[];
  kind: TracepackNodeKind;
  location: string;
  name: string;
  pathCount: number;
  version: string | null;
}

export interface ExplainReportMeta {
  cwd: string;
  maxPaths: number;
  scope: InvestigationScope;
  source: ResolvedTracepackSource;
  truncated: boolean;
  warnings: string[];
}

export interface ExplainReport {
  duplicate: boolean;
  edgeTypes: DependencyType[];
  introducedBy: ExplainRootSummary[];
  kind: "explain";
  matches: ExplainMatch[];
  meta: ExplainReportMeta;
  packageName: string;
  pathCount: number;
  paths: ExplainPath[];
  schemaVersion: number;
  versions: Array<{
    occurrenceCount: number;
    version: string | null;
  }>;
}

export interface ExplainPackageOptions {
  maxPaths?: number | undefined;
}

export interface DuplicateReportVersion {
  introducedBy: ExplainRootSummary[];
  occurrenceCount: number;
  representativePaths: ExplainPath[];
  version: string;
}

export interface DuplicateReportPackage {
  name: string;
  totalOccurrences: number;
  versionCount: number;
  versions: DuplicateReportVersion[];
}

export interface DuplicateReportMeta {
  cwd: string;
  pathLimitPerVersion: number;
  scope: InvestigationScope;
  source: ResolvedTracepackSource;
  warnings: string[];
}

export interface DuplicateReport {
  kind: "duplicates";
  meta: DuplicateReportMeta;
  packages: DuplicateReportPackage[];
  schemaVersion: number;
}

export interface CreateDuplicateReportOptions {
  pathLimitPerVersion?: number | undefined;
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
  workspace?: string | undefined;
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
