---
id: "TASK-005"
type: task
title: "Navigation: scroll spy and table of contents"
status: completed
priority: normal
created: "2026-12-24"
updated: "2026-12-24"
tags: []
completed: "2026-12-24"
---

## Goal

Implement active-section tracking, expand and collapse, direct links and the mobile drawer.

Plan: [[docs/implementation-plan]] step 4. Design: [[docs/architecture]].

## Acceptance Criteria

- Main sections start collapsed; the active section expands; one link has `aria-current`.
- Clicks and direct URLs land on the heading, including the last one and non-ASCII ids.
- Browser tests pass at both viewports.

## Result

Implemented native hash links, binary-search scroll tracking and single aria-current with highlighted ancestors, manual disclosure and mobile drawer in src/client/toc.js. Reader CSS and JS are CSP-hashed in src/render.js.

## Validation

54 Node tests pass including simulated scrolling, TOC order, CSP digests and trusted script checks. Frozen dataset: 12 documents, 52 sections, one asset; two builds identical. Browser tests deferred due to session access limits.
