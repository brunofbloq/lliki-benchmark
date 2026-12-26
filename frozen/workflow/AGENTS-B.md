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
