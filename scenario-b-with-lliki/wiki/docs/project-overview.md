# Project Overview

## Purpose and Scope

A generator that turns a directory of Markdown files into one static, searchable HTML page: continuous scrolling, hierarchical right-hand navigation, local search, Arc-inspired design. Out of scope: authentication, editing, databases, semantic or AI search, collaboration, deployment.

## Target and Architecture

Node.js generator run through `./build.sh`; output is read in Chromium (desktop and mobile widths) over `file://` or static hosting. See [[docs/architecture]].

## Current Phase and Durable Constraints

- Stage 1 of 6 (analysis and architecture) is done. No generator code exists yet. See [[docs/handover]].
- The test contract (build command, output layout, DOM hooks) is frozen.
- No runtime network access; the source wiki is read-only.

## Evidence

- `inputs/requirements/`
- [[docs/requirements-analysis]]
