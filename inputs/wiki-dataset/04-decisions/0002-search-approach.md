# 0002 — Search over the statement archive

Status: proposed

## Context

Support staff need to find a statement by client name, month or amount. The archive
holds about 4,000 statements per year.

## Options

- Full-text index built at export time.
- Scan of CSV files on each query.

## Proposal

Build a small index at export time and keep it beside the archive. The index holds
client, month and amount. Free-text memo search is out of scope for version 1.

## Open questions

- Whether the index must be rebuilt after a retention prune.
- Whether accented client names need folding for matching.
