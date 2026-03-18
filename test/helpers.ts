import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CliRuntime } from "../src/cli/run.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function fixturePath(name: string): string {
  return path.join(__dirname, "fixtures", name);
}

export function normalizeFixtureOutput(output: string, cwd: string): string {
  return output.replaceAll(cwd, "<cwd>").replaceAll("\r\n", "\n");
}

export function createMemoryRuntime(cwd: string): {
  readStderr: () => string;
  readStdout: () => string;
  runtime: CliRuntime;
} {
  const stdout: string[] = [];
  const stderr: string[] = [];

  return {
    readStderr: () => stderr.join(""),
    readStdout: () => stdout.join(""),
    runtime: {
      cwd: () => cwd,
      stderr: (output) => {
        stderr.push(output);
      },
      stdout: (output) => {
        stdout.push(output);
      },
    },
  };
}
