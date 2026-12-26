---
id: "TASK-002"
type: task
title: "Skeleton, configuration, discovery and safe output"
status: completed
priority: normal
created: "2026-12-24"
updated: "2026-12-24"
tags: []
completed: "2026-12-24"
---

## Goal

Create build.sh and the generator skeleton with inclusion rules, ordering and output-directory handling.

Plan: [[docs/implementation-plan]] step 1. Design: [[docs/architecture]].

## Acceptance Criteria

- `./build.sh --wiki <dir> --out <dir>` exits 0 and creates `index.html`; bad input exits non-zero.
- `private/**`, `*.draft.md`, dot files and symlinks are excluded by default.
- Stale output files are removed; overlapping or unrelated non-empty output directories are refused; the wiki is unchanged.
- Unit tests pass.

## Result

Implemented plan step 1: `build.sh`, `src/cli.js`, `src/config.js` (JSON config, `* ** ?` globs), `src/discover.js` (exclusions, symlink skip, natural code-point ordering with index/README/overview priority), `src/output.js` (overlap refusal, manifest guard, stale-file removal). Verified with unit tests and against the sample dataset; bad arguments and unsafe outputs exit non-zero.

## Validation

2026-12-24: `npm test` (node:test) 51/51 pass. Against the sample dataset: exit 0 with `index.html` + `.wiki-viewer-manifest.json`; missing `--wiki`/`--out`, unknown args, output == / inside / containing the wiki, and unrelated non-empty output dirs all exit 1; stale files removed on rebuild; `diff -r` of the read-only dataset copy before/after is empty; two builds byte-identical.
