'use strict';

// Configuration loading and validation (architecture §4.2).
//
// A config file is optional JSON with only these keys, all optional:
//   title              string   wiki name override
//   include            string[] glob rules for documents to publish
//   exclude            string[] extra glob rules to skip
//   order              string[] globs that fix the leading document order
//   useDefaultExcludes boolean  apply the built-in privacy rules (default true)
//
// An unknown key or a wrong type is a build error (throws ConfigError).

const fs = require('fs');

class ConfigError extends Error {}

// Document globs default to every Markdown file.
const DEFAULT_INCLUDE = ['**/*.md'];

// Built-in exclusions. Privacy is a test point (contract §1): these must
// exclude `private/` and `*.draft.md`, and avoid dotfiles and node_modules.
// The actual matching is done structurally in discover.js, not by glob, so a
// folder literally named `private` at any depth is excluded regardless of
// capitalisation. This list documents the same intent and is used for the
// user-facing summary.
const DEFAULT_EXCLUDE_DESCRIPTIONS = [
  'any folder named "private" at any depth (case-insensitive)',
  '*.draft.md files',
  'names starting with "."',
  'node_modules folders',
];

function isStringArray(value) {
  return Array.isArray(value) && value.every((v) => typeof v === 'string');
}

function validate(raw, sourceName) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ConfigError(`${sourceName}: expected a JSON object`);
  }
  const known = ['title', 'include', 'exclude', 'order', 'useDefaultExcludes'];
  for (const key of Object.keys(raw)) {
    if (!known.includes(key)) {
      throw new ConfigError(`${sourceName}: unknown config key "${key}"`);
    }
  }
  const out = {
    title: null,
    include: DEFAULT_INCLUDE.slice(),
    exclude: [],
    order: [],
    useDefaultExcludes: true,
  };
  if (raw.title !== undefined) {
    if (typeof raw.title !== 'string' || raw.title.trim() === '') {
      throw new ConfigError(`${sourceName}: "title" must be a non-empty string`);
    }
    out.title = raw.title;
  }
  for (const key of ['include', 'exclude', 'order']) {
    if (raw[key] !== undefined) {
      if (!isStringArray(raw[key])) {
        throw new ConfigError(`${sourceName}: "${key}" must be an array of strings`);
      }
      out[key] = raw[key].slice();
    }
  }
  if (raw.useDefaultExcludes !== undefined) {
    if (typeof raw.useDefaultExcludes !== 'boolean') {
      throw new ConfigError(`${sourceName}: "useDefaultExcludes" must be a boolean`);
    }
    out.useDefaultExcludes = raw.useDefaultExcludes;
  }
  return out;
}

// Returns the effective config. `configPath` is an explicit file or null.
function load(configPath) {
  if (!configPath) return validate({}, 'config');
  let text;
  try {
    text = fs.readFileSync(configPath, 'utf8');
  } catch (err) {
    throw new ConfigError(`cannot read config "${configPath}": ${err.message}`);
  }
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    throw new ConfigError(`config "${configPath}" is not valid JSON: ${err.message}`);
  }
  return validate(raw, configPath);
}

module.exports = { load, validate, ConfigError, DEFAULT_EXCLUDE_DESCRIPTIONS };
