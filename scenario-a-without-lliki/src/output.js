'use strict';

// Output writer (architecture §4.7).
//
// Responsibilities:
//   - refuse dangerous --out targets (the wiki, a folder containing it or the
//     repo, the filesystem root or home) so a wrong --out cannot destroy files;
//   - require a `.wiki-viewer-output` marker before pruning a non-empty folder,
//     so we never delete files we did not create;
//   - write index.html and the static app.css / app.js / search.js;
//   - copy only referenced, allowed, non-excluded assets under wiki/;
//   - prune stale files that the new build did not produce.

const fs = require('fs');
const path = require('path');

const MARKER = '.wiki-viewer-output';
const MARKER_VALUE = 'static-wiki-viewer\n';

// Files this generator always writes (content-independent).
const CORE_OUTPUT = ['index.html', 'app.css', 'app.js', 'search.js'];

function realpathSafe(p) {
  // Resolve existing ancestors even when the output does not exist yet.
  const abs = path.resolve(p);
  try { return fs.realpathSync(abs); } catch (err) {
    if (err.code !== 'ENOENT' || path.dirname(abs) === abs) throw err;
    return path.join(realpathSafe(path.dirname(abs)), path.basename(abs));
  }
}

function isContained(parent, child) {
  const rel = path.relative(parent, child);
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel));
}

// Throws an Error with a clear message if outDir is not a safe target.
function assertSafeOutput(outDir, { wikiAbs, repoAbs, home, root }) {
  const outAbs = realpathSafe(outDir);
  if (outAbs === (root || path.parse(outAbs).root)) {
    throw new Error(`refusing to write to the filesystem root: ${outDir}`);
  }
  if (home && outAbs === realpathSafe(home)) {
    throw new Error(`refusing to write to the home folder: ${outDir}`);
  }
  wikiAbs = fs.realpathSync(wikiAbs);
  if (isContained(wikiAbs, outAbs) || isContained(outAbs, wikiAbs)) {
    throw new Error(
      `refusing to write output into or around the wiki directory (${outDir})`);
  }
  if (repoAbs && (outAbs === repoAbs || isContained(outAbs, repoAbs))) {
    throw new Error(`refusing to write output around the repository (${outDir})`);
  }
  return outAbs;
}

function copyAsset(absWiki, outAbs, relAsset) {
  const src = path.join(absWiki, relAsset);
  const dest = path.join(outAbs, 'wiki', relAsset);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  fs.chmodSync(dest, 0o644);
}

// Writes the whole site. `files` is a Map of relative-path -> string content
// (index.html, app.css, app.js, search.js). `assets` is an iterable of wiki-relative
// asset paths to copy. Prunes any other file that a previous build left.
function writeSite(outDir, { wikiAbs, repoAbs }, { files, assets }) {
  const home = process.env.HOME || process.env.USERPROFILE;
  const outAbs = assertSafeOutput(outDir, {
    wikiAbs, repoAbs, home, root: path.parse(path.resolve(outDir)).root,
  });

  fs.mkdirSync(outAbs, { recursive: true });

  const existing = fs.readdirSync(outAbs);
  const marker = path.join(outAbs, MARKER);
  if (existing.length) {
    if (!existing.includes(MARKER) || !fs.lstatSync(marker).isFile() ||
        fs.readFileSync(marker, 'utf8').trim() !== MARKER_VALUE.trim()) {
      throw new Error(
        `output directory is not empty and was not created by this tool: ${outDir}\n` +
        'Refusing to delete unknown files. Choose an empty directory or remove it first.');
    }
    // Never open an old destination for writing: even a regular file can
    // be a hard link to an input. rm removes symlinks, not their targets.
    for (const name of existing) {
      if (name !== MARKER) fs.rmSync(path.join(outAbs, name), { recursive: true });
    }
  } else {
    fs.writeFileSync(marker, MARKER_VALUE, { flag: 'wx' });
  }

  // Determine the set this build produces (core files + copied assets).
  const assetList = Array.from(assets);
  const produced = new Set([...files.keys(), MARKER]);
  for (const a of assetList) produced.add(`wiki/${a}`);

  // Write everything in memory first (files map already built by caller), then
  // to disk. Write core files.
  for (const [rel, content] of files) {
    const dest = path.join(outAbs, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, 'utf8');
  }
  // Copy assets.
  for (const a of assetList) copyAsset(wikiAbs, outAbs, a);

  return { outAbs, produced: [...produced] };
}

module.exports = { writeSite, assertSafeOutput, CORE_OUTPUT, MARKER, MARKER_VALUE };
