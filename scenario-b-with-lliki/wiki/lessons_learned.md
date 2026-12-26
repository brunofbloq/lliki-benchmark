# Lessons Learned

Record only confirmed, reusable, and non-obvious findings.

<!--
## LL-001: Lesson title

- **Date:** YYYY-MM-DD
- **Observed behavior:** What happened
- **Root cause:** Confirmed cause
- **Resolution:** What fixed or mitigated it
- **Prevention:** What should be done differently next time
- **Evidence:** Logs, measurements, code, test, or specification references
- **Related tasks:** [[tasks/task-file]]
-->

## LL-001: markdown-it 15 has no dist/markdown-it.min.js

- **Date:** 2026-12-24
- **Observed behavior:** The package ships dist/markdown-it.cjs.js with external requires, plus dist/browser/markdown-it.umd.min.js (105 KB).
- **Root cause:** Package layout changed; the CJS build depends on entities, linkify-it, mdurl, punycode.js and uc.micro.
- **Resolution:** Vendor dist/browser/markdown-it.umd.min.js.
- **Prevention:** Inspect the packed tarball before vendoring a different version.
- **Evidence:** npm pack markdown-it (15.2.1); require() of a .cjs copy parsed a sample.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## LL-002: Hash-based CSP works on file:// in headless Chromium

- **Date:** 2026-12-24
- **Observed behavior:** Inline script and style with sha256 hashes ran, a relative SVG loaded with img-src 'self' data:, and a script injected at run time was blocked.
- **Root cause:** Hash sources do not depend on the origin; 'self' matched the sibling file image.
- **Resolution:** Use hashes rather than 'unsafe-inline'.
- **Prevention:** Keep a browser test that fails on CSP console errors.
- **Evidence:** Scratch spike on Chromium 159.0.8154.112; HTTP and data: fonts not tested.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## LL-003: wiki/tasks/scratchpad.md is a symlink out of the worktree

- **Date:** 2026-12-24
- **Observed behavior:** lliki task start set the task active but failed with 'Refusing to write through symlink'.
- **Root cause:** In this session worktree the scratchpad links to the main checkout.
- **Resolution:** The scratchpad was left untouched; handover lives in the committed wiki/docs/handover.md.
- **Prevention:** Read handover.md first; do not rely on the scratchpad or write through the link.
- **Evidence:** ls -la wiki/tasks/ on 2026-12-24.
- **Related tasks:** [[tasks/TASK-001-stage-1-requirements-analysis-and-architecture]]

## LL-004: markdown-it neutralizes dangerous URL schemes itself

- **Date:** 2026-12-24
- **Observed behavior:** [l](javascript:alert(1)) parses to a plain text token, no link_open at all; same for vbscript:, data:, file:. ftp: and intent:// still produce link_open.
- **Root cause:** MarkdownIt.normalizeLink rejects those protocols during inline link parsing.
- **Resolution:** Rely on the parser for those schemes (requirement 'renders as text' comes free); keep the own scheme allow-list in src/links.js for the remaining custom schemes and protocol-relative URLs.
- **Prevention:** Probe parser behaviour with a five-line script before writing defensive code for it.
- **Evidence:** test/unit/build.test.js 'unsafe schemes never become links'; probe on markdown-it 15.2.1.
- **Related tasks:** [[tasks/TASK-003-markdown-pipeline-sections-ids-links-and-assets]]

## LL-005: markdown-it token API gotchas when overriding renderers

- **Date:** 2026-12-24
- **Observed behavior:** Setting token.meta.wvLink crashed (meta is null by default); heading depth is not token.nesting (open tokens always have nesting 1); table alignment lives in the style attribute of th_open/td_open, not token.style.
- **Root cause:** Token class initializes meta to null; nesting toggles +/-1 while level tracks depth; the table plugin writes attrs directly.
- **Resolution:** Use t.meta = t.meta || {}; test top-level headings with token.level === 0; read the style attribute and re-emit it as a class.
- **Prevention:** Inspect parse output (type, attrs, level, meta) before writing a renderer rule.
- **Evidence:** src/document.js, src/links.js, src/render.js; npm test 51 passing.
- **Related tasks:** [[tasks/TASK-003-markdown-pipeline-sections-ids-links-and-assets]]

## LL-006: file:// hides browser behaviour that HTTP exposes (favicon, CSP)

- **Date:** 2026-12-24
- **Observed behavior:** All e2e passed over file://, yet the same page served over local HTTP produced a console error (Chromium's automatic GET /favicon.ico, 404) that no file:// test could ever surface.
- **Root cause:** file:// pages do not request favicons the way http pages do, and meta-CSP handling also differs per scheme; the offline host-resolver rules in the driver additionally blocked 127.0.0.1, turning the first HTTP attempt into an error page.
- **Resolution:** Added an inline <link rel="icon" href="data:,"> to the template and a test/e2e/http.test.js scenario; the driver gained allowLocalHttp to map localhost through the host rules.
- **Prevention:** Validate the generated site at least once over HTTP (the static-hosting path in the requirements), not only file://.
- **Evidence:** test/e2e/http.test.js; src/render.js template.
- **Related tasks:** [[tasks/TASK-008-stage-5-integration-bug-fixing-and-testing]]

## LL-007: Search-count expectations must reflect rendered text, not grep hits

- **Date:** 2026-12-24
- **Observed behavior:** Expected browser search counts derived from grep were wrong twice: 'reconcile' 8 vs 7 (the extra hit was inside the missing-image aria-label attribute) and 'naïve' 2 vs 3 (one hit lives in a code block, which is searched on purpose).
- **Root cause:** grep counts occurrences in raw HTML/source, including attribute values and markup, while the in-page search intentionally matches visible text nodes only; heading text also appears in the TOC, outside main.
- **Resolution:** Derive expectations from rendered text inside <main>, noting that code blocks are searched and attributes are not; assert format plus a reasoned exact count.
- **Prevention:** When a count mismatches, list the occurrences with context before declaring a defect.
- **Evidence:** test/e2e/contract.test.js search section.
- **Related tasks:** [[tasks/TASK-008-stage-5-integration-bug-fixing-and-testing]]
