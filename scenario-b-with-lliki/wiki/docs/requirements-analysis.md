---
title: "Requirements Analysis"
created: "2026-12-24"
updated: "2026-12-24"
tags: []
---

# Requirements Analysis

Status: analysis for a planned product; nothing is implemented yet (2026-12-24).

The frozen sources are authoritative and are not copied here:

- `inputs/requirements/REQUIREMENTS.md`: FR-01..03, UI/UX (section 4), technical requirements (section 5), AC-04..12, AC-17.
- `inputs/requirements/TEST_CONTRACT.md`: build command, output layout, DOM hooks, viewports.
- `inputs/design/arc-design-md.md`: Arc design analysis (third party, getdesign.md license).
- `inputs/wiki-dataset/`: the sample wiki.

`inputs/` means `inputs/`.

## Hard constraints from the test contract

- `./build.sh --wiki <dir> --out <dir> [--config <file>]`; exit 0 only on success.
- The wiki is never written to. Generation works without a network.
- Re-running regenerates the site and removes stale output files.
- Defaults exclude everything under `private/` and every `*.draft.md`.
- One page, `index.html`; no runtime request to an external host; relative assets resolve inside the output directory.
- DOM hooks listed in the contract (search controls, `section[data-section]`, `nav[data-toc]`, `mark[data-match]`, `aria-current`).
- Evaluation: headless Chromium, 1280x800 and 390x844, `file://` or local HTTP, network blocked.

The evaluator uses its own dataset, so behaviour must be general and not tuned to the sample.

## Dataset findings

12 documents are publishable, 2 must be excluded, 1 asset exists.

| Case | Where | Required handling |
|---|---|---|
| Excluded files with canary strings `PRIVATE-CANARY-7731`, `DRAFT-CANARY-5520` | `private/credentials.md`, `drafts/roadmap.draft.md` | Neither canary appears in any output file |
| Empty document | `06-notes/empty.md` | Gets a section with a synthesized heading and an "empty" note |
| Missing image | `06-notes/missing-asset.md` | No `<img>`; show a placeholder with the alt text |
| Link to missing document | same | Not a live link |
| Link to missing heading | same (`setup.md#no-such-heading`) | Falls back to the target document section |
| External link | same, `03-guides/setup.md` | Kept |
| Raw `<script>` and `<img onerror>` | `06-notes/unsafe-html.md` | Shown as inert text; following paragraph renders |
| `#` lines inside code fences | `03-guides/setup.md` | Not headings |
| Similar or repeated heading text ("Overview", "Notes", "Known issues") | several | Unique, stable ids |
| Cross-document links with and without fragments | several | Rewritten to in-page anchors |
| Relative image in a sibling folder | `02-architecture/overview.md` | Copied and rewritten |
| Non-ASCII text (Latin accents, Greek, Chinese, emoji) | `configuration.md`, `unicode.md` | Preserved in text, ids and search |
| Words split by inline markup (`**ledger** journal`) | several | Search matches across inline elements |
| Phrases split by soft line breaks | most documents | A space in the query matches any whitespace |

## Edge cases not in the sample that the design must still cover

Remote images (would cause a runtime request), skipped or repeated H1 levels, content before the first heading, documents without a heading, symlinks, asset paths escaping the wiki, links to excluded files, unsafe URL schemes, percent-encoded paths, output directory overlapping the wiki.

## Interpretations (ambiguities resolved by us)

| Topic | Interpretation |
|---|---|
| "Main sections" (FR-02) | Each document's top-level heading. Folders do not become sections, because the contract requires one section per heading. |
| Match count | Number of logical matches. A match crossing inline markup is several `mark[data-match]` elements sharing one `data-match` value, so element count can exceed the total. |
| Accent folding | Not done; the dataset states it is not required. |
| "Restore default state" | Marks removed and TOC expansion returns to the pre-search state. Scroll position stays where the reader is. |
| Header versus design reference | The reference says no header; section 4 and the contract require one. Requirements win. |
| Reference text colours | `#999999` and `#9f9f9f` on white fail WCAG AA, so muted text is darkened. |
