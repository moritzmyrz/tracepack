# Tracepack v0.1.0 Release Plan

## Release Goal

Publish a polished first release that establishes Tracepack as a credible npm-first dependency
investigation tool.

## Checklist

1. Validate fixture coverage for lockfile, installed, and manifest modes.
2. Run `npm run lint`.
3. Run `npm run typecheck`.
4. Run `npm test`.
5. Run `npm run build`.
6. Run `npm run pack:check`.
7. Review the README examples against actual CLI output.
8. Verify `npm pack --dry-run` includes only intended files.
9. Tag and publish `v0.1.0`.
