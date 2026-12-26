---
id: "TASK-006"
type: task
title: "In-page search"
status: completed
priority: normal
created: "2026-12-24"
updated: "2026-12-24"
tags: []
completed: "2026-12-24"
---

## Goal

Implement local search with highlighting, counting, keyboard navigation and reset.

Plan: [[docs/implementation-plan]] step 5. Design: [[docs/architecture]].

## Acceptance Criteria

- All FR-03 behaviour and search DOM hooks work, including matches across inline markup.
- Clearing the search restores content and TOC state.
- Browser tests pass.

## Result

Local search in src/client/search.js: centred toggle, live case-insensitive search, content and contents highlighting, expansion, count, previous/next, shortcuts, no-match feedback and restore.

## Validation

node --test test/unit 54/54; node --test test/e2e/search.test.js 2/2 at 1280x800 and 390x844 over file://; dataset builds identical, searches under 20 ms. HTTP serving and other browsers not tested.
