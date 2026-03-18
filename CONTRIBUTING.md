# Contributing to Tracepack

Thanks for considering a contribution. Tracepack aims to be small, dependable, and easy to
reason about, so contributions should preserve that feel.

## What to Work On

- Bugs that affect graph correctness or investigation output
- Improvements to reverse tracing, duplicate detection, or renderer clarity
- Documentation fixes and examples that improve adoption
- Additional npm-focused fixture coverage

Please avoid opening broad implementation PRs that introduce support for multiple package
managers or large configuration systems without prior discussion.

## Development Setup

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Run `npm run build`.
4. Run `npm test`.

## Development Workflow

- Keep the core graph model independent from CLI concerns.
- Prefer pure functions and clear data transforms over clever recursion.
- Add tests for behavior changes, especially around graph normalization and investigation output.
- Keep runtime dependencies intentional and limited.

## Pull Request Checklist

- The change has tests or a clear reason it does not need them
- `npm run lint`, `npm run typecheck`, and `npm test` pass
- Public-facing behavior is reflected in the README or other docs when relevant
- Error messages remain readable in both terminal and CI logs

## Reporting Bugs

When possible, include:

- Node and npm versions
- The Tracepack version
- Whether the issue occurs in lockfile, installed, or manifest mode
- A small reproduction repo or a redacted dependency snippet

## Security Issues

Please do not open public issues for suspected security problems. Follow the reporting guidance
in [SECURITY.md](./SECURITY.md).
