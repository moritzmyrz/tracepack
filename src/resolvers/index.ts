import path from "node:path";
import type { ResolvedTracepackSource, TracepackGraph, TracepackSource } from "../core/types.js";
import { TracepackError } from "../utils/errors.js";
import { pathExists } from "../utils/fs.js";
import { resolveInstalledGraph } from "./installed.js";
import { resolveLockfileGraph } from "./lockfile.js";
import { resolveManifestGraph } from "./manifest.js";

export async function resolveGraphFromSource(
  cwd: string,
  source: TracepackSource
): Promise<TracepackGraph> {
  const resolvedSource = source === "auto" ? await detectSource(cwd) : source;

  switch (resolvedSource) {
    case "lockfile":
      return resolveLockfileGraph(cwd);
    case "installed":
      return resolveInstalledGraph(cwd);
    case "manifest":
      return resolveManifestGraph(cwd);
    default:
      throw new TracepackError("TRACEPACK_USAGE", `Unsupported source mode "${resolvedSource}".`);
  }
}

async function detectSource(cwd: string): Promise<ResolvedTracepackSource> {
  if (await pathExists(path.join(cwd, "package-lock.json"))) {
    return "lockfile";
  }

  if (await pathExists(path.join(cwd, "node_modules"))) {
    return "installed";
  }

  if (await pathExists(path.join(cwd, "package.json"))) {
    return "manifest";
  }

  throw new TracepackError(
    "TRACEPACK_NO_SOURCE",
    `Could not detect an npm project source in ${cwd}. Expected package-lock.json, node_modules, or package.json.`
  );
}
