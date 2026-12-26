'use strict';

// Discovery: walk a wiki, apply inclusion/exclusion rules, and produce a
// deterministic document order (architecture §4.3).

const fs = require('fs');
const path = require('path');

// --- Glob matching -------------------------------------------------------
//
// Patterns are matched against `/`-separated paths relative to the wiki root.
// Supported syntax (a documented, deliberately small subset):
//   **      any number of path segments (including none)
//   *       any run of characters except "/"
//   ?       a single character except "/"
//   {a,b}   is NOT supported (kept simple and predictable)
// A pattern with no "/" matches a final path segment anywhere is left to the
// caller; here a pattern always matches the whole relative path.

function globToRegExp(glob) {
  let re = '^';
  let i = 0;
  const n = glob.length;
  while (i < n) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        // `**` , optionally followed by a `/`
        let j = i + 2;
        if (glob[j] === '/') {
          // `**/` matches zero or more leading segments
          re += '(?:[^/]+/)*';
          i = j + 1;
        } else {
          re += '.*';
          i = j;
        }
      } else {
        re += '[^/]*';
        i += 1;
      }
    } else if (c === '?') {
      re += '[^/]';
      i += 1;
    } else {
      re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      i += 1;
    }
  }
  re += '$';
  return new RegExp(re);
}

function makeMatcher(patterns) {
  const regexes = patterns.map(globToRegExp);
  return (relPath) => regexes.some((re) => re.test(relPath));
}

// --- Default excludes ----------------------------------------------------

// A path is excluded by the built-in privacy rules when any segment is a
// folder named `private` (case-insensitive), the basename starts with `.`, any
// segment is `node_modules`, or the file ends in `.draft.md` (case-insensitive).
function isDefaultExcluded(relPath) {
  const segments = relPath.split('/');
  const base = segments[segments.length - 1];
  if (/\.draft\.md$/i.test(base)) return true;
  for (const seg of segments) {
    if (seg.startsWith('.')) return true;       // any dot-file or dot-folder
    if (seg.toLowerCase() === 'private') return true;
    if (seg === 'node_modules') return true;
  }
  return false;
}

// A directory excluded during traversal must also block direct links to
// descendants and aliases of those descendants.
function makeExclusion(options) {
  const match = makeMatcher(options.exclude || []);
  return (rel) => {
    if (options.useDefaultExcludes !== false && isDefaultExcluded(rel)) return true;
    if (match(rel)) return true;
    for (let i = rel.indexOf('/'); i >= 0; i = rel.indexOf('/', i + 1)) {
      if (match(rel.slice(0, i))) return true;
    }
    return false;
  };
}

// --- Natural, numeric-aware code-point comparison ------------------------
//
// Compares two strings segment-by-segment on `/`, with `index.md` and
// `README.md` sorting first inside a folder, and digits compared numerically
// where they align. Locale-independent.
const FIRST_IN_FOLDER = { 'index.md': 0, 'readme.md': 0 };

function folderPriority(segment) {
  // 0 for index.md/README.md, 1 for every other file, 2 for a directory-ish
  // segment (folders sort before files with the same name prefix is not
  // required; we simply compare paths as whole).
  return FIRST_IN_FOLDER[segment.toLowerCase()] !== undefined ? 0 : 1;
}

function compareNatural(a, b) {
  // Compare with runs of digits treated as numbers.
  const re = /(\d+)|(\D+)/g;
  const ta = a.match(re) || [];
  const tb = b.match(re) || [];
  const len = Math.max(ta.length, tb.length);
  for (let i = 0; i < len; i += 1) {
    const xa = ta[i];
    const xb = tb[i];
    if (xa === undefined) return -1;
    if (xb === undefined) return 1;
    const na = /^\d+$/.test(xa);
    const nb = /^\d+$/.test(xb);
    if (na && nb) {
      const diff = Number(xa) - Number(xb);
      if (diff !== 0) return diff < 0 ? -1 : 1;
    } else {
      if (xa < xb) return -1;
      if (xa > xb) return 1;
    }
  }
  return 0;
}

function comparePaths(a, b) {
  const sa = a.split('/');
  const sb = b.split('/');
  const depth = Math.max(sa.length, sb.length);
  for (let i = 0; i < depth; i += 1) {
    const pa = sa[i];
    const pb = sb[i];
    if (pa === undefined) return -1;
    if (pb === undefined) return 1;
    // Same folder level: files that lead a folder sort first.
    if (i === sa.length - 1 || i === sb.length - 1) {
      const wa = folderPriority(pa);
      const wb = folderPriority(pb);
      if (wa !== wb) return wa < wb ? -1 : 1;
    }
    const nat = compareNatural(pa, pb);
    if (nat !== 0) return nat;
  }
  return 0;
}

// --- Walking -------------------------------------------------------------

// Walks the wiki directory, returns an array of `{ relPath, absPath }` for
// files that pass the include/exclude rules. Read-only: never writes.
//
// `options`:
//   include   array of glob strings (required)
//   exclude   array of user glob strings
//   useDefaultExcludes  boolean
//
// Throws if `root` is not a directory.
function walk(root, options) {
  const absRoot = path.resolve(root);
  let stat;
  try {
    stat = fs.statSync(absRoot);
  } catch (err) {
    if (err.code === 'ENOENT') throw new Error(`wiki directory not found: ${root}`);
    throw err;
  }
  if (!stat.isDirectory()) {
    throw new Error(`wiki path is not a directory: ${root}`);
  }
  const includeMatch = makeMatcher(options.include);
  const excluded = makeExclusion(options);
  const rootReal = fs.realpathSync(absRoot);

  const files = [];
  const visitedDirs = new Set(); // realpath of directories we have entered

  function included(relPath) {
    return includeMatch(relPath);
  }

  function visit(absDir, relDir, ancestors) {
    const real = fs.realpathSync(absDir);
    if (visitedDirs.has(real) || ancestors.has(real)) {
      return; // cycle guard
    }
    visitedDirs.add(real);
    ancestors.add(real);

    const entries = fs.readdirSync(absDir, { withFileTypes: true });
    // Sort directory entries for deterministic traversal; the final document
    // order is computed later, this only makes the walk itself stable.
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    for (const entry of entries) {
      const name = entry.name;
      const absChild = path.join(absDir, name);
      const relChild = relDir ? `${relDir}/${name}` : name;

      const realChild = path.relative(rootReal, path.join(real, name)).split(path.sep).join('/');
      if (excluded(relChild) || (realChild !== relChild && excluded(realChild))) continue;

      let isDir = entry.isDirectory();
      let isFile = entry.isFile();
      let isLink = entry.isSymbolicLink();

      if (isLink) {
        // Resolve the link target.
        let targetReal;
        try {
          targetReal = fs.realpathSync(absChild);
        } catch {
          continue; // broken symlink: ignore
        }
        const insideWiki =
          targetReal === real ||
          targetReal.startsWith(real + path.sep);
        if (!insideWiki) continue; // symlink outside the wiki: never followed

        // The symlink is published only under BOTH its own path and the target's
        // resolved relative path passing the exclusion rules (§4.3). This stops a
        // symlink named `visible.md` pointing into `private/` from leaking.
        const targetRel = path.relative(rootReal, targetReal).split(path.sep).join('/');
        if (excluded(targetRel)) continue;

        let targetStat;
        try {
          targetStat = fs.statSync(targetReal);
        } catch {
          continue;
        }
        if (targetStat.isDirectory()) {
          visit(absChild, relChild, ancestors);
        } else if (targetStat.isFile() && included(relChild)) {
          files.push({ relPath: relChild, absPath: absChild, realPath: targetReal });
        }
        continue;
      }

      if (isDir) {
        // A directory whose relative path is default-excluded is not entered,
        // unless the user disabled default excludes.
        visit(absChild, relChild, ancestors);
      } else if (isFile) {
        if (included(relChild)) {
          files.push({ relPath: relChild, absPath: absChild, realPath: path.resolve(absChild) });
        }
      }
    }

    ancestors.delete(real);
  }

  visit(absRoot, '', new Set());
  return files;
}

// --- Ordering ------------------------------------------------------------
//
// `order` is an array of globs. Files matching an earlier `order` entry come
// first, in entry order (and natural order within an entry). Files matching no
// entry follow, sorted by comparePaths.
function order(files, orderGlobs) {
  const matchers = (orderGlobs || []).map((g) => makeMatcher([g]));
  const assigned = new Map(); // relPath -> [entryIndex, ...]
  const result = [];
  const rest = [];

  // Buckets per order entry.
  const buckets = matchers.map(() => []);
  for (const file of files) {
    let placed = false;
    for (let i = 0; i < matchers.length; i += 1) {
      if (matchers[i](file.relPath)) {
        buckets[i].push(file);
        placed = true;
        break;
      }
    }
    if (!placed) rest.push(file);
  }

  for (const bucket of buckets) {
    bucket.sort((a, b) => comparePaths(a.relPath, b.relPath));
    result.push(...bucket);
  }
  rest.sort((a, b) => comparePaths(a.relPath, b.relPath));
  result.push(...rest);
  return result;
}

// Discover + order in one call. Returns ordered array of
// `{ relPath, absPath }` documents.
function discover(root, config) {
  const files = walk(root, {
    include: config.include,
    exclude: config.exclude,
    useDefaultExcludes: config.useDefaultExcludes,
  });
  return order(files, config.order);
}

module.exports = {
  globToRegExp,
  makeMatcher,
  isDefaultExcluded,
  makeExclusion,
  compareNatural,
  comparePaths,
  walk,
  order,
  discover,
};
