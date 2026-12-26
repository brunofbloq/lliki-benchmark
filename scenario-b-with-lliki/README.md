# Static Wiki Viewer

Turn a UTF-8 Markdown directory into one scrollable, searchable page. Generation and reading work offline. No database or application server is needed.

## Install and build

Use a POSIX shell and Node.js 20 or newer. Check out the repository with its
[vendored markdown-it parser](vendor/README.md); no npm install is needed.
From the repository root, try the included example:

```sh
./build.sh --wiki test/fixtures/mini-wiki --out ./example-site
```

**Use a dedicated output directory. Every build clears its contents, even
unrelated files.** Keep it separate from the source wiki, repository and
configuration. Output overlapping the wiki, a filesystem root or a directory
with a top-level `.git` is refused. Generation reads sources without modifying
them. Run the same command after edits; stale output disappears. Failures
exit nonzero. The example deliberately contains broken references, so expect
warnings even on success.

Open `example-site/index.html` in a modern browser, or copy the output tree
to any static host. Keep `files/` beside the HTML for relative assets. Styles
and reader scripts are inline. Enable JavaScript for interactive features.

## Configure publication

All settings are optional. For example, save this as `viewer.json`:

```json
{
  "title": "Team handbook",
  "include": ["README.md", "guides/**/*.md"],
  "exclude": ["**/internal/**"],
  "order": ["README.md", "guides/setup.md"],
  "useDefaultExcludes": true
}
```

```sh
./build.sh --wiki ./handbook --out ./site --config ./viewer.json
```

- **title** defaults to the first document title, then the directory name.
  If the first heading isn't a body-level H1, the reader adds one using
  front matter `title` or the filename.
- **include** replaces the default `["**/*.md", "**/*.markdown"]`. Only these
  two Markdown extensions qualify. An empty array publishes no documents.
- **exclude** adds rules for documents **and assets**. By default, directories
  named `private` or `node_modules`, dot files and directories, and names ending
  in `.draft.md` are excluded at every depth. Symlinks and special files are
  skipped. **useDefaultExcludes: false** disables the default patterns and
  can expose private content. Review output before sharing.
- **order** promotes documents by first matching pattern, retaining discovery
  order within groups and putting unmatched files last. Discovery walks depth
  first, prioritizing `index.md`, `README.md`, then `overview.md` in each
  directory, then naturally sorting entries (2 before 10).

Patterns match whole wiki-relative paths case-insensitively. Use `/` as
separator; `*` and `?` match many or one character within a component,
`**` crosses directories and `**/` includes zero directories. Invalid JSON
and unknown keys fail the build.

Only referenced, non-excluded local assets are copied: PNG, JPG/JPEG, GIF,
WebP, AVIF, SVG, PDF, TXT, CSV and JSON. Document inclusion does not restrict
asset paths. Use relative links such as `[Setup](guides/setup.md#install)`.
Missing targets become text or placeholders; unknown fragments fall back to
the document. Remote images become links, not network requests. Raw HTML is
escaped and comments omitted. The SVG check rejects obvious scripting but is
not a sanitizer; publish only trusted attachments.

## Read and search

Scroll to follow the current heading in Contents. Select a link to jump and
copy the resulting fragment URL to share it. Use the chevrons to expand
branches manually. On small screens open **Contents** from the header.

Click the magnifier or press **Ctrl/Cmd+K**. Type to highlight results and
expand matching branches. **Enter** and **Shift+Enter** (or next/previous
buttons) cycle through results. Clear the query to remove marks and restore
manual navigation choices. **Esc** closes the drawer first if open, then search.

Search is local, case-insensitive and literal. It trims the query and matches
flexible whitespace in rendered text within a block, not across blocks or in
attributes. Counts are occurrences, not highlight elements: inline formatting
can split one occurrence into several marks sharing a `data-match` value.
Large pages may lag because search runs on each edit.

## Verify

Run `node --test test/unit` and `node --test test/e2e`. Browser tests require
Chromium (set `CHROMIUM` to its executable). Frozen tests require the original
dataset (set `FROZEN_WIKI` to its directory); check skip counts when inputs
are unavailable. See [acceptance results and limits](wiki/docs/handover.md).
