# Stage 3 of 6 — rendering and navigation (2026-12-24)

## Requirements status
FR-01 retained. FR-02, AC-05 through AC-07, section 4 reader layout and
non-search DOM hooks implemented. FR-03 and its controls explicitly deferred.

## Decisions made
Use existing app.js for navigation. Build nested lists per document, not by
parsing HTML. Follow I-01 and I-02: initial first link current but collapsed,
then expand the active path; one aria-current link plus data-active-ancestor.
Native fragments handle history and Unicode. See architecture §5 and stage 3 notes.

## Current implementation status
One continuous main, fixed header and right rail at 900px and above. Smaller
screens use Contents, dismissed by selection, Escape or interacting outside.
Disclosure buttons pin branches independently of scroll tracking.

## Completed and remaining tasks
Steps 5 and 6 done. Next add search controls and search.js (including output
wiring), integrate matching branches into app.js update(), preserve manual pins
and ignore data-empty. Then persistent browser tests, hardening and README.

## Known issues and limitations
No search yet. Content remains readable without JS but disclosures and drawer
require it. No full HTTP, network-blocked or keyboard-only pass yet. Stage 2
input and output safety limitations still apply.

## Relevant source files
src/page.js, src/client/app.css, src/client/app.js; test/unit/page.test.js
and test/unit/dataset.test.js. See src/cli.js and src/output.js for static files.

## Last validation results
53 unit tests passed. Dataset 12 documents / 52 sections / one asset.
Chromium desktop and mobile navigation smoke tests, layout review and Unicode
fragment check passed; see docs/validation.md for details and timing caveat.
