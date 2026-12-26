# Handover: stage 2 of 6 (Markdown processing and static generation)

Date: 2026-12-24. Builds on stage 1 (`stage-1.md`).

## Requirements status

- FR-01 fully implemented (discovery, static HTML render, structure preservation,
  stable unique anchors, internal-link and relative-asset resolution,
  deterministic ordering, single-command regeneration, no duplication of the
  source Markdown, configurable inclusion/exclusion).
- Technical requirements met for this scope: static HTML/CSS/JS, no backend, no
  runtime network, works from `file://` and static hosting, vendored established
  parser, no UI framework, safe rendering, read-only wiki, graceful handling of
  empty/duplicate-heading/missing-asset/invalid-link, UTF-8, modular code,
  automated functional tests.
- FR-02 (navigation, TOC) and FR-03 (search): NOT in this stage by instruction.
  Their DOM hooks (`nav[data-toc]`, `button[data-search-toggle]`, search input /
  count / prev / next / empty, `mark[data-match]`) are deliberately absent.
- AC-04 (static site generated) demonstrated. Other AC items are stage 3+.

## Decisions made (this stage)

- Implemented plan steps 1-4 exactly as `docs/architecture.md` specifies. No
  design deviations were needed; each architecture row mapped to working code.
- `markdown-it` 15.0.3 UMD bundle vendored at `vendor/markdown-it.umd.min.js`
  (SHA-256 verified). Licences in `vendor/LICENSES.md` (markdown-it, mdurl,
  uc.micro, linkify-it, punycode.js MIT; entities BSD-2-Clause).
- Section wrapping uses token nesting `level === 0` (top-level headings open a
  `section`); the heading tag number (`h1`..`h6`) is the section `data-level`.
  Nested headings (inside blockquote/list) get an id but no section (I-06).
- Two-phase render: ids for all documents are assigned first, then links/assets
  are resolved, so a link in document A can point to document B.
- Links/images rewritten by a temporary renderer pass guarded by a stack so a
  broken link's `<a>` and `</a>` both become `<span>`. Table alignment is turned
  from an inline `style` into `align-left/right/center` classes (CSP-safe).
- Asset copy removes any existing destination first and chmods 0644: the inputs
  are read-only, and a naive overwrite of a previous read-only copy failed.

## Current implementation status

The generator produces a correct, safe, deterministic `index.html` with content
DOM hooks. `build.sh` works from a clean checkout with no `npm install` and no
network. No browser behaviour yet.

## Completed and remaining tasks

Completed (plan 1-4): skeleton, `package.json`, `.gitignore`, `build.sh`,
vendored parser + licences, `src/config.js`, `src/discover.js`, `src/slug.js`,
`src/render.js`, `src/page.js`, `src/output.js`, `src/cli.js`, base
`src/client/app.css`, placeholder `src/client/app.js`, `wiki.config.example.json`,
and `test/unit/*.test.js` (52 tests).

Remaining for stage 3 (and later):
- Plan step 4 leftover: TOC (`nav[data-toc]` built from the same section tree)
  and the search DOM hooks in `src/page.js`; wire `app.css` header centre; the
  contract header needs `button[data-search-toggle]` etc.
- Plan step 5: full Arc/Dia visual design, header layout, mobile drawer markup.
- Plan step 6: `nav.js` (scroll spy, active/expand state, hash, drawer).
- Plan step 7: `search.js` (DOM search, marks, counts, keyboard).
- Plan step 8: `test/e2e/` with `playwright-core` (install as devDependency;
  `CHROMIUM_PATH` override), network-blocked `file://` run.
- Plan step 9: README (installation, prerequisites, configuration, default
  include/exclude rules, usage, tests, limitations) — see below.

## Known issues and limitations

- Node floor "20 or newer" is untested; only Node 26.13.1 verified here.
- The SVG rejection is a filter, not a sanitiser (README must say so).
- Asset allow-list: png/jpg/jpeg/gif/webp/avif/svg/pdf/txt/csv/json only.
- Headings inside blockquotes/lists get an id but no TOC entry (I-06).
- `useDefaultExcludes:false` will publish private/draft files by design.
- A non-empty `--out` with no marker is refused (risk in architecture §8); the
  evaluator must not pre-fill the output directory.
- The empty-note and broken/missing markers are content classes; search must be
  written to ignore `[data-empty]` (I-04) in stage 3.

## Relevant source files

- `build.sh`, `package.json`, `.gitignore`, `wiki.config.example.json`
- `vendor/markdown-it.umd.min.js`, `vendor/LICENSES.md`
- `src/cli.js`, `src/config.js`, `src/discover.js`, `src/slug.js`,
  `src/render.js`, `src/page.js`, `src/output.js`
- `src/client/app.css`, `src/client/app.js`
- `test/unit/{config,discover,slug,render,output,dataset}.test.js`,
  `test/unit/helpers.js`

## Last validation results

See `docs/validation.md` section "2026-12-24 (stage 2)". Headline: build against
`inputs/wiki-dataset` exits 0 with 12 documents / 52 sections / 1 copied asset,
unique ids, balanced sections, no canary, deterministic, wiki unchanged,
pruning and output-safety checks pass, `npm test` = 52 passing.

## How to run

```sh
./build.sh --wiki inputs/wiki-dataset --out /tmp/out
npm test
```
