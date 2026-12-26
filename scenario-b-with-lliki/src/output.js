'use strict';
// Output handling: overlap checks, manifest guard, clean and write.
// Everything is rendered before this module touches the output directory.

const fs = require('fs');
const path = require('path');

const MANIFEST_NAME = '.wiki-viewer-manifest.json';

function isWithin(candidate, parent) {
  return candidate === parent || candidate.startsWith(parent.endsWith(path.sep) ? parent : parent + path.sep);
}

/** Real path of p, tolerating not-yet-existing trailing segments. */
function realPathSafe(p) {
  let cur = path.resolve(p);
  const missing = [];
  while (!fs.existsSync(cur)) {
    missing.unshift(path.basename(cur));
    const up = path.dirname(cur);
    if (up === cur) break;
    cur = up;
  }
  return path.join(fs.realpathSync(cur), ...missing);
}

/**
 * Refuse to build if the output equals, contains or is inside the wiki.
 * Compared by real path (symlinks resolved).
 */
function assertDisjoint(outDir, wikiReal) {
  const outReal = realPathSafe(outDir);
  if (outReal === path.parse(outReal).root) throw new Error('refusing filesystem root as output');
  if (outReal === wikiReal) {
    throw new Error('output directory is the wiki directory');
  }
  if (isWithin(outReal, wikiReal)) {
    throw new Error('output directory is inside the wiki directory');
  }
  if (isWithin(wikiReal, outReal)) {
    throw new Error('output directory contains the wiki directory');
  }
}

/**
 * Prepare the output directory:
 *  - missing or empty: use as-is
 *  - non-empty with our manifest: empty it (removes stale files)
 *  - non-empty without manifest: empty it too (the contract requires that a
 *    re-run replaces the whole site, even when another tool produced the old
 *    content)
 *  - containing `.git`: refused, so a repository never gets erased
 * Returns nothing; throws Error on refusal.
 */
function prepareOutput(outDir, warnings = []) {
  fs.mkdirSync(outDir, { recursive: true });
  const entries = fs.readdirSync(outDir);
  if (entries.length === 0) return;
  if (entries.includes('.git')) {
    throw new Error(
      `output directory ${outDir} is a git repository; refusing to erase it, ` +
      'choose an output directory dedicated to the built site'
    );
  }
  const manifestPath = path.join(outDir, MANIFEST_NAME);
  let ours = false;
  if (fs.existsSync(manifestPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      ours = data && data.generator === 'wiki-viewer' && Array.isArray(data.files);
    } catch {
      ours = false;
    }
  }
  if (!ours) {
    warnings.push(`cleared unrelated files from output directory: ${outDir}`);
  }
  for (const entry of entries) {
    fs.rmSync(path.join(outDir, entry), { recursive: true, force: true });
  }
}

/**
 * Write all produced files, then the manifest. `files` is an array of
 * { rel, data } with string or Buffer data; rel paths are POSIX-relative.
 */
function writeOutput(outDir, files) {
  const written = [];
  const sorted = [...files].sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  for (const f of sorted) {
    const target = path.join(outDir, ...f.rel.split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, f.data);
    written.push(f.rel);
  }
  const manifest = `${JSON.stringify({ generator: 'wiki-viewer', files: written }, null, 2)}\n`;
  fs.writeFileSync(path.join(outDir, MANIFEST_NAME), manifest);
  return written;
}

module.exports = { MANIFEST_NAME, assertDisjoint, prepareOutput, writeOutput, isWithin, realPathSafe };
