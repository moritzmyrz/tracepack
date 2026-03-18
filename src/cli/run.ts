import path from "node:path";
import { parseArgs } from "node:util";
import { buildGraph } from "../core/build-graph.js";
import { findDuplicates } from "../core/duplicates.js";
import { buildNodeMap } from "../core/graph-utils.js";
import type { DependencyType, RenderOptions, TracepackSource } from "../core/types.js";
import { toAscii } from "../renderers/ascii.js";
import { toDot } from "../renderers/dot.js";
import { createDuplicateJsonReport, toJson } from "../renderers/json.js";
import { TracepackError } from "../utils/errors.js";
import { compareStrings, uniqueSorted } from "../utils/sort.js";
import { TRACEPACK_VERSION } from "../version.js";
import { formatHelp } from "./help.js";

const DUPLICATE_PATH_LIMIT = 4;

export interface CliRuntime {
  cwd: () => string;
  stderr: (output: string) => void;
  stdout: (output: string) => void;
}

export async function runCli(
  argv: string[],
  runtime: CliRuntime = {
    cwd: () => process.cwd(),
    stderr: (output) => process.stderr.write(output),
    stdout: (output) => process.stdout.write(output),
  }
): Promise<number> {
  try {
    const options = parseCliArguments(argv);

    if (options.help) {
      runtime.stdout(`${formatHelp()}\n`);
      return 0;
    }

    if (options.version) {
      runtime.stdout(`${TRACEPACK_VERSION}\n`);
      return 0;
    }

    const cwd = path.resolve(options.cwd ?? runtime.cwd());
    const graph = await buildGraph({
      cwd,
      source: options.source,
    });
    const duplicates = findDuplicates(graph, {
      pathLimitPerOccurrence: DUPLICATE_PATH_LIMIT,
    });

    if ((options.duplicates || options.checkDuplicates) && options.dot) {
      throw new TracepackError(
        "TRACEPACK_USAGE",
        "Duplicate reports are text or JSON outputs. --dot cannot be combined with --duplicates or --check-duplicates."
      );
    }

    if ((options.duplicates || options.checkDuplicates) && (options.focus || options.reverse)) {
      throw new TracepackError(
        "TRACEPACK_USAGE",
        "Duplicate reports do not combine with --focus or --reverse in v0.1.0."
      );
    }

    if (options.duplicates || options.checkDuplicates) {
      const duplicateOutput = options.json
        ? JSON.stringify(
            createDuplicateJsonReport(graph, duplicates, DUPLICATE_PATH_LIMIT),
            null,
            2
          )
        : formatDuplicateReport(graph, duplicates);
      runtime.stdout(`${duplicateOutput}\n`);

      if (options.checkDuplicates && duplicates.length > 0) {
        return 2;
      }

      return 0;
    }

    const renderOptions: RenderOptions = {
      focus: options.focus,
      maxDepth: options.maxDepth,
      omit: options.omit,
      reverse: options.reverse,
    };

    const output = options.dot
      ? toDot(graph, renderOptions)
      : options.json
        ? toJson(graph, renderOptions)
        : toAscii(graph, renderOptions);

    runtime.stdout(`${output}\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    runtime.stderr(`Tracepack error: ${message}\n`);
    return 1;
  }
}

interface ParsedCliOptions {
  checkDuplicates: boolean;
  cwd?: string | undefined;
  dot: boolean;
  duplicates: boolean;
  focus?: string | undefined;
  help: boolean;
  json: boolean;
  maxDepth?: number | undefined;
  omit: DependencyType[];
  reverse?: string | undefined;
  source: TracepackSource;
  version: boolean;
}

function parseCliArguments(argv: string[]): ParsedCliOptions {
  const { values } = parseArgs({
    allowPositionals: false,
    args: argv,
    options: {
      "check-duplicates": {
        type: "boolean",
      },
      cwd: {
        type: "string",
      },
      dot: {
        type: "boolean",
      },
      duplicates: {
        type: "boolean",
      },
      focus: {
        type: "string",
      },
      help: {
        short: "h",
        type: "boolean",
      },
      json: {
        type: "boolean",
      },
      "max-depth": {
        type: "string",
      },
      omit: {
        multiple: true,
        type: "string",
      },
      reverse: {
        type: "string",
      },
      source: {
        type: "string",
      },
      version: {
        short: "v",
        type: "boolean",
      },
    },
    strict: true,
  });

  if (values.json && values.dot) {
    throw new TracepackError("TRACEPACK_USAGE", "Choose either --json or --dot, not both.");
  }

  if (values.focus && values.reverse) {
    throw new TracepackError("TRACEPACK_USAGE", "Choose either --focus or --reverse, not both.");
  }

  const source = parseSource(values.source);

  return {
    checkDuplicates: values["check-duplicates"] ?? false,
    cwd: values.cwd,
    dot: values.dot ?? false,
    duplicates: values.duplicates ?? false,
    focus: values.focus,
    help: values.help ?? false,
    json: values.json ?? false,
    maxDepth: parseMaxDepth(values["max-depth"]),
    omit: parseOmit(values.omit ?? []),
    reverse: values.reverse,
    source,
    version: values.version ?? false,
  };
}

function parseSource(source: string | undefined): TracepackSource {
  if (!source) {
    return "auto";
  }

  if (
    source === "auto" ||
    source === "installed" ||
    source === "lockfile" ||
    source === "manifest"
  ) {
    return source;
  }

  throw new TracepackError(
    "TRACEPACK_USAGE",
    `Unsupported source "${source}". Expected auto, lockfile, installed, or manifest.`
  );
}

function parseMaxDepth(rawValue: string | undefined): number | undefined {
  if (rawValue === undefined) {
    return undefined;
  }

  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new TracepackError(
      "TRACEPACK_USAGE",
      `Invalid --max-depth value "${rawValue}". Expected a non-negative integer.`
    );
  }

  return parsed;
}

function parseOmit(values: string[]): DependencyType[] {
  if (values.length === 0) {
    return [];
  }

  const omitValues = values
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);

  for (const omitValue of omitValues) {
    if (omitValue !== "dev" && omitValue !== "peer" && omitValue !== "optional") {
      throw new TracepackError(
        "TRACEPACK_USAGE",
        `Unsupported omit value "${omitValue}". Expected dev, peer, or optional.`
      );
    }
  }

  return uniqueSorted(omitValues) as DependencyType[];
}

function formatDuplicateReport(
  graph: Awaited<ReturnType<typeof buildGraph>>,
  duplicates: ReturnType<typeof findDuplicates>
): string {
  if (duplicates.length === 0) {
    return "No duplicate versions found.";
  }

  const nodeMap = buildNodeMap(graph);
  const lines = ["Duplicate versions"];

  for (const duplicate of [...duplicates].sort((left, right) =>
    compareStrings(left.name, right.name)
  )) {
    lines.push("");
    lines.push(
      `- ${duplicate.name} (${duplicate.versionCount} version${duplicate.versionCount === 1 ? "" : "s"}, ${duplicate.occurrenceCount} install${duplicate.occurrenceCount === 1 ? "" : "s"})`
    );

    for (const version of duplicate.versions) {
      lines.push(
        `  - ${version.version} (${version.occurrences.length} install${version.occurrences.length === 1 ? "" : "s"})`
      );

      for (const occurrence of version.occurrences) {
        lines.push(`    - at ${occurrence.location || "."}`);

        if (occurrence.parentNodeIds.length > 0) {
          lines.push(
            `      parents: ${occurrence.parentNodeIds
              .map((parentNodeId) => formatNodeLabel(nodeMap.get(parentNodeId)))
              .join(", ")}`
          );
        }

        if (occurrence.paths.length === 0) {
          lines.push("      via: (no root path found)");
          continue;
        }

        occurrence.paths.forEach((pathNodeIds, index) => {
          const prefix = index === 0 ? "via" : "via alt";
          lines.push(`      ${prefix}: ${formatPath(pathNodeIds, nodeMap)}`);
        });
      }
    }
  }

  return lines.join("\n");
}

function formatPath(nodeIds: string[], nodeMap: ReturnType<typeof buildNodeMap>): string {
  return nodeIds.map((nodeId) => formatNodeLabel(nodeMap.get(nodeId))).join(" > ");
}

function formatNodeLabel(
  node: ReturnType<typeof buildNodeMap> extends Map<string, infer Node> ? Node | undefined : never
): string {
  if (!node) {
    return "(unknown)";
  }

  const versionOrSpecifier = node.version ?? node.specifier;
  const baseLabel = versionOrSpecifier ? `${node.name}@${versionOrSpecifier}` : node.name;

  if (node.kind === "root") {
    return `${baseLabel} [root]`;
  }

  if (node.kind === "workspace") {
    return `${baseLabel} [workspace:${node.location || "."}]`;
  }

  if (node.kind === "declared") {
    return `${baseLabel} [declared]`;
  }

  return baseLabel;
}
