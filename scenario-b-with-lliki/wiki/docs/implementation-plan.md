---
title: "Implementation Plan"
created: "2026-12-24"
updated: "2026-12-24"
tags: []
---

# Implementation Plan

Status: steps 1–5 implemented (TASK-002 through TASK-006); stage 5 integration done
(TASK-008): frozen-dataset, contract and HTTP suites green; step 6 planned. Browser
tests cover search, navigation, the DOM-hook contract and HTTP serving. Design: [[docs/architecture]].

Do the steps in order. Each ends with its tests passing and a commit. Keep the DOM hooks of the test contract from step 2 onwards.

## Step 1 (TASK-002): skeleton, configuration, discovery, safe output

1. `build.sh` (executable), `src/cli.js`, `package.json` (`npm test` runs `node --test`), `.gitignore` entries for `node_modules/` and `dist/`.
2. `config.js` with glob matching; `discover.js` with exclusions, symlink skipping, ordering.
3. `output.js`: overlap check, manifest guard, clean and write.
4. Placeholder `index.html` listing documents is enough to exercise the command.

Tests: exclusions and ordering; bad arguments and unsafe output paths exit non-zero; stale files removed; wiki tree unchanged.

## Step 2 (TASK-003): Markdown pipeline

1. Vendor `markdown-it`: `npm pack markdown-it@15.2.1`, copy `dist/browser/markdown-it.umd.min.js` and `LICENSE`; expected SHA-256 `159c396ab8f3058ee9b7a831c42e9baecf325af16c099de6a632c642ced1e77c`. Require it through a `.cjs`-compatible path and check it loads.
2. `document.js`: front matter, HTML escaping, section tree, ids.
3. `links.js` and asset copying.
4. `render.js`: sections and TOC markup, synthesized headings, table alignment classes.

Tests: one fixture per row of the dataset table in [[docs/requirements-analysis]] and per edge case listed below it; no canary in output; ids unique; every `href="#..."` resolves; two builds are byte-identical.

## Step 3 (TASK-004): page template, design and responsive layout

1. Header, main, fixed right sidebar, mobile drawer markup; inline CSS, script and font; CSP hashes.
2. `style.css` per the Design section of the architecture, including all Markdown elements.

Tests: browser test at both viewports over `file://`: no console or CSP errors, no requests other than `file:`/`data:`, no horizontal page scroll, image loaded, injected script global absent.

## Step 4 (TASK-005): navigation

1. `toc.js`: scroll spy, `aria-current`, expand and collapse, manual toggles, drawer, hash re-alignment.

Tests: initial collapsed state; scrolling updates highlight and expansion; click and direct URL land on the heading, including the last one and a non-ASCII id.

## Step 5 (TASK-006): search

1. `search.js` as specified in the architecture.

Tests: counts and wording; case-insensitivity; match in heading, list, table, code, across inline markup and line breaks; current match and wrap-around; all shortcuts; no-match feedback; TOC highlight and expansion; clearing restores `main.innerHTML` and TOC state.

## Step 6 (TASK-007): documentation and acceptance pass

1. `README.md`: requirements, installation, configuration, default rules, output-directory guard, generation, usage, tests, limits.
2. Build the sample dataset and a fixture with edge cases; check AC-04..AC-12 and AC-17 one by one and record evidence.
3. From a fresh clone with no `node_modules`, run `build.sh`, to prove the offline build.
4. Refresh wiki docs to match the implementation; record lessons.

## Test tooling note

Browser tests need no install: `test/e2e/browser.js` drives `/usr/bin/chromium` (or `$CHROMIUM`) over the DevTools pipe (DEC-007). They are a development aid; `build.sh` never depends on them.

## Risks

| Risk | Mitigation |
|---|---|
| Evaluator counts `mark[data-match]` elements instead of the total | Only matches crossing markup produce several marks; documented in README |
| Evaluator pre-fills a non-empty output directory before the first build | The guard would fail the build; revisit if the contract is clarified |
| Smooth scrolling makes browser assertions flaky | Search jumps are instant; honour reduced motion for links |
| Package download unavailable when vendoring | Version and hash are pinned above; raise it as a blocker rather than writing a parser |
