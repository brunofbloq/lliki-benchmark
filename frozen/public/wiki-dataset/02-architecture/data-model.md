# Data model

This page describes the records stored in the ledger journal. For the components that
use them, see the [architecture overview](overview.md).

## Posting

A posting is the smallest unit in the ledger.

```text
id          string   unique, prefix "p_"
date        date     ISO 8601
account     string   e.g. "receivables:acme"
amount      decimal  two decimal places, signed
memo        string   free text, may contain UTF-8
```

### Invariants

- The sum of postings sharing one `txn` identifier is zero.
- Postings are never edited in place.

## Invoice

An invoice links to the postings that bill a client.

| Field | Type | Required | Notes |
|---|---|---|---|
| number | string | yes | Sequential per year |
| client | string | yes | Must exist in the client table |
| due | date | yes | Defaults to 30 days after issue |
| status | enum | yes | `open`, `paid`, `void` |

## Adjustment

Adjustments correct a posting. They reference the original `id` and carry the
reason in `memo`. See [the decision on static output](../04-decisions/0001-static-output.md)
for why the journal is never rewritten.

### Known limitation

Adjustments across a closed month are rejected, so a late correction requires a new
period. This is documented in the [setup guide](../03-guides/setup.md#notes).
