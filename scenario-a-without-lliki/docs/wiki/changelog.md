# Changelog by stage

[Wiki index](index.md)

From the git log up to `9289c4a`, with detail from the [handover notes](../handover/). All
commits are dated 2026-12-24.

## Setup

- `fbf7eac` chore: seed workflow file (frozen). Adds `AGENTS.md`.

## Stage 1: requirements and architecture

- `403aeb0` docs: add requirements, architecture and implementation plan (stage 1)

Recorded the frozen requirements, chose a Node generator with a vendored `markdown-it`,
and wrote a nine-step plan. No product code.

## Stage 2: generator

- `7b8510d` feat: markdown-to-static-site generator (discovery, rendering, output)

Added `build.sh`, the vendored parser, configuration, discovery, slugs, rendering, page
template, safe output and 52 unit tests.

## Stage 3: navigation

- `05fea34` feat: add responsive hierarchical contents and scroll-aware fragment navigation
- `41238bb` docs: record stage 3 navigation decisions, validation and handover

Added the contents tree, scroll tracking, hash navigation and the mobile drawer. 53 unit
tests passed.

## Stage 4: search

- `427cf26` feat: add in-page search with match navigation and contents highlighting
- `95aa296` docs: record stage 4 search decisions, validation and handover

Added `search.js` and the own DevTools browser driver. 53 unit and 22 browser tests passed.

## Stage 5: integration and testing

- `121947d` fix: stop asset links that follow symlinks out of the wiki or into excluded files
- `d8dff0e` fix: declare an empty favicon; clear error for a missing wiki directory
- `7126884` test: add persistent browser suites for navigation, hosting and the dataset
- `a594676` docs: add README (usage, default rules, tests, limitations)
- `304a792` docs: record stage 5 integration validation, decisions and handover

Fixed an asset privacy leak and two smaller defects, added the navigation and hosting
suites and wrote the README. 56 unit and 60 browser tests passed.

## Stage 6: independent review and acceptance

- `66b5939` fix: protect wiki inputs and exclusions, scope nested headings and resolve encoded links
- `9289c4a` docs: document installation, final acceptance and stage 6 handover

Fixed output containment through aliases, writes through linked destinations, headings in
quotes and lists, encoded paths and fragment keys, exclusion through aliased folders,
missing CLI values and browser-test launch failures. 61 unit and 60 browser tests passed.
