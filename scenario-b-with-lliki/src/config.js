'use strict';
// Configuration: defaults, config file loading, and glob matching.
// Globs support `*`, `**` and `?` only (no brace or character classes).

const fs = require('fs');
const path = require('path');

const DEFAULT_INCLUDES = ['**/*.md', '**/*.markdown'];

// Default exclusions, matched case-insensitively against wiki-relative
// POSIX paths, at any depth. `**/` matches zero or more leading segments,
// so each rule applies at any depth.
const DEFAULT_EXCLUDES = [
  '**/private/**',   // everything under any `private` directory
  '**/*.draft.md',   // draft documents
  '**/.*',           // dot files and anything inside a dot directory
  '**/node_modules/**',
];

const KNOWN_KEYS = ['title', 'include', 'exclude', 'order', 'useDefaultExcludes'];

/**
 * Compile a glob to a RegExp anchored to the whole string.
 * `**\/` matches zero or more path segments; `*` and `?` do not cross `/`.
 */
function globToRegExp(glob) {
  if (typeof glob !== 'string' || glob.length === 0) {
    throw new Error(`invalid glob: ${JSON.stringify(glob)}`);
  }
  let re = '';
  let i = 0;
  while (i < glob.length) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        // `**` optionally followed by a separator: matches any number of segments
        if (glob[i + 2] === '/') {
          re += '(?:[^/]+/)*';
          i += 3;
        } else {
          re += '.*';
          i += 2;
        }
      } else {
        re += '[^/]*';
        i += 1;
      }
    } else if (c === '?') {
      re += '[^/]';
      i += 1;
    } else {
      re += c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
      i += 1;
    }
  }
  return new RegExp('^' + re + '$');
}

const globCache = new Map();
function compileGlob(glob) {
  const key = glob.toLowerCase();
  let re = globCache.get(key);
  if (!re) {
    re = globToRegExp(key);
    globCache.set(key, re);
  }
  return re;
}

/** Match a wiki-relative POSIX path against a glob (case-insensitive). */
function globMatch(glob, relPath) {
  return compileGlob(glob).test(relPath.toLowerCase());
}

function anyGlobMatch(globs, relPath) {
  for (const g of globs) if (globMatch(g, relPath)) return true;
  return false;
}

/**
 * Load and validate the config file (JSON). Malformed JSON, a non-object,
 * a wrong value type or an unknown key is a build error.
 */
function loadConfig(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read config file ${file}: ${e.message}`);
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new Error(`config file ${file} is not valid JSON: ${e.message}`);
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`config file ${file} must contain a JSON object`);
  }
  for (const key of Object.keys(data)) {
    if (!KNOWN_KEYS.includes(key)) {
      throw new Error(`config file ${file}: unknown key "${key}"`);
    }
  }
  const strList = (key) => {
    const v = data[key];
    if (v === undefined) return undefined;
    if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || x.length === 0)) {
      throw new Error(`config file ${file}: "${key}" must be an array of non-empty strings`);
    }
    return v.slice();
  };
  if (data.title !== undefined && typeof data.title !== 'string') {
    throw new Error(`config file ${file}: "title" must be a string`);
  }
  if (data.useDefaultExcludes !== undefined && typeof data.useDefaultExcludes !== 'boolean') {
    throw new Error(`config file ${file}: "useDefaultExcludes" must be a boolean`);
  }
  // Validate globs eagerly so a bad pattern fails the build, not the match.
  for (const key of ['include', 'exclude', 'order']) {
    for (const g of strList(key) || []) compileGlob(g);
  }
  return {
    title: data.title,
    include: strList('include') || DEFAULT_INCLUDES.slice(),
    exclude: strList('exclude') || [],
    order: strList('order') || [],
    useDefaultExcludes: data.useDefaultExcludes === undefined ? true : data.useDefaultExcludes,
  };
}

function defaultConfig() {
  return {
    title: undefined,
    include: DEFAULT_INCLUDES.slice(),
    exclude: [],
    order: [],
    useDefaultExcludes: true,
  };
}

module.exports = {
  DEFAULT_INCLUDES,
  DEFAULT_EXCLUDES,
  globToRegExp,
  globMatch,
  anyGlobMatch,
  loadConfig,
  defaultConfig,
};
