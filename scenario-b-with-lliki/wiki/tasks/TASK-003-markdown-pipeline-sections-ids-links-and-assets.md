---
id: "TASK-003"
type: task
title: "Markdown pipeline: sections, ids, links and assets"
status: completed
priority: normal
created: "2026-12-24"
updated: "2026-12-24"
tags: []
completed: "2026-12-24"
---

## Goal

Render all published documents into nested sections with stable ids and safe links and assets.

Plan: [[docs/implementation-plan]] step 2. Design: [[docs/architecture]].

## Acceptance Criteria

- One nested `section[data-section]` per top-level heading; ids unique across the page.
- Internal links, fragments and images resolve; broken, excluded and remote references are handled as designed.
- Raw HTML is inert; canary strings are absent from the output; builds are deterministic.
- Works offline with no `node_modules`; unit tests pass.

## Result

Implemented plan step 2: vendored `markdown-it` 15.2.1 UMD (SHA-256 matches the plan pin, checked at load), `src/document.js` (front matter, NFC, section tree, document-prefixed unique ids, GitHub-style fragment map, synthesized H1), `src/links.js` (scheme allow-list, fragment/asset resolution, exclusion-aware targets, percent-decoding, unsafe-SVG rejection), `src/render.js` (escaped raw HTML, comments dropped, section nesting, alignment classes instead of inline styles). Sample-dataset build: 12 docs, 1 asset, canaries absent, anchors resolve, two builds byte-identical, 51 unit tests pass.

## Validation

2026-12-24: covered by unit tests (`test/unit/build.test.js`, `document.test.js`): ids unique (regex audit of built page), every `href="#..."` resolves, one nested `section[data-section]` per heading with balanced tags, raw `<script>`/`<img onerror>` escaped, HTML comments dropped, no `style=` attributes, missing images/excluded and missing link targets degraded, remote images link-only, unsafe SVG not copied, table alignment via classes, canaries `PRIVATE-CANARY-7731`/`DRAFT-CANARY-5520` absent from all output files, two builds byte-identical, runs with no `node_modules`.
