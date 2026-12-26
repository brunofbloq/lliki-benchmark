# Blind code-quality evaluation

## Scores (1 to 5)

| Criterion | impl-1 | impl-2 |
|---|---|---|
| Requirements conformance | 4 | 4 |
| Build and test contract | 4 | 4 |
| Correctness and robustness | 3 | 3 |
| Security and privacy | 2 | 3 |
| Structure and readability | 4 | 3 |
| Tests | 4 | 4 |
| Accessibility and responsive | 4 | 4 |
| Maintainability | 4 | 3 |
| **Total (of 40)** | **29** | **28** |

The totals are one point apart, so the scores do not show an overall winner. They differ in where they are weak.

## Test runs (one each)

| | Unit | Browser | Total |
|---|---|---|---|
| impl-1 | 68 pass, 0 fail | 5 pass, 0 fail | 73 / 73 |
| impl-2 | 61 pass, 0 fail | 60 pass, 0 fail | 121 / 121 |

No tests were skipped.

## impl-1

- **Requirements conformance: 4.** FR-01 to FR-03 work on the dataset (52/52 TOC links, search, shortcuts), but some valid Markdown loses or mangles content (I1-02 to I1-05). (`impl-1/src/client/toc.js:61`, `impl-1/src/client/search.js:70`, `impl-1/src/render.js:36`)
- **Build and test contract: 4.** Command, exit codes, hooks and stale-file rule work; one match split by formatting yields several mark[data-match]. (`impl-1/build.sh:3`, `impl-1/src/client/search.js:70`, `impl-1/src/output.js:79`)
- **Correctness and robustness: 3.** Missing assets, broken links, empty and missing wiki and determinism are handled; comment-led lines, a leading thematic break and a BOM are mishandled. (`impl-1/src/document.js:75`, `impl-1/src/document.js:110`, `impl-1/src/render.js:36`)
- **Security and privacy: 2.** No private or draft leak on the dataset and a hash-based CSP, but any non-empty --out without .git is erased, including the implementation folder itself. (`impl-1/src/output.js:75`, `impl-1/src/output.js:79`)
- **Structure and readability: 4.** Clear discover/parse/resolve/render/write passes; a few stale comments, an empty branch and a wrong render() argument. (`impl-1/src/cli.js:75`, `impl-1/src/links.js:46`, `impl-1/src/render.js:138`)
- **Tests: 4.** 73/73 pass with good fixtures and real-browser checks; only 5 large browser tests, one assertion cannot fail as intended, and npm test omits the browser suite. (`impl-1/test/unit/build.test.js:132`, `impl-1/test/e2e/contract.test.js:51`, `impl-1/package.json:10`)
- **Accessibility and responsive: 4.** Labelled controls, live status, usable without JavaScript, no overflow from 320 to 1280 px; the search input shrinks to 46 px at 320 px. (`impl-1/src/client/reader.css:206`, `impl-1/src/client/reader.css:212`, `impl-1/src/client/toc.js:113`)
- **Maintainability: 4.** No npm dependencies, pinned and hash-checked vendor file, README matches behaviour; one dead doc link and incomplete bundled licences. (`impl-1/src/document.js:10`, `impl-1/README.md:95`, `impl-1/vendor/README.md:8`)

### Defects

| Id | Severity | Location | Description |
|---|---|---|---|
| I1-01 | high | `impl-1/src/output.js:79` | Recursively deletes everything in any non-empty --out lacking a top-level .git, even without its manifest (only a warning); reproduced on unrelated files and on the implementation folder. Documented in the README. |
| I1-02 | medium | `impl-1/src/render.js:36` | A line that starts with an HTML comment is dropped whole, so visible text after the comment disappears. |
| I1-03 | medium | `impl-1/src/document.js:75` | A document opening with a --- thematic break and containing a second --- loses everything between them as "front matter". |
| I1-04 | medium | `impl-1/src/document.js:110` | UTF-8 BOM is not stripped: "# Title" renders as literal text under a title made from the file name. |
| I1-05 | low | `impl-1/src/render.js:138` | render() is given the parser instead of its options, so fenced code gets class="undefinedjs". |
| I1-06 | low | `impl-1/src/config.js:15` | .markdown files are published but *.draft.markdown is not excluded (the contract names only .draft.md). |
| I1-07 | low | `impl-1/src/links.js:32` | SVG filter misses entity-encoded javascript: links; the file is copied and linked. |
| I1-08 | low | `impl-1/src/client/search.js:70` | Every fragment of a split match carries data-match, so the number of mark[data-match] can exceed the reported count. |
| I1-09 | low | `impl-1/README.md:95` | Links to wiki/docs/handover.md, which is not present. |
| I1-10 | low | `impl-1/vendor/README.md:8` | Only the markdown-it licence is shipped, although the bundle inlines dependencies (for example punycode). |
| I1-11 | low | `impl-1/src/render.js:100` | A linked remote image produces nested `<a>` elements. |
| I1-12 | low | `impl-1/src/client/reader.css:212` | At 320 px (below the contract viewports) the search input is 46 px wide. |

## impl-2

- **Requirements conformance: 4.** FR-01 to FR-03 work on the dataset (52/52 TOC links, search, shortcuts); folder links and some GitHub-style anchors do not resolve, and comments show as text. (`impl-2/src/client/app.js:49`, `impl-2/src/render.js:58`, `impl-2/src/render.js:274`)
- **Build and test contract: 4.** Command, exit codes, hooks and stale-file rule work; a first build into a non-empty unmarked directory is refused, which an evaluator that pre-seeds --out would hit. (`impl-2/build.sh:12`, `impl-2/src/output.js:82`, `impl-2/src/client/search.js:80`)
- **Correctness and robustness: 3.** Missing assets, broken links, empty and missing wiki and determinism are handled; comments, list front matter, duplicate titles and folder links are wrong. (`impl-2/src/render.js:111`, `impl-2/src/render.js:459`, `impl-2/src/render.js:274`)
- **Security and privacy: 3.** Strong output-path guards and strict CSP with no private or draft leak on the dataset; hidden comments and front matter become visible, and a script-bearing SVG passes the filter. (`impl-2/src/output.js:82`, `impl-2/src/render.js:47`, `impl-2/src/render.js:58`)
- **Structure and readability: 3.** Sensible modules, but render.js mixes parsing, resolution and rendering, ids are generated twice, and there are unused functions and constants. (`impl-2/src/render.js:154`, `impl-2/src/slug.js:32`, `impl-2/src/discover.js:266`)
- **Tests: 4.** 121/121 pass with broad, granular browser coverage (no-JS, keyboard, Back button); some tests exercise dead code and none cover comments or list front matter. (`impl-2/test/e2e/navigation.test.js:329`, `impl-2/test/unit/slug.test.js:25`, `impl-2/test/unit/render.test.js:1`)
- **Accessibility and responsive: 4.** Labelled controls, status roles, keyboard tested, no overflow from 320 to 1280 px; without JavaScript mobile has no contents and a dead button. (`impl-2/src/client/app.css:316`, `impl-2/src/client/app.css:91`, `impl-2/src/client/app.css:140`)
- **Maintainability: 3.** No npm dependencies and complete vendor licences, but the README cites a missing example config and docs/, and its quick-start config command fails. (`impl-2/README.md:33`, `impl-2/README.md:175`, `impl-2/vendor/LICENSES.md:1`)

### Defects

| Id | Severity | Location | Description |
|---|---|---|---|
| I2-01 | medium | `impl-2/src/render.js:58` | With html:false, HTML comments are rendered as visible, searchable text, exposing author notes. |
| I2-02 | medium | `impl-2/src/render.js:111` | Front matter with a list, indented or blank line is rejected and its metadata is published as page content. |
| I2-03 | medium | `impl-2/src/render.js:47` | SVG filter misses namespaced `<s:script>`; the file is copied and linked, and its script runs when opened. |
| I2-04 | medium | `impl-2/README.md:33` | Quick-start --config ./wiki.config.example.json fails (file absent); docs/ cited by README and code comments is absent too. |
| I2-05 | low | `impl-2/src/render.js:459` | Anything before the first heading, including a comment, adds a second H1 named after the file. |
| I2-06 | low | `impl-2/src/render.js:274` | Links to a folder (sub or sub/) are rendered as broken although sub/index.md is published. |
| I2-07 | low | `impl-2/src/slug.js:10` | "A & B" slugs to a-b, not the GitHub a--b, so #a--b links are reported broken. |
| I2-08 | low | `impl-2/src/discover.js:216` | In-wiki symlinks pointing outside their own folder are silently skipped, contrary to the comment. |
| I2-09 | low | `impl-2/src/client/app.css:316` | Without JavaScript below 900 px the contents are hidden and the Contents button does nothing. |
| I2-10 | low | `impl-2/src/client/app.css:91` | Empty-document notice exists only as CSS content on an aria-hidden element. |
| I2-11 | low | `impl-2/src/slug.js:32` | Dead code: makeIdFactory, makeAnchorCounter, CORE_OUTPUT, DEFAULT_EXCLUDE_DESCRIPTIONS, INTERNAL_MD_EXT, unused map in order(). |
| I2-12 | low | `impl-2/src/discover.js:128` | Default order puts 02-architecture/data-model before overview.md, so Data model precedes Architecture. |
| I2-13 | low | `impl-2/src/render.js:47` | SVG filter misses entity-encoded javascript: links. |
| I2-14 | low | `impl-2/src/render.js:392` | A linked remote image produces nested `<a>` elements. |
| I2-15 | low | `impl-2/src/client/app.css:140` | At 320 px (below the contract viewports) the search input is about 70 px wide. |

## Limits of this evaluation

- Read all source, tests and docs; ran each suite once on a scratch copy (Node 26.13.1, Chromium 159); probed both with an adversarial wiki and a shared browser script. impl-1 and impl-2 were not modified.
- The supplied dataset has no HTML comments or front matter, so the defects involving them do not show on it.
- Both READMEs point to files absent from the evaluated folders. If these were removed when the copies were prepared, revisit I1-09, I2-04 and both maintainability scores.
- The visual design (AC-11) was checked only against the written principles in the requirements; the external design reference was not opened.
- The authenticity of the vendored parser files was not checked against upstream.
