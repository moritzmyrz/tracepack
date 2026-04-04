import { describe, expect, it } from "vitest";
import { runCli } from "../src/cli/run.js";
import { createMemoryRuntime, fixturePath, normalizeFixtureOutput } from "./helpers.js";

describe("CLI", () => {
  it("prints the default ASCII graph", async () => {
    const cwd = fixturePath("lockfile-basic");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli([], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints JSON output", async () => {
    const cwd = fixturePath("lockfile-basic");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--json"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints DOT output", async () => {
    const cwd = fixturePath("lockfile-basic");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--dot"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints reverse traces for packages with multiple matches", async () => {
    const cwd = fixturePath("lockfile-duplicates");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--reverse", "shared"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints explain reports for simple repos", async () => {
    const cwd = fixturePath("lockfile-basic");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["explain", "js-tokens"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints explain reports when multiple reverse paths exist", async () => {
    const cwd = fixturePath("lockfile-hoisted-multipath");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["explain", "shared"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints explain JSON output", async () => {
    const cwd = fixturePath("lockfile-hoisted-multipath");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["explain", "shared", "--json"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints helpful explain errors when a package is missing", async () => {
    const cwd = fixturePath("lockfile-basic");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["explain", "esbuild"], memory.runtime);

    expect(exitCode).toBe(1);
    expect(normalizeFixtureOutput(memory.readStderr(), cwd)).toMatchSnapshot();
  });

  it("supports workspace-scoped explain output", async () => {
    const cwd = fixturePath("workspace-duplicates-lockfile");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["explain", "shared", "--workspace", "web"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("supports workspace-scoped graph output", async () => {
    const cwd = fixturePath("workspace-duplicates-lockfile");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--workspace", "web", "--json"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints duplicate reports and returns a CI-friendly exit code", async () => {
    const cwd = fixturePath("lockfile-duplicates");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--check-duplicates"], memory.runtime);

    expect(exitCode).toBe(2);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints stable duplicate JSON reports", async () => {
    const cwd = fixturePath("lockfile-duplicates");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--duplicates", "--json"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("supports workspace-scoped duplicate reports", async () => {
    const cwd = fixturePath("workspace-duplicates-lockfile");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--duplicates", "--workspace", "web"], memory.runtime);

    expect(exitCode).toBe(0);
    expect(normalizeFixtureOutput(memory.readStdout(), cwd)).toMatchSnapshot();
  });

  it("prints helpful errors when a workspace does not exist", async () => {
    const cwd = fixturePath("workspace-duplicates-lockfile");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--workspace", "mobile", "--json"], memory.runtime);

    expect(exitCode).toBe(1);
    expect(normalizeFixtureOutput(memory.readStderr(), cwd)).toMatchSnapshot();
  });

  it("prints helpful not-found-style errors when a package is omitted by filters", async () => {
    const cwd = fixturePath("lockfile-omit-dev");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--reverse", "shared", "--omit", "dev"], memory.runtime);

    expect(exitCode).toBe(1);
    expect(normalizeFixtureOutput(memory.readStderr(), cwd)).toMatchSnapshot();
  });

  it("prints helpful runtime errors", async () => {
    const cwd = fixturePath("lockfile-v1");
    const memory = createMemoryRuntime(cwd);

    const exitCode = await runCli(["--source", "lockfile"], memory.runtime);

    expect(exitCode).toBe(1);
    expect(normalizeFixtureOutput(memory.readStderr(), cwd)).toMatchSnapshot();
  });
});
