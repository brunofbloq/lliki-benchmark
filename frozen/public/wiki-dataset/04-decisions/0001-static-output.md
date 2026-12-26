# 0001 — Keep the journal append-only

Status: accepted

## Context

Accountants need a record that cannot change after a statement has been issued.
Rewriting history would make past statements impossible to reproduce.

## Decision

The journal is append-only. Corrections are new adjustment postings that reference the
original entry. Statements are generated from the journal and are never edited.

## Consequences

- Reports for a closed month always match the statement issued at the time.
- Storage grows with every correction, which is acceptable for this volume.
- Closed months reject adjustments, so late corrections wait for a new period.

## Alternatives considered

1. In-place updates with a version column. Rejected: history becomes implicit.
2. A database with soft deletes. Rejected: the tool intentionally has no server.
