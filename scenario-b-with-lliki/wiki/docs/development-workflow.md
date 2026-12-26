# Development Workflow and Commands

This is the authoritative location for project-specific commands and environment
assumptions. Keep every recorded command executable and verified.

## Prerequisites

Present on the development machine (checked 2026-12-24): Node 26.13.1, npm 11.20.0, Chromium 159 at `/usr/bin/chromium`.

## Knowledge tool

`lliki` is not on PATH:

```bash
export LLIKI_NO_INPUT=1
tools-b/venv/bin/lliki doctor --strict --json
tools-b/venv/bin/lliki index --check --json
```

## Build

Build: `./build.sh --wiki <dir> --out <dir> [--config <file>]`.

## Test and Static Analysis

`node --test test/unit` (or `npm test`). Includes the frozen-dataset integration
suite (`test/unit/frozen.test.js`), which reads `/inputs/wiki-dataset` (override
with `FROZEN_WIKI=<dir>`; it skips when absent).

Browser tests (verified 2026-12-24, Chromium 159): `node --test test/e2e`
(or `npm run test:browser`): search on fixtures (`search.test.js`), the full test
contract on the frozen dataset at both reference viewports (`contract.test.js`),
and local-HTTP serving with an offline host resolver (`http.test.js`).
Set `SCREENSHOTS=<existing dir>` to keep screenshots and
`CHROMIUM=<path>` for another binary. They skip when no Chromium is found.

## Flash, Run, and Debug

Not applicable. The output is opened in a browser.

## Validation Evidence

Record results in the task's Validation section and in [[docs/handover]].
