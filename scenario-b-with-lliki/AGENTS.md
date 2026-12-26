# Working agreement

This workspace is a git repository and has the LLIKI knowledge tool installed (`lliki`).
Each stage is a fresh agent session. You will not have the previous session's conversation;
use LLIKI and the repository to recover context.

## Project records

Record requirements, architecture and decisions, tasks, findings, and validation results
with LLIKI (`lliki --help`, and the `lliki init` output in this workspace). Use the wiki that
LLIKI maintains in this repository for project knowledge.

## Handover

Before you finish a stage, record the handover with LLIKI: status, decisions made, completed
and remaining tasks, known issues and limitations, relevant source files, and the last
validation results.

At the start of a stage, recover context with LLIKI and the repository (git log, git status)
before changing any code.

<!-- lliki:managed:start id=generic-agent-contract -->
# Repository Agent Instructions

This section is the stable repository-wide contract for coding agents.

When resuming active local work, read `wiki/tasks/scratchpad.md` first. If it names
an active task, read that task, verify the snapshot, load only relevant focus
files, and continue from the next action.

For new work, missing scratchpad, inactive scratchpad, or workstream switches,
start from `wiki/wiki-index.md` and follow only relevant links. Follow named
folder indexes before scanning folders. Follow
`wiki/wiki-rules.md` when maintaining project knowledge.

Use `wiki/tasks/scratchpad.md` as the only local handover file. Keep it bounded,
overwrite obsolete information, and never store terminal transcripts or copied
task specifications there.

Use the `lliki` CLI internally for mechanical inspection, validation, context
routing, template synchronization, or index refresh when
it is
available. The user should not need to invoke it during normal development.

When running `lliki` from a script or non-interactive agent, set
`LLIKI_NO_INPUT=1` (or pass `--non-interactive`) so a prompt fails fast
instead of waiting for terminal input. Supply content explicitly with inline
text, `--file` or `--stdin`.

## LLIKI Maintenance Loop

Edit ordinary wiki Markdown directly under repository rules; use the `lliki` CLI
for IDs, records, locks, indexes and validation:

- create/start a task: `lliki task -n "Title" --json`, `lliki task start <id>`
- export task context: `lliki context --task <id> --format json`
- create a maintained doc: `lliki doc -n "Title"`
- record a decision or lesson: `lliki decisions new --title "..."`,
  `lliki lessons new --title "..."`
- append a task result: `lliki append TASK-... --heading Result --file result.md`
- complete a task: `lliki task complete --json`
- validate: `lliki doctor --strict --json`, `lliki index --check --json`

Run non-interactively with `LLIKI_NO_INPUT=1` (or `--non-interactive`); `--json`
output is compact.
<!-- lliki:managed:end id=generic-agent-contract -->

## Benchmark environment (scenario B)

- The `lliki` CLI is not on PATH. Invoke it by absolute path: `tools-b/venv/bin/lliki`.
- Frozen read-only inputs are at `inputs/`.
