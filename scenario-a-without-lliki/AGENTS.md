# Working agreement

This workspace is a git repository. Each stage is a fresh agent session. You will not have
the previous session's conversation, so the handover documents are how you recover context.

## Project records

- `docs/requirements.md`: copy the requirements you rely on from /inputs/requirements.
- `docs/architecture.md`: architecture and technical decisions, with the reason for each.
- `docs/plan.md`: the implementation plan and its status (done, in progress, remaining).
- `docs/validation.md`: commands run and their results, with dates.

## Handover

Before you finish a stage, write `docs/handover/stage-<n>.md` with these sections:
requirements status, decisions made, current implementation status, completed and remaining
tasks, known issues and limitations, relevant source files, and the last validation results.

At the start of a stage, read the latest handover note and the project records before
changing any code. Check the repository state with git log and git status.
