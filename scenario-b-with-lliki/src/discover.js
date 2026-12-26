'use strict';
// Discovery: walk the wiki tree, apply inclusion/exclusion rules, and produce
// a deterministic document order.

const fs = require('fs');
const path = require('path');
const { DEFAULT_EXCLUDES, anyGlobMatch, globMatch } = require('./config');

const DOC_EXTENSIONS = new Set(['.md', '.markdown']);

/**
 * Natural, code-point-based comparison: digit runs compare numerically, other
 * text by code point. Never locale-dependent, always deterministic.
 */
function naturalCompare(a, b) {
  const ax = String(a);
  const bx = String(b);
  let i = 0;
  let j = 0;
  while (i < ax.length && j < bx.length) {
    const ca = ax[i];
    const cb = bx[j];
    if (isDigit(ca) && isDigit(cb)) {
      let ia = i;
      let jb = j;
      while (ia < ax.length && isDigit(ax[ia])) ia += 1;
      while (jb < bx.length && isDigit(bx[jb])) jb += 1;
      const na = parseInt(ax.slice(i, ia), 10);
      const nb = parseInt(bx.slice(j, jb), 10);
      if (na !== nb) return na - nb;
      i = ia;
      j = jb;
    } else {
      if (ca !== cb) return ca < cb ? -1 : 1;
      i += 1;
      j += 1;
    }
  }
  const ra = ax.length - i;
  const rb = bx.length - j;
  if (ra !== rb) return ra - rb;
  return ax.length - bx.length;
}

function isDigit(c) {
  return c >= '0' && c <= '9';
}

// Per-directory priority names that sort before everything else.
const FIRST_NAMES = ['index.md', 'readme.md', 'overview.md'];
function firstNameRank(name) {
  const lower = name.toLowerCase();
  const idx = FIRST_NAMES.indexOf(lower);
  return idx === -1 ? FIRST_NAMES.length : idx;
}

/** Compare two directory entries: priority names first, then natural order. */
function compareEntries(a, b) {
  const ra = firstNameRank(a.name);
  const rb = firstNameRank(b.name);
  if (ra !== rb) return ra - rb;
  return naturalCompare(a.name, b.name);
}

/**
 * Build the exclusion matcher for a walk: default rules (unless disabled)
 * plus config `exclude` globs. Applied to every path, documents and assets.
 */
function makeExcluder(config) {
  const globs = [];
  if (config.useDefaultExcludes !== false) globs.push(...DEFAULT_EXCLUDES);
  if (config.exclude) globs.push(...config.exclude);
  return (rel) => anyGlobMatch(globs, rel);
}

/**
 * Walk the wiki directory.
 *
 * Returns:
 *  - docs: ordered array of { rel, abs, isDoc } for publishable documents
 *  - files: Map of rel -> { rel, abs } for every visible regular file
 *  - dirs:  Set of visible directory rel paths (posix, no trailing slash)
 *  - warnings: array of strings (symlinks skipped)
 */
function discover(wikiRoot, config) {
  const excluded = makeExcluder(config);
  const includes = config.include ?? ['**/*.md', '**/*.markdown'];
  const files = new Map();
  const dirs = new Set(['']);
  const warnings = [];

  function walk(absDir, relDir) {
    let entries;
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch (e) {
      warnings.push(`cannot read directory ${relDir || '.'}: ${e.message}`);
      return;
    }
    const dirsHere = [];
    const filesHere = [];
    for (const ent of entries) {
      const rel = relDir ? `${relDir}/${ent.name}` : ent.name;
      const abs = path.join(absDir, ent.name);
      if (ent.isSymbolicLink()) {
        warnings.push(`skipping symlink: ${rel}`);
        continue;
      }
      if (excluded(rel)) continue;
      if (ent.isDirectory()) {
        dirsHere.push({ name: ent.name, abs, rel });
      } else if (ent.isFile()) {
        filesHere.push({ name: ent.name, abs, rel });
        files.set(rel, { rel, abs });
      } else {
        warnings.push(`skipping special file: ${rel}`);
      }
    }
    dirsHere.sort(compareEntries);
    filesHere.sort(compareEntries);
    return { dirsHere, filesHere };
  }

  // Depth-first walk: within each directory, files and folders interleave in
  // entry order (priority names first, then natural code-point order).
  const ordered = [];
  function walkInto(absDir, relDir) {
    const here = walk(absDir, relDir);
    if (!here) return;
    const items = [
      ...here.filesHere.map((f) => ({ kind: 'file', ...f })),
      ...here.dirsHere.map((d) => ({ kind: 'dir', ...d })),
    ];
    items.sort(compareEntries);
    for (const item of items) {
      if (item.kind === 'dir') {
        dirs.add(item.rel);
        walkInto(item.abs, item.rel);
      } else if (isDocPath(item.rel, includes)) {
        ordered.push({ rel: item.rel, abs: item.abs });
      }
    }
  }
  walkInto(wikiRoot, '');

  // `order` config: documents matching earlier order globs come first, in
  // glob order; matches within one glob keep discovery order.
  const docs = applyOrder(ordered, config.order);

  return { docs, files, dirs, warnings };
}

/**
 * Apply config `order`: globs listed first take precedence, in this order;
 * the rest follow the default (discovery) order.
 */
function applyOrder(docs, orderGlobs) {
  if (!orderGlobs || orderGlobs.length === 0) return docs.slice();
  const groups = orderGlobs.map(() => []);
  const rest = [];
  for (const d of docs) {
    let placed = false;
    for (let g = 0; g < orderGlobs.length; g += 1) {
      if (globMatch(orderGlobs[g], d.rel)) {
        groups[g].push(d);
        placed = true;
        break;
      }
    }
    if (!placed) rest.push(d);
  }
  return [...groups.flat(), ...rest];
}

function isDocPath(rel, includes) {
  const ext = path.extname(rel).toLowerCase();
  if (!DOC_EXTENSIONS.has(ext)) return false;
  return anyGlobMatch(includes, rel);
}

module.exports = { discover, naturalCompare, compareEntries, makeExcluder, applyOrder, DOC_EXTENSIONS };
