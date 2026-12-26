# Handover: stage 1 of 6 (requirements analysis and architecture)

Date: 2026-12-24.

## Requirements status

All of FR-01 to FR-03, design, technical requirements, the test contract and AC-04 to AC-17
are analysed and copied to `docs/requirements.md`. None is implemented. Readings of unclear
points are I-01 to I-09 in Part C.

## Decisions made

D-01 to D-09 in `docs/architecture.md`. In short: Node.js generator with no runtime npm
dependencies; `markdown-it` 15.0.3 vendored as one file; static HTML rendered at build time;
classic scripts so `file://` works; search over the DOM; strict CSP and `html: false`;
`playwright-core` for browser tests only.

## Current implementation status

Documentation only. No generator code, `build.sh`, `package.json` or vendored files.

## Completed and remaining tasks

Completed: plan step 0. Remaining: steps 1 to 9 in `docs/plan.md`. Start with step 1.

## Known issues and limitations

- Node is only checked at 26.13.1; the "Node 20 or newer" floor is untested.
- The vendored file is not in the repository yet. Step 1 needs registry access once
  (`npm pack markdown-it@15.0.3`); check the SHA-256 in §2 of the architecture.
- `playwright-core` is not installed; step 6 needs it (dev only).
- Planned limitations to put in the README: headings inside quotes or lists get no TOC
  entry; no accent folding; the SVG filter is not a sanitiser; asset extension allow-list.
- Risks are listed in §8 of the architecture.

## Relevant source files

- `AGENTS.md`: working agreement.
- `docs/requirements.md`, `docs/architecture.md`, `docs/plan.md`, `docs/validation.md`.
- Read-only inputs in `inputs/`:
  `requirements/`, `design/arc-design-md.md`, `wiki-dataset/`.

## Dataset notes (useful for tests)

- 14 `.md` files; 12 published. `private/credentials.md` and `drafts/roadmap.draft.md` hold
  canaries `PRIVATE-CANARY-7731` and `DRAFT-CANARY-5520`.
- Edge cases: `06-notes/empty.md` (0 bytes), `missing-asset.md` (missing image, missing page,
  missing anchor, external link), `unsafe-html.md`, `unicode.md`; "Overview" and "Known
  issues" style repeated or similar headings; `setup.md#notes` anchor link; `# comment`
  lines mentioned in `setup.md`; one SVG asset.

## Last validation results

See `docs/validation.md`, 2026-12-24: design spikes passed. No product tests exist yet.
