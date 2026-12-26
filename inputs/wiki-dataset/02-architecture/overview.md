# Architecture

The system has three parts: a ledger service, a statement generator and a command line.

![Architecture diagram](../assets/diagram.svg)

## Components

### Ledger service

The ledger service validates each posting and appends it to the **ledger** journal.
Postings are immutable; corrections are new adjustment entries.

### Statement generator

The statement generator reads one client's postings for a month and renders a
statement. Totals are rounded to cents using banker's rounding.

### Command line

The command line exposes `import`, `post`, `statement` and `reconcile`.

## Data flow

1. A bank file or manual entry is parsed.
2. Each line becomes one or more postings.
3. The ledger service accepts or rejects the postings.
4. Accepted postings feed the statement generator.

## Interfaces

| Interface | Direction | Notes |
|---|---|---|
| `post` | in | Accepts one posting as JSON |
| `statement` | out | Writes a PDF or CSV file |
| `reconcile` | both | Matches bank lines to open invoices |

## Non-functional notes

- Latency target for a single posting: under 50 ms on the reference laptop.
- The journal is a flat file. There is no database server.
