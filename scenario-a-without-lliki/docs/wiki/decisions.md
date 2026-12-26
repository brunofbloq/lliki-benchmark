# Decisions

[Wiki index](index.md)

Collected from [architecture.md](../architecture.md), [requirements.md](../requirements.md),
the [handover notes](../handover/) and the git history. "None named" means the records give
no alternative; "Not recorded" means they give no reason.

## Core decisions (stage 1)

| ID | Decision | Reason | Alternatives named |
|---|---|---|---|
| D-01 | Generator in Node.js (CommonJS, 20 or newer), no framework or bundler | One language for generator and browser code; standard library covers files, CLI and tests | Python (no Markdown library on the machine; vendoring needs two packages and a second language); static site generators (multi-page output, heavy, little control over DOM hooks) |
| D-02 | `markdown-it` 15.0.3, committed as one file in `vendor/` | Established CommonMark parser with tables; token stream eases section building and link rewriting; builds offline with no `npm install` | 14.4.0 and 15.2.1 were inspected; 15.2.1 was passed over as one day old |
| D-03 | No npm dependencies; browser tests use an own DevTools-pipe driver (revised in stage 4) | Small repo, no install or network step, real key and mouse events | `playwright-core` (planned in stage 1, never installed) |
| D-04 | Render Markdown at build time | Readable without JavaScript and works from `file://` | Parsing in the browser |
| D-05 | Separate `app.css`, `app.js`, `search.js` as classic deferred scripts | ES modules and `fetch` do not work over `file://`; separate files allow a strict CSP without hashes | ES modules, `fetch` |
| D-06 | Search walks the rendered DOM | Content is already in the page; an index would duplicate it and could drift | Prebuilt index |
| D-07 | `html: false`, the default link validator and a CSP `meta` tag | Raw HTML shows as text, `javascript:` URLs are refused, CSP is a second barrier | None named |
| D-08 | No syntax highlighting, web fonts or icon library | Not required; keeps output small | None named |
| D-09 | Excluded files are never read, linked or copied, including through symlinks and asset links | Privacy is a test point: `private/` and `*.draft.md` must not leak | None named |

UI frameworks were also rejected as not needed.

## Output, ids and assets

| Decision | Reason |
|---|---|
| Ids are `<docSlug>--<anchor>` | They do not change when another document is added or renamed, and the anchor is what authors already write in `file.md#anchor` links |
| Only listed asset extensions are copied, and suspect SVGs are refused | A copied `.html` or `.js` file could run on the hosting origin |
| Table alignment is written as a class | The CSP blocks inline `style` |
| A non-empty output folder needs the `.wiki-viewer-output` marker | The build deletes old output, so a wrong `--out` must not destroy user files. The accepted risk is that a pre-filled folder is refused |

## Decisions made during implementation

| Stage | Decision | Reason | Alternative named or replaced |
|---|---|---|---|
| 2 | Assign all ids before resolving any link | A link in one document can point to a later one | None named |
| 2 | Asset copy removes the destination and sets mode 0644 | Inputs are read-only and overwriting a read-only copy failed | Plain overwrite |
| 3 | Keep navigation in `app.js`; build contents from section metadata | No second Markdown parse | A separate `nav.js` (named in the stage 2 handover); parsing the HTML |
| 3 | Binary search of live heading positions for scroll tracking | Avoids a linear scan each frame and stale offsets after reflow | Linear scan; cached offsets |
| 3 | Native fragments for jumps, resolved through `:target` | Browser handles Back and encoded ids | None named |
| 4 | `search.js` and `app.js` communicate only through the DOM | Contents expansion stays owned by one script | `search.js` changing hidden state itself |
| 4 | A closed branch is forgotten only when the reader leaves it | Otherwise the next scroll reopened a collapsed match branch | Stage 3 rule: drop it for any branch off the active path |
| 4 | On small screens the search bar is a second header row | Without the added padding a match in the first heading was hidden | None named |
| 5 | Resolve the real path of every asset | A symlinked asset could copy a file from `private/` | Checking only the link's own path |
| 5 | Empty inline favicon | Stops the `/favicon.ico` 404 on static hosts | None named |
| 5 | JavaScript-off test strips the script tags from a copy | The emulation flag also blocks the driver's own evaluation | `Emulation.setScriptExecutionDisabled` |
| 6 | Headings in quotes and lists get a section and contents link, scoped to the container | One section per heading, per the test contract; keeps HTML valid | Stage 2 rule: id only, no section |
| 6 | Resolve existing ancestors and delete old entries before writing | Prevents writes through stale symlinks or hard links | Writing first and pruning stale files |
| 6 | One exclusion predicate for documents and assets, applied to parents and real paths | Aliases must not bypass exclusions | None named |
| 6 | A missing CLI value is a usage error | A broken `--config` must not silently drop the user's exclusions | Falling back to defaults |
| 6 | Split the fragment off before URL-decoding; fragment table without a prototype | Keeps `%23` in filenames; names such as `constructor` match only real headings | None named |

## Visual design

The design follows an analysis of Arc by getdesign.md, taking principles and tokens rather
than the page. Recorded deviations:

| Deviation | Reason |
|---|---|
| Darker muted greys than `#7f7f7f` and `#999999` | Those fall below AA contrast on white |
| Body weight 400 instead of 350 | System fonts turn faint |
| Smaller type scale | Documentation, not a landing page |
| One warm highlight colour | Matches must be visible on a monochrome page |
| A header exists | Required by the layout |

## Readings of unclear requirements

These are the project's own interpretations, not part of the frozen requirements.

| ID | Reading |
|---|---|
| I-01 | At load with no hash or scroll, the first section is highlighted but not expanded |
| I-02 | Exactly one contents link has `aria-current`; its ancestors get `data-active-ancestor` |
| I-03 | A match spanning text nodes counts once |
| I-04 | An empty document gets a section titled from the file name |
| I-05 | A document that does not start with a heading gets a title heading |
| I-06 | Headings in quotes or list items get an id, section and contents link (revised in stage 6) |
| I-07 | External images are shown as links, not loaded |
| I-08 | Wiki name: config `title`, else first heading, else folder name |
| I-09 | No accent folding |
| I-10 | A filled dot marks a matching section; a hollow dot marks a matching subsection |
| I-11 | The first match in page order is current after typing |
