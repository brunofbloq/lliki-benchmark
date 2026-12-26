# Setup

## Requirements

- Python 3.11 or newer
- A writable data directory

## Install

```bash
python -m venv .venv
. .venv/bin/activate
pip install -e .
harbor --version
```

Run `harbor init` once to create an empty journal in `./data`.

## Run a statement

```bash
harbor statement --client acme --month 2026-11 --out statements/
```

The output file is named `acme-2026-11.csv`.

## Notes

- Do not place the data directory inside a synced folder while the journal is open.
- Closed months reject adjustments; open a new period instead.
- The `# comment` lines in shell examples are not headings.

## Notes for Windows users

Use `py -3.11` in place of `python` when creating the virtual environment.
Paths in the statement output use forward slashes.

## Troubleshooting

If `harbor init` reports `journal locked`, another process holds `ledger.lock`.
Remove the lock only after confirming that no other process is running.

Upstream reference: [Python packaging guide](https://packaging.python.org/en/latest/).
