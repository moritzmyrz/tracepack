import path from "node:path";
import { parseArgs } from "node:util";
import { buildGraph } from "../core/build-graph.js";
import { createDuplicateReport } from "../core/duplicate-report.js";
import { explainPackage } from "../core/explain.js";
import type { DependencyType, RenderOptions, TracepackSource } from "../core/types.js";
import { toAscii } from "../renderers/ascii.js";
import { toDot } from "../renderers/dot.js";
import { formatDuplicateReport as formatDuplicateReportText } from "../renderers/duplicates.js";
import { duplicateReportToJson } from "../renderers/duplicates.js";
import { explainReportToJson, formatExplainReport } from "../renderers/explain.js";
import { toJson } from "../renderers/json.js";
import { TracepackError } from "../utils/errors.js";
import { uniqueSorted } from "../utils/sort.js";
import { TRACEPACK_VERSION } from "../version.js";
import { formatHelp } from "./help.js";

const DEFAULT_DUPLICATE_PATH_LIMIT = 2;
const DEFAULT_EXPLAIN_MAX_PATHS = 20;

export interface CliRuntime {
  cwd: () => string;
  stderr: (output: string) => void;
  stdout: (output: string) => void;
}

type CliMode = "duplicates" | "explain" | "graph";

interface ParsedCliOptions {
  checkDuplicates: boolean;
  cwd?: string | undefined;
  dot: boolean;
  duplicates: boolean;
  focus?: string | undefined;
  help: boolean;
  json: boolean;
  maxDepth?: number | undefined;
  maxPaths?: number | undefined;
  mode: CliMode;
  omit: DependencyType[];
  reverse?: string | undefined;
  source: TracepackSource;
  version: boolean;
  workspace?: string | undefined;
  explainPackage?: string | undefined;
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
      workspace: options.workspace,
    });

    if (options.mode === "explain") {
      const report = explainPackage(graph, options.explainPackage ?? "", {
        maxPaths: options.maxPaths ?? DEFAULT_EXPLAIN_MAX_PATHS,
      });
      runtime.stdout(
        `${options.json ? explainReportToJson(report) : formatExplainReport(report)}\n`
      );
      return 0;
    }

    if (options.mode === "duplicates") {
      const report = createDuplicateReport(graph, {
        pathLimitPerVersion: DEFAULT_DUPLICATE_PATH_LIMIT,
      });
      runtime.stdout(
        `${options.json ? duplicateReportToJson(report) : formatDuplicateReportText(report)}\n`
      );

      if (options.checkDuplicates && report.packages.length > 0) {
        return 2;
      }

      return 0;
    }

    const renderOptions: RenderOptions = {
      focus: options.focus,
      maxDepth: options.maxDepth,
      omit: options.omit,
      reverse: options.reverse,
      reversePathLimit: options.maxPaths,
      workspace: options.workspace,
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

function parseCliArguments(argv: string[]): ParsedCliOptions {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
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
      "max-paths": {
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
      workspace: {
        type: "string",
      },
    },
    strict: true,
  });

  const explainPackage = parseExplainPositionals(positionals);
  const mode = explainPackage
    ? "explain"
    : values.duplicates || values["check-duplicates"]
      ? "duplicates"
      : "graph";

  if (values.json && values.dot) {
    throw new TracepackError("TRACEPACK_USAGE", "Choose either --json or --dot, not both.");
  }

  if (values.focus && values.reverse) {
    throw new TracepackError("TRACEPACK_USAGE", "Choose either --focus or --reverse, not both.");
  }

  if (mode === "explain") {
    if (values.dot) {
      throw new TracepackError(
        "TRACEPACK_USAGE",
        "Explain reports support text or JSON output. --dot cannot be combined with `tracepack explain`."
      );
    }

    if (values.focus || values.reverse || values.duplicates || values["check-duplicates"]) {
      throw new TracepackError(
        "TRACEPACK_USAGE",
        "`tracepack explain <package>` is a dedicated command and does not combine with --focus, --reverse, or duplicate-report flags."
      );
    }
  }

  if (mode === "duplicates") {
    if (values.dot) {
      throw new TracepackError(
        "TRACEPACK_USAGE",
        "Duplicate reports are text or JSON outputs. --dot cannot be combined with --duplicates or --check-duplicates."
      );
    }

    if (values.focus || values.reverse) {
      throw new TracepackError(
        "TRACEPACK_USAGE",
        "Duplicate reports do not combine with --focus or --reverse."
      );
    }
  }

  const source = parseSource(values.source);

  return {
    checkDuplicates: values["check-duplicates"] ?? false,
    cwd: values.cwd,
    dot: values.dot ?? false,
    duplicates: values.duplicates ?? false,
    explainPackage,
    focus: values.focus,
    help: values.help ?? false,
    json: values.json ?? false,
    maxDepth: parseMaxDepth(values["max-depth"]),
    maxPaths: parseMaxPaths(values["max-paths"]),
    mode,
    omit: parseOmit(values.omit ?? []),
    reverse: values.reverse,
    source,
    version: values.version ?? false,
    workspace: values.workspace,
  };
}

function parseExplainPositionals(positionals: string[]): string | undefined {
  if (positionals.length === 0) {
    return undefined;
  }

  if (positionals[0] !== "explain") {
    throw new TracepackError(
      "TRACEPACK_USAGE",
      `Unsupported positional argument "${positionals[0]}". Did you mean \`tracepack explain <package>\`?`
    );
  }

  if (!positionals[1]) {
    throw new TracepackError("TRACEPACK_USAGE", "Usage: tracepack explain <package> [options]");
  }

  if (positionals.length > 2) {
    throw new TracepackError(
      "TRACEPACK_USAGE",
      `Unexpected extra positional arguments: ${positionals.slice(2).join(", ")}.`
    );
  }

  return positionals[1];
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

function parseMaxPaths(rawValue: string | undefined): number | undefined {
  if (rawValue === undefined) {
    return undefined;
  }

  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new TracepackError(
      "TRACEPACK_USAGE",
      `Invalid --max-paths value "${rawValue}". Expected a positive integer.`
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
