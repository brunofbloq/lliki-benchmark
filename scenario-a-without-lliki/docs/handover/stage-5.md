# Stage 5 of 6 — integration, bug fixing and testing (2026-12-24)

## Requirements status
FR-01 to FR-03 implemented, tested and covered by the persistent suites. Plan
steps 8 and 9 are now done; every FR, contract hook, section 4/5 item and
AC-04..AC-12/AC-17 has a test or a recorded manual check (map in
`docs/validation.md`, stage 5). No requirement text changed; Part C readings
I-01..I-11 stand as implemented.

## Decisions made
- Assets are real-path-checked before copying (inside wiki, not excluded),
  closing the symlink privacy gap (§4.6 amended).
- Empty inline favicon link in the template to stop the 404 favicon probe.
- Browser driver excludes 127.0.0.1/localhost from its host block so HTTP
  hosting is testable while external names still fail; console errors carry
  their URL. Details: architecture, stage 5 notes.

## Current implementation status
Generator, template, client CSS/JS and README are feature-complete against the
frozen requirements. Dataset build: 12 documents, 52 sections, 1 asset, 3
expected warnings, no canaries, deterministic, read-only inputs.

## Completed and remaining tasks
Completed this stage: defect fixes above; `test/e2e/navigation.test.js`
(16 checks x2 viewports incl. keyboard-only, JavaScript-off, mobile drawer,
empty wiki), `test/e2e/hosting.test.js` (local HTTP serving), dataset search and
link-resolution tests; README; fresh-clone offline validation; contrast,
screenshot and link-privacy-matrix checks. Remaining for stage 6 (final
review): nothing blocking; optional polish only (see limitations).

## Known issues and limitations
- Documented in the README: no accent folding, matches do not cross blocks,
  no per-match position in the count, SVG filter not a sanitiser, unmarked
  non-empty output dirs are refused, very large wikis can take ~0.5 s per
  keystroke with tens of thousands of matches.
- The active contents link follows the top of the viewport, so after a
  centered match jump it can briefly name the preceding section (stage 4).
- e2e tests skip with a note when no Chromium binary exists (default
  /usr/bin/chromium, override CHROMIUM_PATH); check for "skipped".
- `npm test` runs unit only; run `npm run test:e2e` separately (they launch a
  browser each, hence `--test-concurrency=1`).

## Relevant source files
All of `src/` and `src/client/`; tests: `test/unit/*`,
`test/e2e/{browser,search,navigation,hosting}.test.js`; records: `docs/*`;
`README.md` (new this stage).

## Last validation results
2026-12-24: `npm test` 56 pass / 0 fail; `npm run test:e2e` 60 pass / 0 fail /
0 skipped; fresh clone (no node_modules, no network): same results; dataset
build, hooks, canaries, determinism and read-only checks all pass. Full table:
`docs/validation.md`, stage 5.
