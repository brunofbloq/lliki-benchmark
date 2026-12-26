# Static Wiki Viewer

Generates a single-page, self-contained HTML site from a directory of Markdown
files: continuous scrolling content, a hierarchical table of contents that
follows the reader, and in-browser search — no backend, no external services,
no network at build time or at runtime.

```text
build.sh ─► src/cli.js ─► config ─► discover ─► render ─► page ─► output
                                                                 │
                              <out>/index.html  app.css  app.js  search.js  wiki/<assets>
```

## Installation

- **Node.js 20 or newer** (tested on 26.x). No npm packages are needed: the
  Markdown parser (`markdown-it` 15.0.3) is vendored in `vendor/` and the
  generator uses only the standard library.
- **Bash** for `build.sh`.
- Optional, for the browser test suite: headless **Chromium** (see Tests).

Install Bash and Node on your PATH, then use the repository as checked out.
Run the following from the repository root. No `npm install` or download is needed.

## Quick start

With a Markdown directory named `wiki` next to this README:

```sh
node --version
./build.sh --wiki ./wiki --out ./dist/site
# Optional: rebuild with the sample title, order and exclusions
./build.sh --wiki ./wiki --out ./dist/site --config ./wiki.config.example.json
```

Open `dist/site/index.html`. To host the result, copy the **whole site folder**,
including the scripts, stylesheet and any `wiki/` assets. Edit your source
Markdown and rerun the same command to refresh the site.

## Build and usage

```sh
./build.sh --wiki <wiki_dir> --out <out_dir> [--config <file.json>]
```

- Exit code `0` on success (warnings go to stderr), `1` on a build error,
  `2` on wrong usage.
- `<wiki_dir>` is treated as read-only and never written to.
- `<out_dir>` is created if missing. Re-running regenerates the whole site and
  removes all previous contents except the ownership marker
  `.wiki-viewer-output`. Use a dedicated, initially empty directory outside
  the wiki. Do not store your config or anything else there. Replacement is
  not atomic: a disk error can leave a partial site; fix it and rerun.
- Open `<out_dir>/index.html` directly (`file://`) or serve the folder with any
  static file server; both are supported and tested.

The site is one page: every published document is rendered into
`index.html` in order. Navigation and search run in the browser; the page
stays fully readable with JavaScript disabled (search is then absent, as the
button only appears once the search script loads).

## Configuration

All keys are optional; an unknown key or wrong type is a build error.
See `wiki.config.example.json`.

| Key | Default | Meaning |
|---|---|---|
| `title` | (derived) | Wiki name. Fallbacks: first heading of the first published document, else the wiki folder name. |
| `include` | `["**/*.md"]` | Globs (`*`, `**`, `?`) matched against wiki-relative paths. |
| `exclude` | `[]` | Extra exclusion globs, added to the defaults below. |
| `order` | `[]` | Globs fixing the leading document order; matched files come first, in pattern order. |
| `useDefaultExcludes` | `true` | Apply the built-in rules below. |

Globs are case-sensitive and match the full wiki-relative path. `*` matches
within a segment, `?` one non-slash character and `**/` zero or more folders.
For example, `**/*.md` includes root and nested files, but not `.MD`; add
`**/*.MD` to include that spelling. Excluding a directory also excludes its
descendants, including referenced assets. Within a folder, `index.md` and
`README.md` have priority. The remaining order is deterministic (numeric-aware, locale-free), so two
builds of the same input are byte-identical.

### Default inclusion and exclusion rules

Without `--config`, the following files are **excluded** (matching is
case-insensitive where noted; exclusion always wins over inclusion):

- every file under any folder named `private` at any depth, any case;
- every file whose name ends in `.draft.md`, any case;
- every path with a segment starting with `.` (dotfiles and dot folders);
- every path containing a `node_modules` segment.

Only referenced assets are copied (below `<out>/wiki/`, same relative path),
and only with these extensions: png, jpg, jpeg, gif, webp, avif, svg, pdf,
txt, csv, json.

**Warning:** `useDefaultExcludes: false` removes the built-in rules above,
including the `private` and draft ones, so such files can be published.

## Behaviour

- **Table of contents** (right sidebar, drawer below 900px): main sections are
  listed with subsections collapsed; scrolling highlights the active section
  and expands its branch; a manual expansion stays pinned; a manual closure
  resets on leaving that branch or changing the query; every section is a normal `#id` link (Back button works,
  direct links work).
- **Search** (centre of the header): `Ctrl/Cmd+K`, real-time, case-insensitive,
  matches headings, paragraphs, lists, tables and code; matches are marked in
  place, counted, navigable with `Enter`/`Shift+Enter` or the arrows, and
  matching branches are flagged and expanded in the contents. `Esc` restores
  the reader after closing any open mobile drawer. Search runs entirely in
  the page. The first result is selected automatically; navigation wraps.
- **Links and assets**: links to published `.md` files (with or without
  `#anchor`) resolve to in-page sections; missing or excluded targets render
  as inert text. A missing fragment in a published document links to its
  first heading with a warning; external links get
  `rel="noopener noreferrer"`; external images render as alt-text links and
  are not fetched automatically.
- **Safety**: Markdown is rendered with `html: false` (raw HTML becomes text),
  unsafe URL schemes are refused, and the page ships a strict CSP
  (`default-src 'none'`, same-origin scripts/styles, no inline script).

## Tests

```sh
npm test          # unit tests: node:test only, no browser needed
npm run test:e2e  # browser tests: real Chromium over file:// and local HTTP
```

`test:e2e` uses the Chromium on the machine; set `CHROMIUM_PATH` to override
the binary (`/usr/bin/chromium` by default). If no binary is found the browser
tests report as skipped — check the output. They block all non-local name
resolution and fail on any console error or request leaving the page.

Tests using the frozen wiki skip if it is absent at the path recorded in
`docs/requirements.md` (sibling `wiki-dataset/` of `requirements/`). Fixture
tests are independent. If Chromium fails to start with a long temporary
path, try `mkdir -p dist/t && TMPDIR=dist/t npm run test:e2e`.

## Known limitations

- SVG assets are only rejected by a small text filter (`<script`, event
  attributes, `javascript:`, `<foreignObject`); it is not a sanitiser.
  Review assets before publishing; use trusted SVG files only.
- An output directory that is not empty and was not created by this tool is
  refused rather than pruned, so pre-existing files are never deleted.
- Search does not fold accents (`cafe` does not match `café`) and a match
  never spans two blocks (paragraph, list item, cell, code block).
- Very common queries on very large wikis mark every occurrence; expect
  a few hundred milliseconds per keystroke beyond tens of thousands of matches.
- After search centres a result, the active contents link can still indicate
  the preceding heading at the top of the viewport. Match dots show the
  sections containing results.
- The count shows the total number of matches, not the position of the
  current one.
- Heading ids are GitHub-style slugs prefixed by the document path; changing a
  document's path changes its section ids.

## Design

Arc/Dia-inspired monochrome reader (see `docs/architecture.md` §6 for the
token table and the deviations): serif headings, Inter/system sans body, soft
greys, hairline borders, one warm highlight colour for matches. Only locally
installed fonts are used; no font files are shipped.

## Repository layout

```text
build.sh                 entry point required by the test contract
src/                     generator modules (cli, config, discover, slug, render, page, output)
src/client/              app.css, app.js (navigation), search.js (search)
vendor/                  markdown-it UMD bundle + licences
test/unit/               node:test unit tests
test/e2e/                DevTools-protocol browser driver and suites
docs/                    requirements, architecture, plan, validation, handovers
```
