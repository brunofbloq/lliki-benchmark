# Static Wiki Viewer: knowledge wiki

Static Wiki Viewer turns a folder of Markdown files into a single static HTML page with a
hierarchical table of contents and in-browser search. It has no backend, no npm
dependencies and no network use at build time or at runtime.

This wiki was written on 2026-12-24 from the repository at commit `9289c4a`: its source,
tests, build files, README, `docs/` records and git history.

## Pages

| Page | What it covers |
|---|---|
| [Architecture overview](architecture.md) | Build pipeline, modules, browser behaviour, safety rules |
| [Decisions](decisions.md) | Recorded decisions, reasons and named alternatives |
| [Known issues and limitations](known-issues.md) | Recorded limits, plus gaps found while writing this wiki |
| [Build and test](build-and-test.md) | Prerequisites, commands, test suites, validation results |
| [Changelog by stage](changelog.md) | What each of the six stages changed |

## Status

The stage 6 handover reports all six stages complete, with no required local work left.
Limits remain; see [Known issues](known-issues.md).

## Source records

The wiki summarises these files. They hold more detail.

| File | Content |
|---|---|
| [README.md](../../README.md) | Installation, usage, configuration, limitations |
| [docs/requirements.md](../requirements.md) | Frozen requirements (Parts A, B) and readings of unclear points (Part C) |
| [docs/architecture.md](../architecture.md) | Design and per-stage implementation notes |
| [docs/plan.md](../plan.md) | Implementation plan and status |
| [docs/validation.md](../validation.md) | Commands run and results |
| [docs/handover/](../handover/) | One note per stage |
| [AGENTS.md](../../AGENTS.md) | Working agreement for the staged sessions |

Where the wiki and the source code disagree, trust the code.
