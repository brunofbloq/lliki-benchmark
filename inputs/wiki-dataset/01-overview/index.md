# Harbor Ledger Overview

Harbor Ledger is a small invoicing tool for independent shipping agents. It keeps a
double-entry **ledger** of invoices, payments and adjustments, and produces a monthly
statement for each client.

## Goals

- Record every invoice and payment in a single ledger.
- Reconcile bank statements against open invoices each week.
- Keep a complete audit trail for the **retention** period required by the accounts office.

## Current status

The ledger core and the monthly statement are working. Bank import is in progress.

- Ledger core: complete
- Statement export: complete
- Bank import: in progress
- Client portal: planned

See [architecture](../02-architecture/overview.md) for the components and
[setup](../03-guides/setup.md) to run the tool locally.

### Known issues

Open issues are tracked in the testing results page; see [results](../05-testing/results.md).
