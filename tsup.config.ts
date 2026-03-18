import { defineConfig } from "tsup";

export default defineConfig([
  {
    clean: true,
    dts: true,
    entry: {
      index: "src/index.ts",
    },
    format: ["esm"],
    outDir: "dist",
    sourcemap: true,
    splitting: false,
    target: "node20",
  },
  {
    banner: {
      js: "#!/usr/bin/env node",
    },
    clean: false,
    dts: false,
    entry: {
      cli: "src/cli/bin.ts",
    },
    format: ["esm"],
    outDir: "dist",
    sourcemap: true,
    splitting: false,
    target: "node20",
  },
]);
