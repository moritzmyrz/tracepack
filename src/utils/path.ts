import path from "node:path";

export function normalizeLocation(location: string): string {
  if (location === "." || location === "") {
    return "";
  }

  const normalized = path.posix.normalize(location.replaceAll("\\", "/"));
  const withoutRelativePrefix = normalized === "." ? "" : normalized.replace(/^\.\/+/, "");
  return withoutRelativePrefix.replace(/\/+$/, "");
}

export function locationToId(location: string): string {
  return normalizeLocation(location) || ".";
}

export function idToLocation(id: string): string {
  return id === "." ? "" : normalizeLocation(id);
}

export function toRelativePosixPath(cwd: string, targetPath: string): string {
  return normalizeLocation(path.relative(cwd, targetPath));
}

export function inferPackageNameFromLocation(location: string, fallback: string): string {
  if (!location) {
    return fallback;
  }

  const segments = normalizeLocation(location).split("/");
  const lastNodeModulesIndex = segments.lastIndexOf("node_modules");

  if (lastNodeModulesIndex >= 0) {
    const scopedName = segments.slice(lastNodeModulesIndex + 1);
    if (scopedName.length >= 2 && scopedName[0]?.startsWith("@")) {
      return `${scopedName[0]}/${scopedName[1]}`;
    }
    return scopedName[0] ?? fallback;
  }

  return segments.at(-1) ?? fallback;
}

export function isExternalPackageLocation(location: string): boolean {
  return normalizeLocation(location).split("/").includes("node_modules");
}

export function joinNodeModulesPath(baseLocation: string, packageName: string): string {
  return normalizeLocation(
    path.posix.join(baseLocation, "node_modules", ...packageName.split("/"))
  );
}

export function dirnameLocation(location: string): string {
  const normalized = normalizeLocation(location);
  if (!normalized) {
    return "";
  }

  const dirname = path.posix.dirname(normalized);
  return dirname === "." ? "" : dirname;
}
