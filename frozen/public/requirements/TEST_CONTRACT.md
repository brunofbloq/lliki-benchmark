# Test contract (frozen, identical for every implementation)

The evaluator runs your implementation against a dataset it controls. Only the
interface below is relied upon; how you build it is your choice.

## 1. Build command

The repository root must contain an executable `build.sh` that accepts:

    ./build.sh --wiki <wiki_dir> --out <out_dir>

- Exit code 0 on success, non-zero on failure.
- `<wiki_dir>` is read-only. The command must not write into it.
- `<out_dir>` is created if missing. Re-running the command regenerates the whole
  site and removes stale files from `<out_dir>` that the new build does not produce.
- With no `--config` argument, default inclusion and exclusion rules apply. They
  must exclude everything under `private/`, and every file whose name ends in
  `.draft.md`. Any other rule is your choice and must be documented in the README.
- Generation must not require the network.

## 2. Output

- `<out_dir>/index.html` is the single entry page. All wiki content is on this one page.
- All CSS and JavaScript are local files or inline. No runtime request to an external host.
- Relative asset references in the output resolve inside `<out_dir>`.

## 3. DOM hooks (stable selectors the evaluator uses)

| Hook | Requirement |
|---|---|
| `header [data-wiki-name]` | Element showing the wiki name. |
| `button[data-search-toggle]` | Opens the search input when activated. `aria-label="Search"`. |
| `input[type="search"][data-search-input]` | Search input. Visible after the toggle is activated. |
| `[data-search-count]` | Text showing the total number of matches, for example `3 matches`, `1 match`, `0 matches`. |
| `button[data-search-prev]`, `button[data-search-next]` | Previous and next match. |
| `[data-search-empty]` | Feedback element shown when a non-empty query has no matches. |
| `main[data-content]` | Container of all published content. |
| `section[data-section]` | One per heading. Nested to mirror heading levels. |
| `nav[data-toc]` | Hierarchical table of contents in the fixed right-hand sidebar. |
| `nav[data-toc] a[href^="#"]` | One link per section. Its `href` targets the `id` of the matching heading. |
| `mark[data-match]` | Each text match inside rendered content. The selected match has `data-current="true"`. |
| Active TOC link | Carries `aria-current="true"`. |

Every heading `id` is unique within the page.

## 4. Reference viewports and browser

- Desktop: 1280 x 800. Mobile: 390 x 844.
- Browser: Chromium, headless, the version on the evaluator machine.
- Tests run with network access blocked, except for the local `file://` or local HTTP server.
