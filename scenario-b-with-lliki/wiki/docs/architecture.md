---
title: "Architecture"
created: "2026-12-24"
updated: "2026-12-24"
tags: []
---

# Architecture

Status: steps 1–5 implemented (TASK-002 through TASK-006); README and the acceptance pass pending.
Rationale is in [[decisions|Decisions]]; inputs and interpretations in [[docs/requirements-analysis]]; build order in [[docs/implementation-plan]].

## Stack

- Generator: Node.js (>= 20; developed on 26.13.1), plain CommonJS, no build step, no transpiler.
- Markdown: `markdown-it` 15.2.1, vendored as its self-contained UMD bundle. No runtime `node_modules`, so `build.sh` works on a clean offline checkout.
- Client: hand-written vanilla JavaScript and CSS. No framework, no search index library.
- Tests: `node:test` for the generator; browser tests drive the system Chromium over its DevTools pipe, with no dependencies (DEC-007).

## Repository layout (target)

```text
build.sh                  exec node src/cli.js "$@"
src/cli.js                arguments, exit codes, orchestration
src/config.js             defaults, config file, glob matching
src/discover.js           walk, include/exclude, ordering
src/document.js           parse, front matter, section tree, ids
src/links.js              link and asset resolution
src/render.js             section HTML, TOC HTML, page template
src/output.js             safety checks, clean, write, manifest
src/client/toc.js         scroll spy, expand/collapse, mobile drawer
src/client/search.js      matching, marks, navigation, shortcuts
src/client/reader.css
vendor/markdown-it.umd.min.js, vendor/markdown-it.LICENSE, vendor/README.md
test/unit/, test/e2e/, test/fixtures/
README.md, package.json
```

## Pipeline

```text
config -> discover -> parse all documents -> assign ids -> resolve links/assets -> render -> write
```

Two passes are required: every id must exist before any cross-document link is rewritten. Everything is rendered in memory before the output directory is touched.

### Discovery, rules and ordering

- Documents: `*.md`, `*.markdown`.
- Default exclusions, case-insensitive, at any depth: `private/**`, `*.draft.md`, dot files and dot directories, `node_modules/**`.
- Symlinks are skipped with a warning (they can lead into excluded or outside content).
- Exclusions apply to assets as well as documents.
- Default order, per directory: `index.md`, `README.md`, `overview.md` first, then files and folders by natural code-point order (never locale-dependent).

### Configuration (`--config <file>`, JSON)

| Key | Meaning |
|---|---|
| `title` | Wiki name. Default: first H1 of the first document, else the wiki directory name. |
| `include` | Globs for documents. Default `**/*.md`, `**/*.markdown`. |
| `exclude` | Extra exclusion globs, added to the defaults. |
| `order` | Globs listed first, in this order; the rest follow the default order. |
| `useDefaultExcludes` | Default `true`. Setting `false` is the only way to publish private or draft files. |

Globs support `*`, `**` and `?`, implemented in `config.js`. A malformed file or unknown key is a build error.

### Parsing and safety

- `markdown-it` with `html: true` so raw HTML is recognised as such; the `html_block` and `html_inline` renderers then **escape** it and drop HTML comments. Raw HTML is never emitted.
- `linkify` and `typographer` off. Tables and strikethrough are built in.
- Allowed link schemes: `http`, `https`, `mailto`, `tel`, plus relative and fragment links. Anything else renders as text.
- Leading `---` front matter is removed; only `title` is read.
- Text is normalised to NFC.

### Sections and ids

- Each heading token opens `<section data-section>`. A stack closes sections of equal or deeper level, so nesting mirrors heading levels even when levels are skipped.
- A document that does not start with an H1 (including an empty one) gets a synthesized H1 from front matter `title` or the file name.
- Headings inside blockquotes or list items open scoped sections closed before the container ends. Contents uses the same section depths (DEC-009).
- Document id: slug of the relative path without extension (`02-architecture-overview`). Heading id: `<document id>--<heading slug>`. Repeats get `-1`, `-2`; a global set guarantees page-wide uniqueness, including template ids (prefix `wv-`).
- Slug: lowercase, keep Unicode letters and numbers, `-` and `_`, spaces to `-`.
- Ids are prefixed per document, so adding a heading in one document never renumbers anchors in another.

### Links and assets

| Source reference | Output |
|---|---|
| `other.md` | `#<document id>` |
| `other.md#frag`, `#frag` | Heading id, via a per-document GitHub-style slug map |
| Known document, unknown fragment | `#<document id>`, class `link-missing-anchor`, build warning |
| Missing or excluded target | `<span class="link-broken">`; the target path is not written to the output |
| Link to a folder | Its index document, if any |
| Local image or other allowed file | Copied to `files/<wiki-relative path>`, URL percent-encoded |
| Missing image | Placeholder element with the alt text, no `<img>` |
| Remote image | A normal link showing the alt text (no runtime request) |

Local paths and fragments are decoded separately. External URLs preserve encoded delimiters. A target must stay inside the real wiki root, pass the exclusion rules and have an allowed extension (png, jpg, jpeg, gif, webp, avif, svg, pdf, txt, csv, json). SVG screening is heuristic, repeated each build, and not a substitute for trusted assets.

### Output

```text
<out>/index.html                 CSS and JavaScript inline
<out>/files/...                  referenced assets only
<out>/.wiki-viewer-manifest.json list of produced files
```

- Refuse to build if the output equals, contains or is inside the wiki (compared by real path).
- Refuse filesystem roots and directories with a top-level `.git`. Otherwise clear the output even without a manifest (DEC-008).
- Deterministic: same input and config give byte-identical output (no timestamps).
- Content-Security-Policy meta tag: `default-src 'none'`, hashes for the inline script and style, `img-src 'self' data:`, `base-uri 'none'`, `form-action 'none'`. Verified on `file://` (see [[lessons_learned]]). No inline `style=` attributes may be emitted: rewrite `markdown-it` table alignment styles to classes.

## Page structure

```text
header
  span[data-wiki-name]   button[data-search-toggle aria-label="Search"]
  div[data-search-panel]  input[data-search-input]  [data-search-count]  [data-search-position]  [data-search-empty]  prev  next  close
  button[data-menu] (Contents, small screens)
main[data-content]
  section[data-section] > h1#id, content, section[data-section] > h2#id ...
nav[data-toc]
  ul > li > (button[aria-expanded] if children) a[href="#id"] + ul
```

Navigation precedes main for keyboard access. All content and TOC entries are static HTML. Without JavaScript the page is readable and the TOC is fully expanded.

## Client behaviour

### Scroll spy and TOC (`toc.js`)

- Active heading: the last heading whose top is at or above the activation line (header height + 32px); the first heading when none is. Computed on scroll and resize, throttled with `requestAnimationFrame`.
- `main` gets enough bottom padding for the last heading to reach the line.
- `scroll-margin-top` is header height + 16px, so a clicked heading becomes the active one.
- Exactly one link has `aria-current="true"`; its ancestors get a path class.
- A node is expanded when manually expanded, on the active path, or an ancestor of a search match. A user's collapse overrides the automatic reasons until that reason ends.
- Links are plain anchors: no reload, native history and direct URLs. Re-align to the hash once on `load`.
- Below 900px the TOC is a right-hand drawer, closed by default, closing after a link is chosen or on `Esc`.

### Search (`search.js`)

- Searches the live DOM of `main`; elements marked `data-search-skip` (generator notes) are ignored.
- Text is concatenated per block (heading, paragraph, list item, cell, `pre`), so matches cross inline elements but not blocks. `<br>` counts as a line break.
- The query is NFC-normalised, trimmed and regex-escaped, spaces become `\s+`, flags `giu` (case-insensitive without changing string offsets).
- Each match is wrapped in one or more `mark[data-match="<n>"]`; all marks of the selected match have `data-current="true"`.
- Typing selects the first match and scrolls it to the centre (instantly); next and previous wrap around.
- `[data-search-count]`: `0 matches`, `1 match`, `N matches`; empty for an empty query. The position ("2 of 5") is `[data-search-position]`.
- TOC links: `data-has-match="own"` for a section whose own text matches, `"child"` for its ancestors.
- `search.js` tells `toc.js` through a `wiki:search` event on the nav. `toc.js` expands branches with flagged descendants, saves the manual expansion state when a query starts and restores it when the query is emptied.
- `Ctrl/Cmd+K` opens; `Enter` and `Shift+Enter` move (from the input or an unfocused page); `Esc` closes. Emptying or closing unwraps marks and calls `normalize()`.
- On small screens `Esc` first closes an open contents drawer, then search.
- Layout: the panel replaces the toggle in the header centre; below 900px it takes a second header row (`--bar` grows), leaving Contents reachable.

## Design

- Monochrome chrome: white canvas, `#0b0b0b` primary, `#262626` headings, hairline `#e3e3e3`; muted text no lighter than `#6f6f6f`.
- Display headings: Georgia or system serif with tight tracking (DEC-006). Body: `Inter` if installed, else system sans, 16–17px, reading width about 70ch. Code: system monospace.
- Radii 5/8/12px, pill search control, soft ring and shadow on floating surfaces only.
- Distinct identity: black capsule marks the active TOC entry; current search match is white on black, other matches a light grey fill with a dark underline.
- Wide tables and code scroll inside their own container; the page never scrolls sideways on mobile.
- Transitions about 150ms, disabled under `prefers-reduced-motion`. Visible focus rings.

## Known limits of the design

- Wikilinks `[[..]]`, footnotes and task-list checkboxes are not rendered specially.
- No syntax highlighting.
- Search is synchronous over the DOM; very large wikis may lag on one-character queries.
- One page holds everything, so size grows linearly with the wiki.

## Needs validation during implementation

- [x] `markdown-it` 15.2.1 UMD bundle loads under plain `require()` from CommonJS and its SHA-256 matches the pin (2026-12-24).
- [ ] CSP behaviour over HTTP and file URLs for the complete reader (`file://` covered by `test/e2e`: no console errors, no external requests; HTTP not tested).
