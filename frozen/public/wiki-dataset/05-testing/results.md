# Testing results

## Latest run

| Suite | Passed | Failed | Skipped |
|---|---|---|---|
| Posting validation | 48 | 0 | 0 |
| Statement rounding | 21 | 2 | 1 |
| Bank import | 14 | 3 | 0 |

## Failures

- `rounding/half-up-negative`: a negative half-cent is rounded towards zero.
- `rounding/bankers-large`: totals above 10^9 lose one cent.
- `import/duplicate-line`: the same bank line is imported twice when the file is re-sent.

## Known issues

1. Statement rounding is wrong for negative half-cent values.
2. Bank import does not deduplicate repeated lines.
3. The reconcile command ignores voided invoices in the summary count.

## Next steps

- Fix rounding for negative values before the next statement cycle.
- Add an idempotency key to the import command.
