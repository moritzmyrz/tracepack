# Tracepack Architecture

Tracepack is organized around one core idea: investigation features should not be tightly
coupled to how npm data is discovered or how output is rendered.

## Design Decisions

### One normalized graph model

All input modes normalize into the same graph shape:

- `nodes` describe packages or declared dependencies
- `edges` describe dependency relationships and metadata
- `roots` identify project-owned entry points
- `meta` captures source information, scope, warnings, and cycle analysis

That keeps duplicate detection, reverse tracing, and renderers independent from the resolver
that produced the graph.

### Resolvers are npm-first, not ecosystem-generic

Tracepack v0.1.x is intentionally npm-first:

- Lockfile mode uses `package-lock.json` v2/v3 for deterministic graphs
- Installed mode uses Arborist to inspect the actual installed tree
- Manifest mode provides a declared-dependency fallback when no lockfile or install is present

The resolver boundary is designed so future backends can be added without changing the graph
model or renderer API, but Tracepack does not dilute v0.1.x by chasing every package manager.

### Workspace scoping is a graph transformation

Workspace-aware investigation is implemented as a reusable graph-scoping step. Resolvers still
return the full normalized graph for the repo. Investigation features can then operate on either:

- the full repo graph
- a workspace-scoped subgraph rooted at one workspace package

This keeps workspace logic isolated instead of smearing workspace conditionals through reverse
tracing, duplicate detection, and renderers.

### Investigation is separate from rendering

Investigation behavior such as explain reports, duplicate diagnostics, reverse tracing, cycle
analysis, focus, and edge omission lives in the core layer. Renderers consume graph views or
investigation reports and are kept intentionally thin.

This separation makes the code easier to test and helps the library API stay composable.

### The CLI is an adapter, not the product core

The CLI parses flags, chooses output mode, and turns errors into user-facing messages. The
dependency investigation logic lives in the library so the same functionality is available to
editor tooling, scripts, and CI integrations.
