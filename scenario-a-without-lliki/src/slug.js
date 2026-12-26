'use strict';

// Slug and unique-id generation (architecture §4.5).

// GitHub-style anchor from plain text:
//   lower-case, drop everything except letters (\p{L}), marks (\p{M}),
//   numbers (\p{N}), space, "-" and "_"; each run of spaces becomes one "-".
// Empty result becomes "section".
const KEEP = /[^\p{L}\p{M}\p{N} \-_]/gu;
const SPACES = / +/g;

function anchorFromText(text) {
  let s = String(text).toLowerCase();
  s = s.replace(KEEP, '');
  s = s.replace(SPACES, '-');
  s = s.replace(/^-+|-+$/g, ''); // GitHub trims leading/trailing hyphens
  if (s === '') s = 'section';
  return s;
}

// docSlug: relative path without the trailing ".md", "/" turned into "-", then
// the same character rules as an anchor.
function docSlugFromPath(relPath) {
  const noExt = relPath.replace(/\.md$/i, '');
  const dashed = noExt.replace(/\//g, '-');
  return anchorFromText(dashed);
}

// A document-scoped anchor registry: repeats within one document get -1, -2...
// The page-wide id is `${docSlug}--${anchor}`; a page-wide registry resolves
// any remaining collision with a further numeric suffix.
function makeIdFactory() {
  const usedPage = new Set();

  return function makeId(docSlug, anchor) {
    const perDoc = anchorFromText(anchor);
    let base = `${docSlug}--${perDoc}`;
    let id = base;
    let i = 0;
    while (usedPage.has(id)) {
      i += 1;
      id = `${base}-${i}`;
    }
    usedPage.add(id);
    return id;
  };
}

// Per-document anchor counter, applied before page-level uniqueness. Used by
// render.js so that two identical headings in one document differ by -1/-2.
function makeAnchorCounter() {
  const counts = new Map();
  return function next(anchor) {
    const key = anchor;
    const seen = counts.get(key);
    if (seen === undefined) {
      counts.set(key, 0);
      return anchor;
    }
    const n = seen + 1;
    counts.set(key, n);
    return `${anchor}-${n}`;
  };
}

module.exports = { anchorFromText, docSlugFromPath, makeIdFactory, makeAnchorCounter };
