---
id: "TASK-008"
type: task
title: "Stage 5: integration, bug fixing and testing"
status: completed
priority: normal
created: "2026-12-24"
updated: "2026-12-24"
tags: []
completed: "2026-12-24"
---

# Goal

Integrate the generator with the frozen evaluation dataset exactly as the test
contract invokes it, find and fix defects, extend automated functional tests,
and record validation results.

# Context

Stages 1-4 built the generator, reader, navigation and search; their tests used
synthetic fixtures, and the browser tests only exercised search over `file://`.
This stage runs the real contract: `./build.sh --wiki <frozen dataset> --out <dir>`
plus the DOM-hook table of the test contract, on both reference viewports, and
the static-HTTP hosting path.

# Acceptance Criteria

- AC-04..AC-10 and AC-12 pass on the frozen dataset in Chromium at 1280x800 and 390x844.
- Test-contract interface: exit codes, read-only wiki, stale-file removal, single
  entry page, local assets, all DOM hooks, unique heading ids.
- Automated functional tests added and green; results recorded in the wiki.

# Implementation

- `test/unit/frozen.test.js` (new): builds the frozen dataset (read-only copy) and
  checks exit codes, output layout/manifest, asset resolution, canary exclusion,
  DOM hooks, TOC targets, determinism, stale/foreign output handling, and
  degenerate documents.
- `test/e2e/contract.test.js` (new): both reference viewports over `file://`:
  header hooks, one TOC link per section, scroll spy expand/collapse, link
  navigation without reload, deep-link landing, search counting/flags/restore/
  prev-next wrap, no-match feedback, UTF-8 search, raw-HTML safety, image loading,
  mobile drawer, zero console errors and zero non-local requests.
- `test/e2e/http.test.js` (new): served by a local static HTTP server: CSP inline
  script runs, assets resolve, search works, deep link lands, no console errors,
  no requests leave the origin.
- `test/e2e/browser.js`: `allowLocalHttp` option so the offline host-resolver
  rules still permit 127.0.0.1/localhost.
- Fixes: `src/output.js` prepareOutput now clears any foreign non-empty output
  directory (contract stale-file rule) and refuses only directories containing
  `.git` (DEC-008); `src/render.js` template adds `<link rel="icon" href="data:,">`
  to stop the favicon request and its 404 console error under HTTP hosting.

# Validation

- `node --test test/unit`: 63/63 pass (11 new frozen-dataset cases).
- `node --test test/e2e`: 5/5 pass (2 new contract viewports + new HTTP test +
  2 pre-existing search tests) on Chromium 159, headless, `file://` and local HTTP.
- Frozen dataset build: 12 documents, 1 asset, expected warnings; deterministic
  across runs; read-only source untouched (test-enforced with unwritable copy).

# Result

Two defects found and fixed (foreign output directory refused; favicon 404
console noise under HTTP). The contract's interface and DOM hooks verified end
to end on the frozen dataset. No further defects observed. See [[docs/handover]].
