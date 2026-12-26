# Architecture

Decided in stage 1 (2026-12-24). Each decision has its
reason. Requirement readings `I-xx` are in `docs/requirements.md`, Part C.

## 1. Overview

A Node.js program reads a wiki folder and writes one static page. The browser code adds
navigation and search to HTML that is already complete.

```text
build.sh ─► src/cli.js ─► config ─► discover ─► render ─► page ─► output
                                                              │
                                                              ▼
                        <out>/index.html  app.css  app.js  search.js  wiki/<assets>
```

## 2. Decisions

| ID | Decision | Reason |
|---|---|---|
| D-01 | Generator in Node.js (CommonJS, Node 20 or newer), no framework, no bundler. | One language for generator and browser code; the standard library covers files, CLI and unit tests. Only Node 26.13.1 has been checked here. |
| D-02 | Parser: `markdown-it` 15.0.3, committed as one file in `vendor/`. | Established CommonMark parser with tables; token stream makes section building and link rewriting easy. Vendoring means `build.sh` works offline from a fresh checkout, with no `npm install`. |
| D-03 | Zero npm dependencies. Browser tests drive the system Chromium over the DevTools pipe (`test/e2e/browser.js`); revised in stage 4, `playwright-core` was never installed. | Small repo, no install or network step, real key and mouse events. |
| D-04 | Content is rendered at build time. The browser never parses Markdown. | Page is readable without JavaScript and works from `file://`. |
| D-05 | Separate `app.css`, `app.js`, `search.js` next to `index.html`, loaded as classic deferred scripts. | ES modules and `fetch` do not work over `file://`. Separate files allow a strict CSP without hashes. |
| D-06 | Search walks the rendered DOM; there is no prebuilt index. | All content is already in the page, so an index would duplicate it and could drift. |
| D-07 | `markdown-it` with `html: false`, its default link validator, and a CSP `meta` tag. | Raw HTML is shown as text, `javascript:` and similar URLs are refused, and CSP is a second barrier. |
| D-08 | No syntax highlighting, web fonts or icon library. | Not required. Keeps output small. Icons are inline SVG. |
| D-09 | Excluded files are never read, linked or copied, including through symlinks and asset links. | Privacy is a test point: `private/` and `*.draft.md` must not leak. |

Rejected: Python (no Markdown library on this machine; vendoring needs two packages and a
second language), static site generators (multi-page output, heavy, little control over
the DOM hooks), UI frameworks (not needed).

### Vendored parser

- Source: npm package `markdown-it@15.0.3`, file `package/dist/browser/markdown-it.umd.min.js`
  (100 786 bytes), saved as `vendor/markdown-it.umd.min.js`.
- SHA-256: `391f2aa638e75e6c7859d0a5c5650ef0956722a45998f17e05b83bc655778e1e`.
- `npm audit` reported 0 vulnerabilities on 2026-12-24. 15.2.1 is newer but was one day old.
- Loads with `require()` while the file ends in `.js` and the package is `"type": "commonjs"`.
- The bundle inlines `mdurl`, `uc.micro`, `linkify-it`, `punycode.js` and `entities`. Add
  their licence notices to `vendor/LICENSES.md` together with markdown-it's (check each one).

## 3. Repository layout (target)

```text
build.sh                 executable; exec node "$(dirname "$0")/src/cli.js" "$@"
package.json             type commonjs; scripts: test, test:e2e; devDependency playwright-core
README.md
wiki.config.example.json
vendor/                  markdown-it.umd.min.js, LICENSES.md
src/cli.js               arguments, error messages, exit codes, warning summary
src/config.js            defaults, JSON config loading and validation
src/discover.js          walk, glob rules, symlink checks, ordering
src/slug.js              slugs and unique ids
src/render.js            parse, section tree, link and asset resolution
src/page.js              HTML template, TOC, escaping
src/output.js            write files, copy assets, prune stale output
src/client/app.css
src/client/app.js        TOC state, scroll spy, hash navigation, mobile drawer
src/client/search.js     search UI, marking, match navigation
test/unit/               node:test
test/e2e/                browser.js (DevTools driver) and tests against a built site
test/fixtures/           small wikis made for tests
```

## 4. Build pipeline

### 4.1 Command line

`./build.sh --wiki <dir> --out <dir> [--config <file.json>]`. Relative paths are resolved
against the caller's working directory. Exit 0 on success (warnings allowed), 1 on a build
error, 2 on wrong usage.

### 4.2 Configuration

JSON, all keys optional. An unknown key or wrong type is an error.

```json
{ "title": "Harbor Ledger", "include": ["**/*.md"], "exclude": [], "order": [],
  "useDefaultExcludes": true }
```

- Globs (`*`, `**`, `?`) are matched against `/`-separated paths relative to the wiki.
- Default excludes: any folder named `private` at any depth, `**/*.draft.md`, names
  starting with `.`, `node_modules`. Exclusion is case-insensitive and wins over inclusion.
- User `exclude` adds to the defaults. `useDefaultExcludes: false` removes them; the
  README must warn that this can publish private files.

### 4.3 Discovery and order

Walk the wiki. A symlink is followed only if its real path is inside the wiki **and** the
target's relative path also passes the exclusion rules. Guard against cycles. Order is
deterministic: files matching `order` entries first, in that order; the rest by path,
segment by segment, `index.md` and `README.md` first in their folder, otherwise natural
(numeric-aware) code-point comparison. No locale-dependent comparison, no timestamps.

### 4.4 Parsing and sections

1. Read as UTF-8, strip a BOM, normalise to NFC, remove a leading YAML front-matter block
   (only a closed `---` block of `key: value` lines; `title` is used).
2. Parse to tokens with `html: false`, `linkify: false`.
3. Each `heading_open` starts a section. A stack by heading level nests them. The
   stack resets for each document, so sections never cross files. Level skips (h1 to h3)
   nest under the nearest lower level. The heading tag level is kept.
4. Apply I-04, I-05 and I-06. Stage 6: track the Markdown container level
   alongside heading rank. A quote or list item has a local outline under the
   surrounding section. Close it before its container ends to keep HTML valid;
   pass actual depth to the TOC so its hierarchy agrees even for quoted h1s.

```html
<main data-content>
  <article data-doc="02-architecture/overview.md">
    <section data-section data-level="1">
      <h1 id="02-architecture-overview--architecture">Architecture</h1> …
      <section data-section data-level="2">…</section>
    </section>
  </article>
</main>
```

The dataset gives 12 published documents and 52 sections (51 real headings plus one for
`06-notes/empty.md`).

### 4.5 Ids

`id = <docSlug>--<anchor>`.

- `anchor`: GitHub style from the heading's plain text: lower case, remove everything except
  `\p{L} \p{M} \p{N}`, space, `-`, `_`; each space becomes `-`; repeats inside one document
  get `-1`, `-2`; empty result becomes `section`.
- `docSlug`: the relative path without `.md`, `/` turned into `-`, same character rules.
- A page-wide set resolves any remaining collision with a further suffix.

Reason: ids do not change when another document is added or renamed, and the per-document
`anchor` is what authors already write in `file.md#anchor` links. Slugs never contain `:`,
so the app's own element ids can use an `app:` prefix.

### 4.6 Links and assets

| Markdown target | Output |
|---|---|
| `http:`, `https:`, `mailto:`, `//host` link | Kept, with `rel="noopener noreferrer"`. |
| Published `.md`, with or without `#anchor` | `#id` of the section or of the document's first section. |
| `#anchor` in the same document | `#id`. |
| Published `.md`, unknown anchor | Document's first section, `class="broken-link"`, warning. |
| Missing or excluded `.md`, or any missing file | No `href`: `<span class="broken-link">` with the link text, warning. |
| Existing, allowed asset | Copied to `<out>/wiki/<same relative path>`, URL-encoded relative link. |
| Missing image | `<span class="missing-asset" role="img">` showing the alt text. |
| External image | Link with the alt text (I-07). |

Targets are URL-decoded, resolved against the source file's folder (a leading `/` means the
wiki root) and must stay inside the wiki. Only referenced assets are copied, only if not
excluded, and only with these extensions: png, jpg, jpeg, gif, webp, avif, svg, pdf, txt,
csv, json. Reason: a copied `.html` or `.js` file could run on the hosting origin. For the
same reason an SVG containing `<script`, `on…=`, `javascript:` or `<foreignObject` is not
copied (this is a simple filter, not a sanitiser; record that in the README).
Table alignment must be written as a class, not `style=""`, or CSP blocks it.
Warnings name the source file and line's target, never the content of an excluded file.

### 4.7 Page and output

- CSP: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:;
  base-uri 'none'; form-action 'none'`. Checked over `file://` in Chromium 159: local CSS,
  script and SVG load; inline script is blocked. So no inline script, style or `on…=`.
- Escape the wiki name, file names and alt text in the template.
- The TOC is generated at build time from the same section tree.
- Safety before writing: refuse if `<out>` is the wiki, inside it, contains it, contains
  the repository, or is the filesystem root or home folder.
- `<out>/.wiki-viewer-output` marks a generated folder. A non-empty `<out>` without the
  marker is refused. Reason: pruning deletes every file the build did not produce, and a
  wrong `--out` must not destroy user files.
- Stage 6: resolve existing ancestors before creating output, compare canonical
  paths, require a regular marker for reuse, and remove old entries before
  writing. This prevents writes through stale symlinks or hard links. Rendering
  precedes cleanup, but disk writes are not atomic; rerun after an I/O failure.

## 5. Browser behaviour

### 5.1 Layout

Fixed header: wiki name (`header [data-wiki-name]`, not a heading element) on the left,
search button (`button[data-search-toggle]`, `aria-label="Search"`) centred. `main` has a
reading column of about 72ch. `nav[data-toc]` is fixed on the right at 900px and wider.
Below that it is a drawer opened by a "Contents" button, closed by Esc or selecting a link.
`main` gets bottom padding of about one viewport, so even the last short section can reach
the activation line. Wide tables and code blocks scroll inside their own box.

### 5.2 Navigation

- TOC: nested lists; each item has a link and, if it has children, a separate disclosure
  button with `aria-expanded`.
- Scroll spy: on scroll (once per animation frame) the active heading is the last one above
  a line just under the header. Set `aria-current="true"` on its link only (I-02) and keep
  that link visible inside the sidebar without scrolling the page.
- An item is expanded if the user opened it, or the user has not closed it and it is on the
  active path or contains matches. A "closed" override is dropped when the item leaves the
  active path or the query changes. Initial state follows I-01.
- Links are normal `#id` anchors, so there is no reload and Back works. Jumps are instant;
  CSS `scroll-margin-top` clears the header. Decode `location.hash` before looking up ids.
  Re-apply the hash target after `load`, because images can shift the layout.

### 5.3 Search

- Toggle or `Ctrl/Cmd+K` (with `preventDefault`) opens the input and focuses it.
- Input is debounced (about 80 ms). The query is trimmed, NFC-normalised, regex-escaped and
  matched with flags `giu`. Do not lower-case the strings: it can change their length.
  Outside `pre`, spaces in the query match `\s+`, so source line breaks do not matter.
- Text nodes under `main[data-content]` are grouped by their nearest block element (`p`,
  `li`, headings, `td`, `th`, `pre`, `blockquote`); each group is searched as one string,
  so matches can cross inline formatting (I-03).
- Every run first removes old marks and calls `normalize()`. Build marks with DOM methods,
  never `innerHTML`.
- `[data-search-count]`: `3 matches`, `1 match`, `0 matches`; empty without a query.
  `[data-search-empty]` shows only for a non-empty query with no match.
- The current match has `data-current="true"` (first segment only) and a class on all its
  segments. Next and previous wrap around and scroll the match to the middle of the view.
- TOC entries whose own content matches get `data-has-match`; their ancestors expand.
- `Enter` / `Shift+Enter` in the input move next / previous. `Esc` closes, clears, removes
  marks and search expansions, and returns focus to the toggle. Manual TOC state is kept;
  the scroll position stays where the reader is.

## 6. Visual design

Based on the Arc DESIGN.md analysis by getdesign.md (`inputs/design/arc-design-md.md`;
third-party, not affiliated with Arc). We take its principles and tokens, not its page.

| Token | Value | Use |
|---|---|---|
| ink / ink-soft | `#000000` / `#262626` | Text / headings |
| ink-muted | `#5f5f5f` | Secondary text |
| canvas / track / toggle | `#ffffff` / `#f7f7f7` / `#f4f4f4` | Page / sidebar and code / controls |
| hairline | `#e3e3e3` | Borders, table rules |
| primary | `#0b0b0b` | Active TOC capsule, current match (white text) |
| match | `#ffe9a3` | Other matches, TOC match dot |
| radius | 5, 8, 12, 32 px, full | Code, inputs, blocks, images, pills |
| spacing | 4, 9, 16, 24, 32, 72 px | Scale |

- Headings: `"Source Serif 4", "Newsreader", ui-serif, Georgia, serif`, weight 600, tight
  tracking. Body: `Inter, system-ui, sans-serif`, 17px, weight 400. Code: `ui-monospace,
  monospace`. Only locally installed fonts are used; no font files are shipped.
- Own identity: a quiet "ledger paper" reader. No hero, signatures, scallop or Dia glyph.

Deviations, with reasons: muted greys `#7f7f7f` and `#999999` are replaced (about 4.0:1 and
2.8:1 on white, below AA); body weight 400 instead of 350 (system fonts turn faint); smaller
type scale (documentation, not a landing page); one warm highlight colour (matches must be
visible in a monochrome page); a header exists (required by the layout).

Transitions are short and switched off under `prefers-reduced-motion`. Focus is always
visible.

## 7. Testing

- Unit (`node --test`): globs and exclusions, ordering, slugs, section nesting, link and
  asset resolution, unsafe input, output safety and pruning, determinism (two builds are
  byte-identical), wiki unchanged after build.
- Browser (own DevTools driver, system Chromium, `CHROMIUM_PATH` override): DOM hooks, scroll
  spy, hash links, search, shortcuts, both reference viewports, over `file://`, with all
  non-local requests failing the test.
- Fixtures are our own, including private/draft canaries. Also build the real dataset and
  check the canaries `PRIVATE-CANARY-7731` and `DRAFT-CANARY-5520` are in no output file.

## 8. Risks

| Risk | Handling |
|---|---|
| Evaluator machine has no Node or an old one. | `build.sh` checks and prints a clear message; README states the prerequisite. |
| Hidden dataset is large. | Linear build; debounced search; one pass per block. Measure with a generated wiki. |
| Evaluator pre-fills `<out>` before the first build. | Refused by the marker rule; accepted risk in favour of not deleting user files. |
| I-01, I-02 or I-03 read differently by the evaluator. | Each is isolated in one function and easy to change. |

## Stage 3 implementation notes (2026-12-24)

- Keep the existing deferred app.js output slot for navigation rather than rename
  it. Rebuild the nested lists from each document's ordered section metadata
  with the renderer's same level rule; no second Markdown parse.
- Native fragments and CSS scroll margins handle jumping; main :target lets
  Chromium resolve encoded IDs itself. The activation line is 32px below the
  header, 8px past the anchor landing point to tolerate fractional coordinates.
  Binary search of live heading rectangles avoids both a linear scan on every
  frame and stale offsets after reflow. Only the TOC scrollTop is adjusted to
  reveal the current link, so navigation state never pulls the page along.
- Manual pins and temporary closures are separate sets in app.js. Search will
  need to feed matching branches into update() rather than independently mutate
  hidden state, so active, manual and search expansion stay consistent.

## Stage 4 implementation notes (2026-12-24)

§5.3 is implemented as written, with these additions and refinements.

- search.js and app.js talk only through the DOM: search.js sets
  `data-has-match` / `data-has-child-match` on contents links and dispatches
  `search:change`; app.js clears its closed overrides and re-runs `update()`.
- A closed override is now dropped only when the reader *leaves* that branch.
  Dropping it for any branch off the active path (stage 3) would have reopened
  a collapsed match branch on the next scroll.
- On small screens the search bar is a second row under the header. While open,
  `--search-row` pads the content, offsets anchor landing and the drawer, and
  app.js measures the bar for the activation line. Without the padding a match
  in the first heading is hidden.
- The header is a `1fr auto 1fr` grid so the icon stays centred; the wiki name
  wraps to at most two lines.
- The toggle is `hidden` in the HTML until search.js runs. A close button exists
  for touch users; the toggle also closes.
- `Enter` / `Shift+Enter` act in the input only, so they never take over links
  and buttons. `Esc` closes the contents drawer first, then search.
- There is no cap on the number of marks (see `docs/validation.md` for timing).


## Stage 5 implementation notes (2026-12-24)

- §4.6 extended: asset resolution now realpaths every target and rejects it
  when the real path escapes the wiki root or lands on an excluded relative
  path. Discovery already guarded Markdown documents; the same rule was simply
  missing for images and files. `resolveTarget` takes `wikiReal` and
  `resolveAssetRealPath` from the build context.
- The template emits `<link rel="icon" href="data:,">`. Every browser probes
  `/favicon.ico` on static hosting; without it the site logs a 404 console
  error even though it made no page-declared request (the CSP allows no
  network anyway).
- Driver: the DevTools browser blocks name resolution for everything except
  `127.0.0.1`/`localhost`, so the HTTP-hosting tests can run while the
  no-external-request guarantee stays. Console log entries now carry their URL.
- §7 additions implemented as committed suites: `test/e2e/navigation.test.js`
  (hooks, TOC state machine, hash load including unicode, Back, keyboard-only,
  JavaScript-off copy of the built page, empty-wiki page) and
  `test/e2e/hosting.test.js` (served over local http, assets, clean console).
  The JavaScript-off check strips the two `<script>` tags from a copy
  (`nojs.html`) instead of using `Emulation.setScriptExecutionDisabled`,
  because that flag also blocks the driver's own `Runtime.evaluate`.


## Stage 6 review (2026-12-24)

- Use a shared exclusion predicate for document discovery and referenced
  assets, checking parents and real paths as well as aliases. Missing CLI
  values are usage errors so a broken config invocation cannot silently omit
  the user's exclusions.
- Split URI fragments before decoding to preserve encoded filename characters;
  use a prototype-free fragment table so names such as `constructor` resolve
  only to actual headings.
- Browser tests reject pending protocol requests on disconnect so launch
  failures cannot strand a local test server. Dataset cases skip explicitly
  without frozen inputs, leaving fixture tests runnable.
