# Build and test

[Wiki index](index.md)

## Prerequisites

- Node.js 20 or newer (tested on 26.x).
- Bash, for `build.sh`.
- Chromium, only for the browser tests.

No `npm install` or download is needed.

## Build

```sh
./build.sh --wiki <wiki_dir> --out <out_dir> [--config <file.json>]
```

| Exit code | Meaning |
|---|---|
| 0 | Success; warnings go to stderr |
| 1 | Build or configuration error |
| 2 | Wrong usage |

- The wiki folder is only read.
- Use a dedicated output folder outside the wiki. A rebuild removes its previous contents.
- Open `<out_dir>/index.html` directly, or serve the folder with any static server. To host
  it, copy the whole folder.

Example with the sample configuration, for a wiki in `./wiki`:

```sh
./build.sh --wiki ./wiki --out ./dist/site --config ./wiki.config.example.json
```

The sample sets the title "Harbor Ledger", excludes `05-testing/**` and puts
`01-overview/index.md` and `02-architecture/**` first. See the
[README](../../README.md) for every configuration key.

## Test

```sh
npm test            # unit tests (test/unit/)
npm run test:e2e    # browser tests (test/e2e/), real Chromium
```

- `npm test` does not run the browser tests.
- Set `CHROMIUM_PATH` to use another browser binary.
- If Chromium fails to start: `mkdir -p dist/t && TMPDIR=dist/t npm run test:e2e`.

| Suite | Covers |
|---|---|
| `test/unit/` | Config, discovery, slugs, rendering, page, output safety, dataset build |
| `test/e2e/search.test.js` | Search at 1280×800 and 390×844 |
| `test/e2e/navigation.test.js` | Contents, scroll tracking, hash links, keyboard, JavaScript off, dataset behaviour |
| `test/e2e/hosting.test.js` | The built site served over local HTTP |

`test/unit/dataset.test.js` and parts of `test/e2e/navigation.test.js` need the external
dataset and skip without it.

## Recorded results

### Last full run (stage 6, 2026-12-24)

From [validation.md](../validation.md), Node 26.13.1:

- Unit: 61 passed, 0 failed or skipped.
- Browser: 60 passed, 0 failed or skipped.
- Default dataset build: 12 documents, 52 sections, one asset, three expected warnings.

### Partial run while writing this wiki (2026-12-24)

Node 26.13.1. The two files that read the external dataset were deliberately not run.

| Command | Result |
|---|---|
| `node --test test/unit/{config,discover,output,page,render,slug}.test.js` | 58 passed, 0 failed or skipped |
| `TMPDIR=dist/t node --test --test-concurrency=1 test/e2e/search.test.js test/e2e/hosting.test.js` | 25 passed, 0 failed or skipped |
