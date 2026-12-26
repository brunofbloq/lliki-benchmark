# Vendored dependencies

This directory holds the only third-party code used at build time. It exists so
`./build.sh` runs offline from a clean checkout with no `node_modules`.

## markdown-it.umd.min.js

- Package: `markdown-it` 15.2.1 (MIT)
- Source file in tarball: `dist/browser/markdown-it.umd.min.js`
- SHA-256: `159c396ab8f3058ee9b7a831c42e9baecf325af16c099de6a632c642ced1e77c`
- Licence: `markdown-it.LICENSE` (MIT, Copyright (c) 2014-2026 Vladimir Zapparov and contributors)
- Obtained with: `npm pack markdown-it@15.2.1` on 2026-12-24.

The bundle is a UMD build; `src/document.js` loads it with `require()`.
`src/document.js` checks the SHA-256 of the bundle before use; on mismatch the
build fails with a message telling you to re-vendor the pinned version.
