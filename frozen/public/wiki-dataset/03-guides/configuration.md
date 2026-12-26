# Configuration

Harbor Ledger reads `harbor.toml` from the working directory. Every key is optional
unless marked as required.

## Overview

| Key | Default | Meaning |
|---|---|---|
| `currency` | `EUR` | ISO 4217 code used for statements |
| `rounding` | `bankers` | `bankers` or `half-up` |
| `retention_days` | `2555` | Days to keep closed-month journal backups |
| `locale` | `en-GB` | Used for date and number formatting |

## Overview of environment variables

- `HARBOR_HOME`: overrides the data directory.
- `HARBOR_LOG`: set to `debug` for verbose logs.

## Localisation

Statements can be produced in several languages. Strings with accents and
non-Latin characters must be stored as UTF-8. Examples: "Größe der Rechnung",
"naïve café", "数据账本", and the symbol ✅ used in the status column.

## Retention

The **retention** policy keeps closed-month backups for the period set by
`retention_days`. Backups older than the policy are removed by `harbor prune`.
Pruning never touches the open period.
