# Stage 4 of 6 — search (2026-12-24)

## Requirements status
FR-01 and FR-02 retained. FR-03, AC-08, AC-09 and the search DOM hooks of the
test contract are implemented and covered by browser tests. Readings I-10 and
I-11 added to `docs/requirements.md` Part C.

## Decisions made
DOM-walking search in new `src/client/search.js`; app.js still owns contents
expansion. Own DevTools-pipe test driver replaces the planned `playwright-core`
(D-03). Details: architecture, stage 4 notes.

## Current implementation status
Search icon centred in the header; input, count, previous, next and close expand
from it (second row below 900px). Matches are `mark[data-match]` (extra segments
`mark[data-match-part]`), current has `data-current="true"`. Shortcuts Ctrl/Cmd+K,
Enter, Shift+Enter, Esc work. Clearing restores content and contents state.

## Completed and remaining tasks
Plan steps 0-7 done. Remaining: rest of step 8 (persistent navigation tests for
FR-02 / AC-05 to AC-07 using `test/e2e/browser.js`, HTTP server run, JavaScript
off, keyboard-only pass, contrast) and step 9 (README, fresh-clone check).

## Known issues and limitations
- No README yet; it must mention `npm test`, `npm run test:e2e`, `CHROMIUM_PATH`.
- The active contents link follows the top of the viewport, so after scrolling to
  a match (centred) it can name the preceding section.
- Matches do not cross blocks. No accent folding (I-09). Image alt text is only
  searched where it is shown as text (missing or external image).
- Very common queries on very large wikis take over 0.5 s (no cap on marks).
- The count shows the total only, not the position of the current match.
- Without JavaScript there is no search button; content stays readable.
- The browser driver uses Linux-style paths (`/usr/bin/chromium` by default) and
  the tests are skipped if no binary is there: check for "skipped" in the output.
- Stage 2 input and output safety limitations still apply.

## Relevant source files
`src/client/search.js`, `src/client/app.js`, `src/client/app.css`, `src/page.js`,
`src/cli.js`, `src/output.js`, `test/e2e/browser.js`, `test/e2e/search.test.js`,
`test/unit/dataset.test.js`.

## Last validation results
`npm test` 53 pass; `npm run test:e2e` 22 pass; see `docs/validation.md`.
