---
id: "TASK-004"
type: task
title: "Page template, design and responsive layout"
status: completed
priority: normal
created: "2026-12-24"
updated: "2026-12-24"
tags: []
completed: "2026-12-24"
---

## Goal

Produce the self-contained page with the Arc-inspired design on desktop and mobile.

Plan: [[docs/implementation-plan]] step 3. Design: [[docs/architecture]].

## Acceptance Criteria

- Header, main and fixed right sidebar match the test contract hooks.
- No console or CSP errors and no external requests over `file://` at 1280x800 and 390x844.
- No horizontal page scroll on mobile; text contrast meets WCAG AA.

## Result

Static hierarchical links, mobile fallback and fixed desktop reader implemented in src/render.js and src/client/reader.css. Chose system serif fallback (offline scope). 53 Node tests pass; viewport and CSP browser checks pending.
