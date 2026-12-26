# Architecture overview

[Wiki index](index.md)

A Node.js program reads a wiki folder and writes one static page. The browser scripts add
navigation and search to HTML that is already complete.

```text
build.sh ─► src/cli.js ─► config ─► discover ─► render ─► page ─► output
                                                                    │
                                                                    ▼
                        <out>/index.html  app.css  app.js  search.js  wiki/<assets>
```

## Modules

| Path | Role |
|---|---|
| [build.sh](../../build.sh) | Entry point; checks that `node` is on PATH, then runs the CLI |
| [src/cli.js](../../src/cli.js) | Arguments, exit codes, wiring of the steps, warning summary |
| [src/config.js](../../src/config.js) | Defaults, optional JSON config, strict validation |
| [src/discover.js](../../src/discover.js) | Directory walk, glob and privacy rules, symlink checks, ordering |
| [src/slug.js](../../src/slug.js) | GitHub-style anchors and document slugs |
| [src/render.js](../../src/render.js) | Parsing, section tree, ids, link and asset resolution |
| [src/page.js](../../src/page.js) | HTML template, table of contents, search controls, CSP |
| [src/output.js](../../src/output.js) | Output safety checks, writing, asset copy |
| [src/client/app.css](../../src/client/app.css) | Layout and visual design |
| [src/client/app.js](../../src/client/app.js) | Contents state, scroll tracking, hash navigation, mobile drawer |
| [src/client/search.js](../../src/client/search.js) | Search, match marking, match navigation |
| [vendor/](../../vendor/LICENSES.md) | The vendored `markdown-it` 15.0.3 bundle and licence texts |

## Build pipeline

1. **Configuration.** Optional JSON with `title`, `include`, `exclude`, `order` and
   `useDefaultExcludes`. An unknown key or a wrong type is an error.
2. **Discovery.** Walks the wiki and applies the exclusion rules, which win over `include`.
   By default it excludes any `private` folder (any case), `*.draft.md` (any case), names
   starting with `.` and `node_modules`.
3. **Ordering.** Files matching `order` come first. The rest sort by path, segment by
   segment, with `index.md` and `README.md` first in their folder, then numeric-aware and
   locale-independent comparison.
4. **Parse (render phase 1).** Each file is read as UTF-8, the BOM is stripped, the text is
   normalised to NFC and front matter is removed. A document that does not start with a
   heading gets one from the front-matter `title` or the file name. Every heading opens a
   `section`. Headings inside a quote or list item form a local outline that closes before
   the container ends.
5. **Resolve and render (render phase 2).** Runs after all ids exist, so a link can point
   to a later document.
6. **Page.** Builds the header, contents tree and search controls around one `<article>` per
   document. The wiki name is the config `title`, else the first heading, else the folder name.
7. **Output.** Checks the target, clears a previous marked build, writes the files and
   copies the referenced assets.

### Ids

A heading id is `<docSlug>--<anchor>`. The anchor is the GitHub-style form of the heading
text; repeats within a document get `-1`, `-2`. The document slug comes from the relative
path. A page-wide set resolves any remaining collision.

### Links and assets

| Markdown target | Output |
|---|---|
| `http:`, `https:`, `mailto:` or `//host` link | Kept, with `rel="noopener noreferrer"` |
| Published `.md`, with or without `#anchor` | In-page `#id` link |
| Published `.md` with an unknown anchor | First section of that document, marked broken, with a warning |
| Missing or excluded target | Inert `span`, with a warning |
| Allowed, existing asset | Copied to `<out>/wiki/<same path>` |
| Missing image | Placeholder showing the alt text |
| External image | A link with the alt text; the image is not loaded |

Allowed asset extensions: png, jpg, jpeg, gif, webp, avif, svg, pdf, txt, csv, json.

## Browser behaviour

- **Layout.** Fixed header. At 900px and wider the contents sit in a fixed right sidebar;
  below that they are a drawer.
- **Contents.** The active heading is found by binary search over live heading positions,
  once per animation frame. A branch is open if the reader pinned it, or if it is on the
  active path or holds matches and the reader has not closed it.
- **Search.** Debounced by 80 ms. It walks the text of the rendered page block by block, so
  a match can cross inline formatting but not two blocks. There is no index.
- **Between the scripts.** `search.js` sets `data-has-match` and `data-has-child-match` on
  contents links and dispatches `search:change`; `app.js` owns expansion.

## Safety rules

- Markdown is parsed with `html: false`, so raw HTML appears as text. Unsafe URL schemes
  are refused.
- The page carries a Content Security Policy starting from `default-src 'none'`, with no
  inline script or style.
- Excluded files are not published, including through symlinks and asset links.
- An SVG containing a script, event attribute, `javascript:` or `<foreignObject` is not
  copied.
- The output folder may not be the filesystem root, the home folder, the wiki, inside or
  around the wiki, or a folder containing the repository. A non-empty folder is reused only
  if it holds the `.wiki-viewer-output` marker.

## Testing layers

Unit tests (`node:test`) cover the generator. Browser tests drive the system Chromium over
the DevTools pipe through [test/e2e/browser.js](../../test/e2e/browser.js). See
[Build and test](build-and-test.md).
