# Known issues and limitations

[Wiki index](index.md)

## Found while writing this wiki (2026-12-24, not fixed)

### Some symlinks inside the wiki are silently skipped

The architecture record (§4.3) says a symlink is followed if its real path is inside the
wiki and its target passes the exclusion rules. The code in
[src/discover.js](../../src/discover.js) requires the target to be inside the **folder that
holds the link**, not inside the wiki root.

Reproduced with a scratch wiki containing `b/shared.md`:

| Link | Result |
|---|---|
| `child-link.md` at the root, pointing to `b/shared.md` | Published |
| `a/sibling-link.md`, pointing to `../b/shared.md` | Not published, no warning |

This errs on the side of leaving content out; no excluded file is exposed by it. Asset
links are checked against the wiki root, so documents and assets behave differently.

### Records that differ from the code

| Record | Says | Code |
|---|---|---|
| Architecture §3 | `package.json` has a `playwright-core` dev dependency | It has none (see decision D-03) |
| Architecture §4.2 | Exclusion is case-insensitive | Only the built-in `private` and `*.draft.md` rules are; user globs and `node_modules` are case-sensitive. The README says user globs are case-sensitive |

### Unused helpers

`makeIdFactory` and `makeAnchorCounter` in [src/slug.js](../../src/slug.js) are not used by
the generator: [src/render.js](../../src/render.js) has its own id logic. A change to id
rules must be made in `render.js`.

## Recorded limitations

### Search

- No accent folding: `cafe` does not match `café`.
- A match never spans two blocks (paragraph, list item, cell, code block).
- The count shows the total, not the position of the current match.
- No cap on marked matches. One recorded run on a generated wiki (200 documents, 2200
  sections) took 109–165 ms for 2000 matches and 561 ms for 68000.
- Image alt text is searched only where it is shown as text.

### Navigation

- After a search result is centred, the active contents link can name the preceding
  section, because it follows the top of the viewport.
- Without JavaScript the content stays readable, but there is no search, and the contents
  disclosures and mobile drawer do not work.

### Output and safety

- Rebuilds are not atomic. A disk error can leave a partial site; fix the cause and rerun.
- A rebuild removes everything in the output folder except the marker. Keep it dedicated.
- A non-empty folder without the marker is refused.
- The SVG check is a text filter, not a sanitiser. Publish only trusted SVG files.
- `useDefaultExcludes: false` can publish private and draft files.
- Changing a document's path changes its section ids, which breaks saved links.

### Testing and platforms

- Node 20 is the stated minimum, but only 26.x has been tested.
- Browser validation covers Chromium only.
- The test driver defaults to `/usr/bin/chromium`. Browser tests skip if the binary is
  missing, so check the output for "skipped".
- Chromium once stalled with a long temporary path; a short `TMPDIR` fixed it.
- Some tests use a dataset outside the repository at an absolute path written into the test
  files. They skip on a machine without it.
- The records claim no results from a second implementation or a hidden evaluator.
