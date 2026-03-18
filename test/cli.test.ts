import { describe, expect, it } from "vitest";
import { runCli } from "../src/cli/run.js";
import { createMemoryRuntime, fixturePath } from "./helpers.js";

describe("CLI", () => {
  it("prints the default ASCII graph", async () => {
    const memory = createMemoryRuntime(fixturePath("lockfile-basic"));

    const exitCode = await runCli([], memory.runtime);

    expect(exitCode).toBe(0);
    expect(memory.readStdout()).toContain("Tracepack graph (lockfile)");
    expect(memory.readStdout()).toContain("react@18.3.1");
  });

  it("prints JSON output", async () => {
    const memory = createMemoryRuntime(fixturePath("lockfile-basic"));

    const exitCode = await runCli(["--json"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(JSON.parse(memory.readStdout()).meta.source).toBe("lockfile");
  });

  it("prints DOT output", async () => {
    const memory = createMemoryRuntime(fixturePath("lockfile-basic"));

    const exitCode = await runCli(["--dot"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(memory.readStdout()).toContain("digraph tracepack");
  });

  it("prints reverse traces for a package", async () => {
    const memory = createMemoryRuntime(fixturePath("lockfile-duplicates"));

    const exitCode = await runCli(["--reverse", "shared"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(memory.readStdout()).toContain('Tracepack reverse view for "shared"');
    expect(memory.readStdout()).toContain("shared@1.0.0");
  });

  it("prints duplicate reports and returns a CI-friendly exit code", async () => {
    const memory = createMemoryRuntime(fixturePath("lockfile-duplicates"));

    const exitCode = await runCli(["--check-duplicates"], memory.runtime);

    expect(exitCode).toBe(2);
    expect(memory.readStdout()).toContain("Duplicate versions");
    expect(memory.readStdout()).toContain("shared: 1.0.0 (1), 2.0.0 (1)");
  });

  it("prints helpful runtime errors", async () => {
    const memory = createMemoryRuntime(fixturePath("lockfile-v1"));

    const exitCode = await runCli(["--source", "lockfile"], memory.runtime);

    expect(exitCode).toBe(1);
    expect(memory.readStderr()).toContain("supports package-lock.json v2 and v3");
  });
});
