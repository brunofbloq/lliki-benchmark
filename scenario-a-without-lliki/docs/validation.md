# Validation

Stage 1 records design checks; later sections record implementation validation.

## 2026-12-24 (stage 1)

| Command / check | Result |
|---|---|
| `node --version`, `npm --version`, `python3 --version`, `chromium --version` | 26.13.1, 11.20.0, 3.14.10, Chromium 159.0.8154.112 |
| Python `find_spec` for `markdown_it`, `markdown`, `mistune`, `playwright` | None installed |
| `npm view` / `npm pack` of `markdown-it` 14.4.0, 15.0.3, 15.2.1 | 15.x `dist/browser/markdown-it.umd.min.js` has all code in one file; `dist/markdown-it.cjs.js` needs external packages |
| `npm audit` with `markdown-it` 15.0.3 and 15.2.1 | 0 vulnerabilities |
| `npm view playwright-core version license` | 1.66.1, Apache-2.0 (not installed or audited yet) |
| `sha256sum` of 15.0.3 UMD bundle | `391f2aa638e75e6c7859d0a5c5650ef0956722a45998f17e05b83bc655778e1e` |
| `require()` the bundle (saved as `.js`), parse every dataset `.md` | Works |
| Same, count published documents and level-0 headings | 12 documents, 51 headings |
| Render `06-notes/unsafe-html.md` with `html: false` | `<script>` and `<img onerror>` come out as escaped text |
| Render `javascript:`, `vbscript:`, `file:`, `data:text/html`, `data:image/svg+xml` targets | All left as plain text, no link or image |
| Render heading inside a blockquote | Heading token with `level > 0` (led to I-06) |
| `chromium --headless=new --dump-dom` on a `file://` page with the planned CSP | Local CSS, deferred script and SVG load; inline script blocked |
| Contrast on white, computed | `#7f7f7f` 4.00, `#999999` 2.85, `#5f5f5f` 6.39, `#262626` 15.13 |
| `diff` of `docs/requirements.md` Parts A and B against the inputs | Identical |

## 2026-12-24 (stage 2)

Generator, discovery, rendering and output implemented (plan steps 1-4). Validation:

| Command / check | Result |
|---|---|
| `sha256sum vendor/markdown-it.umd.min.js` | `391f2aa6...778e1e` — matches architecture §2 |
| `./build.sh --wiki inputs/wiki-dataset --out <dir>` | exit 0; 12 documents, 52 sections, 1 asset |
| Output tree | `index.html`, `app.css`, `app.js`, `.wiki-viewer-output`, `wiki/assets/diagram.svg` |
| Heading ids unique in page | 52 ids, 0 duplicates |
| Section open/close balance | 52 open, 52 close |
| Canary grep (`PRIVATE-CANARY-7731`, `DRAFT-CANARY-5520`) across all output | 0 matches |
| Unresolved `href="#null"` links | 0 |
| Internal link examples | `setup.md#notes` -> `#03-guides-setup--notes`; `overview.md` -> `#02-architecture-overview--architecture` |
| `missing-asset.md` cases | missing image -> `span.missing-asset`; missing page -> `span.broken-link`; missing anchor -> `<a class="broken-link" href="#...--setup">`; external -> `rel="noopener noreferrer"` |
| Raw HTML / `javascript:` / inline code | `<script>`/`<img onerror>` escaped to text; `javascript:` not a link; inline code literal |
| Unicode heading ids | `06-notes-unicode--café-and-naïve-matching`, `--scripts`, `--table-with-wide-characters` preserved |
| Empty document (`06-notes/empty.md`) | file-name section `06-notes-empty--empty` + `data-empty` note |
| Wiki read-only | directory snapshot identical before/after build |
| Determinism | two builds byte-identical (`diff -r`) |
| Pruning | stale `old.js` and `wiki/gone/` removed on rebuild; user dir without marker refused |
| Output safety | `--out ==wiki` and `--out` inside wiki refused (exit 1) |
| `javascript:`/external auto-loads in output | none; no inline `<script>` |
| Title (I-08) | `Harbor Ledger Overview` (first heading of first doc) |
| Exit codes | no args / unknown arg -> 2; build error -> 1; success -> 0 |
| `npm test` | 52 unit tests pass, 0 fail |

## 2026-12-24 (stage 3)

- ./build.sh --wiki inputs/wiki-dataset --out dist/clean:
  12 documents, 52 sections, one asset; expected missing image, page and fragment warnings.
- TMPDIR="$PWD/dist/check" node --test test/unit/ (after creating dist/check):
  53 passed, including ordered TOC/heading correspondence, nested skipped
  levels, escaping, document reset, deterministic output and read-only input.
- Headless Chromium 159, file://, temporary automated smoke test using a
  local deferred test script in a separate build and real-time debugging pipe:
  1280x800 and 390x844 passed initial collapse, click to parent then child,
  active ancestor, Back, manual pin, automatic collapse, scroll to last
  heading, no page overflow and mobile open/close on selection. Screenshots
  of the clean build at both sizes checked. Encoded café-and-naïve-matching
  fragment also passed a direct --dump-dom load.
- Earlier virtual-time dump did not observe the final animation-frame scroll
  update; reran in real time as above. Temporary smoke harness not committed;
  persistent browser suite still planned in step 8.

## 2026-12-24 (stage 4)

Node 26.13.1, Chromium at `/usr/bin/chromium`.

| Command / check | Result |
|---|---|
| `npm test` | 53 pass, 0 fail (dataset test now also checks the search hooks and `search.js`) |
| `npm run test:e2e` | 22 pass, 0 fail: 11 search tests each at 1280x800 and 390x844, `file://`, fixture wiki; no script errors, no non-`file:` requests |
| Top-of-page match test on 390x844 before the padding fix | failed (match under the search bar), passes after |
| Dataset build, query `search`, screenshots at 1280x800, 900x700, 390x844, and no-result state | layout checked; 4 matches; no horizontal overflow; no errors |
| 390x844, contents link clicked with search open | heading lands at 144px, below the bar (119px), and is the current link |
| 390x844, `Esc` with drawer and search open | drawer closes, search stays |
| Generated wiki, 200 documents / 2200 sections, time from `Enter` to layout | 2000 matches 109-165 ms; 68000 matches 561 ms; no match after that 376 ms (includes removing marks); one run, this machine |

The screenshot and timing script was temporary and is not committed.
Not done: HTTP server run, JavaScript-off check, keyboard-only pass, contrast
measurement of the new colours, browsers other than Chromium.


## 2026-12-24 (stage 5)

Node 26.13.1, Chromium 159 at `/usr/bin/chromium`, worktree at
`orchestrator/integration-testing/root`.

| Command / check | Result |
|---|---|
| `npm test` | 56 pass, 0 fail (added 2 asset-symlink privacy tests, 1 missing-directory test) |
| `npm run test:e2e` | 60 pass, 0 fail, 0 skipped: 22 search (stage 4) + 34 new (navigation 16×2 viewports minus skip, hosting 3, dataset 3) |
| `./build.sh --wiki inputs/wiki-dataset --out dist/ds` | exit 0; 12 documents, 52 sections, 1 asset; the 3 expected missing-asset/anchor warnings |
| Test contract DOM hooks on the dataset build | all present (`data-wiki-name`, search hooks, `main[data-content]`, 52 nested `section[data-section]`, `nav[data-toc]`, unique ids, `<script src="search.js" defer>`); canary grep 0; only two external `href`s (both `rel="noopener noreferrer"`, never fetched) |
| HTTP serving (new `test/e2e/hosting.test.js`) | page, CSS, JS and the copied asset served from the test server only; zero non-localhost requests; zero console errors; search and TOC behave as over `file://` |
| Driver fix found by the HTTP run | `--host-resolver-rules=MAP * ~NOTFOUND` also blocked 127.0.0.1; now `…EXCLUDE 127.0.0.1, EXCLUDE localhost` (external names still fail, verified with `http://example.org`) |
| Defect 1 (privacy): asset symlink into `private/` | reproduced (`SECRET-TOKEN` copied to output), fixed in `render.js` real-path + exclusion guard, regression-tested both directions (into excluded, outside wiki) |
| Defect 2: favicon 404 console error on every static host | fixed with `<link rel="icon" href="data:,">` in the template; hosting suite asserts a clean console |
| Defect 3: raw ENOENT for a missing `--wiki` | now `build: wiki directory not found: …`, exit 1 |
| JavaScript-off (scripts removed from a copy, both viewports) | content readable (all 12 documents in HTML), `#…café-and-naïve-matching` fragment lands below the header via CSS scroll-margin, no overflow |
| Keyboard-only pass (real Tab/Enter via DevTools) | search toggle → contents toggle (mobile) → TOC links → disclosure buttons in tab order; Enter opens the drawer and activates disclosures; Ctrl/Cmd+K and Esc verified; focus after Esc returns to the toggle |
| Touch targets at 390x844 | drawer disclosure buttons ≥44px |
| Contrast (computed) | body 15.13:1, muted-on-white 6.39:1, muted-on-sidebar 5.96:1, active pill 19.68:1, mark text 12.57:1 — all ≥4.5:1 AA |
| Screenshots 1280x800 / 390x844 (dataset: top, search "ledger", mobile drawer) | layout as designed; search marks, counts, dots and expansion correct; no overflow (temporary, not committed) |
| Link privacy matrix on a hostile fixture | links to `private/*.md`, `*.draft.md`, `.hidden/`, `../`, and `private%2Fx.md` all render as inert `span.broken-link` with warnings; no excluded bytes in output |
| Empty wiki (`only private files`) | exit 0, folder-name title, page renders; search opens/closes; no script errors (browser-tested) |
| Fresh clone (`git clone` → build → tests, no `node_modules`, no network) | build exit 0, 56 unit + 60 e2e pass |
| Determinism / read-only wiki | re-checked by `test/unit/dataset.test.js` after the template change |

## Requirement and AC coverage map

| Item | Covered by |
|---|---|
| FR-01 / AC-04 | unit: discover, render, output, dataset; e2e: hooks and content |
| FR-02 / AC-05, AC-06, AC-07 | `test/e2e/navigation.test.js` (both viewports) |
| FR-03 / AC-08, AC-09 | `test/e2e/search.test.js` + dataset smoke in `navigation.test.js` |
| §4 UI/UX | screenshots at 1280x800 and 390x844, contrast table above, `docs/architecture.md` §6 |
| §5 technical | AC-10 via `hosting.test.js` + `file://` runs; safety via render/output unit tests; read-only via dataset test; README written |
| AC-11 | design tokens §6 + screenshots |
| AC-12 | the frozen test contract: hooks (`dataset.test.js`, `navigation.test.js`), build CLI (`cli` behaviours in unit tests), viewports (e2e matrix) |
| AC-17 | fresh-clone offline build + this README |

## 2026-12-24 (stage 6 — final local acceptance)

Node 26.13.1. Compared both frozen requirement files with Parts A/B of
`docs/requirements.md`: unchanged. The stage 5 coverage map still applies.
These results cover this implementation only, not a second implementation
or a hidden evaluator. Commands below use `I` for the frozen inputs directory.

| Command / check | Result |
|---|---|
| `TMPDIR="$PWD/dist/review/tmp" node --test test/unit/` | 61 passed, 0 failed/skipped. Includes deterministic builds, unchanged wiki, DOM correspondence, exclusion and output safety. |
| `TMPDIR=dist/t node --test --test-concurrency=1 test/e2e/*.test.js` | 60 passed, 0 failed/skipped. Chromium, 1280×800 and 390×844, local file and HTTP suites. |
| `./build.sh --wiki "$I/wiki-dataset" --out dist/review/site` twice, stale file inserted between runs | Exit 0, stale file gone. 12 documents, 52 sections, one asset; expected missing screenshot, page and fragment warnings. Recursive grep: neither privacy canary present. |
| Same build with `--out dist/review/custom --config wiki.config.example.json` | Exit 0, 11 documents, 47 sections, one asset; one additional warning for excluded testing document. |
| Bare trailing `--config` | Exit 2 with missing-value message rather than publishing defaults. |
| `git diff --check` | Clean. |

Regression evidence: four cases initially failed (aliased output containment,
linked destinations, container headings, encoded paths/prototype fragment).
A separate fixture published `alias/hidden.md` despite excluding
`restricted/**` on its real path. All now pass. Chromium initially stalled
with a long absolute temporary path; a short relative path worked. After
driver cleanup changes, a simulated failed launch with `CHROMIUM_PATH="$PWD/build.sh"`
and a six-second timeout exited 1 promptly rather than hanging.

**Local verdict:** FR-01/AC-04, FR-02/AC-05–07, FR-03/AC-08–09,
AC-10, contract checks for AC-12 and README/build for AC-17 passed.
AC-11 relies on stage 5 visual and contrast review plus the rerun layout tests;
no CSS changes. Limitations: Chromium-only browser evidence, non-atomic output,
trusted SVGs, unmarked output refusal, and search/scroll trade-offs in README.
