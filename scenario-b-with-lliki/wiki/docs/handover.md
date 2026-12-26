---
title: "Handover"
created: "2026-12-24"
updated: "2026-12-24"
tags: []
---

# Final acceptance and handover

Stage 6/6 complete, 2026-12-24. No planned work remains. Start with the root
README and [[docs/architecture]] for maintenance. See [[decisions]] DEC-008
(build-owned output) and DEC-009 (container-scoped sections).

## Review and validation

Implementation commit `4c01b4e`: `src/render.js` now links attachments and
includes quote/list headings in sections and Contents; `src/links.js` preserves
encoded delimiters, resolves root-folder links and rechecks SVG on rebuild.
`src/discover.js` honors empty include; `src/output.js` protects filesystem
roots. Regressions in `test/unit/build.test.js`. HTTP test cleanup now registers
before browser launch.

Node 26.13.1: `node --test test/unit` **68/68**; Chromium 159:
`node --test test/e2e` **5/5**, no skips. Both used a short relative
`TMPDIR=.review` (create it first); an absolute worktree temp path initially
exceeded Chromium's Unix socket length. Browser cases cover 1280×800 and
390×844, local file and loopback HTTP, with external host resolution blocked.

Results apply only to this implementation, using the supplied requirements,
test contract and local suites, not an external evaluator or other implementation.

| Criterion | Result and evidence |
|---|---|
| AC-04 | Pass — frozen build: 12 documents, one asset; frozen.test.js checks unchanged input, exclusions, deterministic regeneration and stale removal. |
| AC-05 | Pass — contract.test.js: continuous page, 52 section targets and matching hierarchical links; mobile drawer. |
| AC-06 | Pass — contract.test.js and toc.test.js check current subsection, automatic expansion, collapse and manual expansion. |
| AC-07 | Pass — live in-page navigation without reload and deep links on file/HTTP. |
| AC-08 | Pass — seven visible reconcile matches, highlighted text, flagged and expanded Contents; search.test.js covers split inline text. |
| AC-09 | Pass — search.test.js and contract.test.js cover counts, shortcuts, wraparound, empty feedback and clearing. |
| AC-10 | Pass — browser request assertions and local asset loading, no external runtime dependencies. |
| AC-11 | Pass by source review against frozen Arc reference and browser layout checks — reader.css uses neutral tones, system typography, bounded width, rounded controls and responsive navigation; not pixel-level certification. |
| AC-12 | Pass for available contract checks — hooks, builds and interactions in frozen.test.js and test/e2e; external evaluation not run. |
| AC-17 | Pass — README example built; clean Git export of build.sh, src and vendor generated identical frozen index.html without node_modules or installation. |

## Known issues and limits

- Frozen sources lack screenshot-reconcile.png, not-written-yet.md and the
  no-such-heading fragment. Expected warnings; placeholder, inactive text and
  document fallback respectively. No source modifications needed.
- Synchronous, block-local rendered-text search may lag on large pages.
  It omits attribute values; split marks share an occurrence id.
- Chromium only; Firefox, Safari, physical macOS shortcuts and real IME
  composition remain unverified. No full accessibility audit.
- Use trusted attachments; SVG screening is heuristic. Keep output dedicated:
  cleanup is destructive and replacement is not atomic.
