# Architecture Decision Log

This file is append-only. Supersede decisions; do not erase history.

<!--
## DEC-001: Decision title

- **Date:** YYYY-MM-DD
- **Status:** Proposed | Accepted | Rejected | Superseded
- **Context:** Why a decision was required
- **Options considered:** Alternatives evaluated
- **Decision:** What was decided
- **Consequences:** Benefits, costs, constraints, and follow-up work
- **Evidence:** Datasheet, measurement, code, test, or analysis references
- **Related tasks:** [[tasks/task-file]]
-->

## DEC-001: Node.js generator with vendored markdown-it

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** Needs an established parser, offline generation via build.sh, and few dependencies.
- **Options considered:** Python with markdown-it-py; Node with npm-installed dependencies; a static site generator framework
- **Decision:** Plain Node.js (>= 20) and markdown-it 15.2.1 vendored as its UMD bundle; vanilla client code; no build step.
- **Consequences:** One language for generator and client and no install step. Parser upgrades are manual. Node must be present.
- **Evidence:** build/test machine has Node 26.13.1; bundle probe parsed headings, raw HTML and links and rejected a javascript: link.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## DEC-002: Self-contained index.html with hash-based CSP and escaped raw HTML

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** The page must work from file:// without network and must not execute content from Markdown.
- **Options considered:** Separate CSS/JS files; an HTML sanitiser; disabling HTML in the parser
- **Decision:** Inline CSS, JS and font; CSP with hashes; recognise raw HTML and emit it escaped, dropping comments; copy only referenced assets.
- **Consequences:** No sanitiser dependency. Intentional HTML in Markdown is shown as text. No inline style attributes allowed.
- **Evidence:** CSP spike on Chromium 159 over file://, see lessons_learned.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## DEC-003: Sections per heading with document-prefixed ids

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** Anchors must be stable and unique across documents with repeated headings.
- **Options considered:** Global heading slugs with counters; folder-level grouping sections; content hashes
- **Decision:** Ids are <document-path-slug>--<heading-slug>; document H1s are the main sections; folders add no sections.
- **Consequences:** Anchors survive edits to other documents but change if a file is renamed. Long but readable URLs.
- **Evidence:** TEST_CONTRACT section 3 requires one section per heading.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## DEC-004: Search the live DOM and wrap matches in mark elements

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** Search must be local, highlight in place and satisfy the mark[data-match] hooks.
- **Options considered:** Prebuilt search index; CSS Custom Highlight API; per-text-node matching
- **Decision:** Per-block text concatenation over the DOM with a case-insensitive Unicode regex; no index.
- **Consequences:** No extra output and matches cross inline markup, which can yield several marks per match. Large wikis may lag.
- **Evidence:** TEST_CONTRACT section 3.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## DEC-005: Guarded output directory and additive exclusions

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** Stale files must be removed without risking deletion of unrelated data or publishing private files.
- **Options considered:** Always wipe the output; delete only previously listed files
- **Decision:** Wipe only an empty or manifest-marked directory outside the wiki; config exclusions add to the defaults unless useDefaultExcludes is false.
- **Consequences:** A pre-filled unrelated output directory makes the build fail on purpose.
- **Evidence:** TEST_CONTRACT sections 1 and 2.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## DEC-006: Use system fonts for the offline reader

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** Section 4 permits system fonts; no font files are included in the repository.
- **Options considered:** Bundle a licensed serif; Use local system families
- **Decision:** Amend the font part of DEC-002: Georgia or system serif for display, local sans and monospace elsewhere. No font requests.
- **Consequences:** Smaller offline output, with platform-dependent metrics.
- **Evidence:** src/client/reader.css; frozen requirements section 4
- **Related tasks:** [[tasks/TASK-004-page-template-design-and-responsive-layout]]

## DEC-007: Browser tests drive Chromium over the DevTools pipe

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** The plan called for playwright-core, which needs a network install; search needs verification in a real browser.
- **Options considered:** playwright-core dev dependency; own minimal client over --remote-debugging-pipe; simulated DOM only
- **Decision:** test/e2e/browser.js speaks the DevTools protocol with Node built-ins. Replaces the playwright-core plan; the DEC-001 stack is unchanged.
- **Consequences:** No install step or dependency. Chromium only; the client is small and ours to maintain.
- **Evidence:** test/e2e/search.test.js 2/2 pass on Chromium 159
- **Related tasks:** [[tasks/TASK-006-in-page-search]]

## DEC-008: Output directory is build-owned: clear foreign dirs, refuse repositories

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** The frozen test contract requires that re-running build.sh regenerates the whole site and removes stale files from the output directory. The stage-2 rule was to refuse any non-empty directory lacking our manifest, which fails when the directory holds another tool's output or pre-placed files.
- **Options considered:** Refuse foreign directories; always clear unconditionally; clear foreign directories but refuse those containing .git
- **Decision:** Treat --out as build-owned: empty it (manifest or not) before writing, and refuse only when it contains .git, so repositories are never erased.
- **Consequences:** Any output directory can be reused safely; a stray .git inside the output directory now blocks the build with a clear error instead of erasing history.
- **Evidence:** src/output.js prepareOutput; test/unit/frozen.test.js and build.test.js stale/foreign/repo cases pass.
- **Related tasks:** [[tasks/TASK-008-stage-5-integration-bug-fixing-and-testing]]

## DEC-009: Scope heading sections to Markdown containers

- **Date:** 2026-12-24
- **Status:** Accepted
- **Context:** Contract requires one section and contents link per heading, including quotes and list items.
- **Options considered:** Leave container headings out of Contents; Close inner sections at container boundaries
- **Decision:** Use a container-aware stack during rendering and reuse its depth for Contents.
- **Consequences:** Headings never close sections outside their quote or list item.
- **Evidence:** src/render.js; test/unit/build.test.js
- **Related tasks:** [[tasks/TASK-009-final-technical-review-and-acceptance-documentation]]
