# Repository Rules and Protected Paths

This is the authoritative location for project-specific modification boundaries.

## Protected or Sensitive Paths

- `inputs/`: frozen, read-only.
- `vendor/` (once created): third-party files; do not hand-edit.
- `wiki/tasks/scratchpad.md`: symlink pointing outside the worktree; see [[lessons_learned]].

## Modification Procedures

Upgrade vendored files only by replacing them from the published package and recording version and hash in `vendor/README.md`.

## Repository Structure and Ownership

Target layout is in [[docs/architecture]]. `wiki/` is maintained with LLIKI.

## Prohibited Changes

- Do not change the DOM hooks or build command defined by the test contract.
- Do not add runtime dependencies or external requests without a recorded decision.
