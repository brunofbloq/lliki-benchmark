# Implementation plan

Design: `docs/architecture.md` (section numbers below, "§"). Update the status column and
`docs/validation.md` as steps are finished. Add tests in the same step as the code.

## Status

| # | Step | Status |
|---|---|---|
| 0 | Requirements analysis, architecture, plan | done (stage 1) |
| 1 | Project skeleton and vendored parser | done (stage 2) |
| 2 | Configuration and discovery | done (stage 2) |
| 3 | Rendering: sections, ids, links, assets | done (stage 2) |
| 4 | Page template and safe output | done content/output; TOC done (stage 3); search hooks done (stage 4) |
| 5 | Layout and visual design | done (stage 3) |
| 6 | Navigation | done (stage 3) |
| 7 | Search | done (stage 4) |
| 8 | Browser tests and hardening | done (stage 5): persistent navigation/hosting/dataset suites, HTTP run, JavaScript-off, keyboard pass, contrast, timings |
| 9 | README and final check | done (stage 5): README added; fresh-clone build and tests pass offline |
| 10 | Independent technical review and final acceptance | done (stage 6): output and exclusion fixes, scoped headings, links, test reliability, README and final records |

## Steps

**1. Skeleton** (§2, §3). `package.json`, `.gitignore` (`node_modules/`, `dist/`),
executable `build.sh`, `src/cli.js` argument parsing and exit codes. Get `markdown-it`
with `npm pack markdown-it@15.0.3` in a temporary folder, copy the file and licences to
`vendor/`, verify the SHA-256.
*Done when:* `./build.sh` with no arguments exits 2 with usage; `npm test` runs.

**2. Configuration and discovery** (§4.2, §4.3). `config.js`, `discover.js`, fixtures.
*Done when:* tests cover default excludes (nested and upper-case `Private/`, `.draft.md`),
symlinks into excluded or outside paths, ordering, bad config. The dataset gives 12 files.

**3. Rendering** (§4.4–4.6). `slug.js`, `render.js`.
*Done when:* tests cover duplicate headings, level skips, empty and heading-less files,
unicode ids, every row of the link table, raw HTML, `javascript:` links, table alignment,
`#` lines inside code fences. The dataset gives 52 sections and no duplicate id.

**4. Page and output** (§4.7). `page.js`, `output.js`.
*Done when:* all build and DOM hooks of the contract exist in static HTML; stale files are
removed; dangerous `--out` values are refused; wiki is unchanged; two builds are identical;
no canary in the output.

**5. Layout and design** (§5.1, §6). `app.css`, header, sidebar, drawer markup, Markdown
element styles.
*Done when:* screenshots at 1280x800 and 390x844 checked; no horizontal page scroll.

**6. Navigation** (§5.2). `app.js`.
*Done when:* browser tests pass for initial collapse, active highlight and expansion,
manual toggle, TOC click, direct hash load including a unicode id, Back, mobile drawer
(FR-02, AC-05 to AC-07).

**7. Search** (§5.3). `search.js`.
*Done when:* browser tests pass for counts and wording, spanning and cross-line matches,
`naïve`, Greek and Chinese queries, regex characters, TOC highlighting, next/previous wrap,
all shortcuts, no-result message, full restore on `Esc` (FR-03, AC-08, AC-09).

**8. Hardening** (§7, §8). Network-blocked run over `file://` and a local HTTP server, no
console errors, JavaScript-off readability, keyboard-only pass, contrast check, timing on a
generated large wiki. *Done when:* results are in `docs/validation.md`.

**9. README** (installation, prerequisites, configuration, default rules, usage, tests,
limitations) and a fresh-clone build with no `node_modules` and no network.
*Done when:* every FR, section 4, section 5, contract and AC item has a test or a recorded
manual check.

Order: 1 to 4 give a readable static site; 5 to 7 add behaviour and can follow in any
order after 4, though search uses the TOC state from step 6.
