'use strict';
// Document model: load Markdown, strip front matter, build the section tree
// and assign stable unique ids. No HTML output happens here.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const VENDOR_BUNDLE = path.join(__dirname, '..', 'vendor', 'markdown-it.umd.min.js');
const VENDOR_SHA256 = '159c396ab8f3058ee9b7a831c42e9baecf325af16c099de6a632c642ced1e77c';

let MarkdownIt = null;

/** Load the vendored UMD bundle once, verifying its pinned hash. */
function loadMarkdownIt() {
  if (MarkdownIt) return MarkdownIt;
  let Md;
  try {
    // The UMD bundle assigns to module.exports when required from CommonJS.
    Md = require(VENDOR_BUNDLE);
  } catch (e) {
    throw new Error(`cannot load vendored markdown-it: ${e.message}`);
  }
  if (typeof Md !== 'function') {
    throw new Error('vendored markdown-it bundle did not load as a function');
  }
  const hash = crypto.createHash('sha256').update(fs.readFileSync(VENDOR_BUNDLE)).digest('hex');
  if (hash !== VENDOR_SHA256) {
    throw new Error(
      `vendored markdown-it checksum mismatch (found ${hash}, expected ${VENDOR_SHA256}); ` +
      're-vendor markdown-it@15.2.1 dist/browser/markdown-it.umd.min.js'
    );
  }
  MarkdownIt = Md;
  return Md;
}

/** Slug: lowercase; keep Unicode letters, numbers, `-`, `_`; spaces to `-`. */
function slugify(text) {
  let s = String(text).normalize('NFC').trim().toLowerCase();
  s = s.replace(/\s+/g, '-');
  s = s.replace(/[^\p{L}\p{N}\-_]/gu, '');
  s = s.replace(/-{2,}/g, '-').replace(/^-+|-+$/g, '');
  return s;
}

/** Document id: slug of the relative path without extension, segments joined with `-`. */
function documentId(rel) {
  const noExt = rel.replace(/\.(md|markdown)$/i, '');
  return noExt
    .split('/')
    .map(slugify)
    .filter(Boolean)
    .join('-') || 'document';
}

/** Extract plain text from an inline token list (for heading slugs and titles). */
function inlineText(tokens) {
  if (!tokens) return '';
  let out = '';
  for (const t of tokens) {
    if (t.type === 'text' || t.type === 'code_inline') out += t.content;
    else if (t.type === 'image') out += t.content; // alt text
    else if (t.type === 'html_inline') continue;
    else if (t.children) out += inlineText(t.children);
  }
  return out;
}

/**
 * Remove leading front matter (--- ... ---). Returns { body, title }.
 * Only `title` is read from front matter.
 */
function stripFrontMatter(source) {
  const m = /^---\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(source);
  if (!m) return { body: source, title: undefined };
  const block = m[1];
  let title;
  const tm = /^title:[ \t]*(.*?)[ \t]*$/m.exec(block);
  if (tm) {
    title = tm[1].replace(/^(['"])(.*)\1$/, '$2').trim();
    if (title === '') title = undefined;
  }
  return { body: source.slice(m[0].length), title };
}

/** Create one shared markdown-it instance configured per the architecture. */
function createParser() {
  const Md = loadMarkdownIt();
  return new Md({
    html: true,        // recognise raw HTML; the renderers escape it
    linkify: false,
    typographer: false,
  });
}

/**
 * Parse one document.
 *
 * Returns {
 *   rel, abs, docId, fmTitle, title,            // title = display title (H1 text or synthesized)
 *   tokens,                                     // markdown-it token stream
 *   startsWithH1,                               // first top-level heading is an H1
 *   synthesized,                                // true if an H1 was added
 *   headings: [{token, level, text, id, opensSection}],
 *   slugMap: Map(fragment -> heading id),
 * }
 */
function parseDocument(file, md, usedIds) {
  const raw = fs.readFileSync(file.abs, 'utf8');
  const source = raw.normalize('NFC');
  const { body, title: fmTitle } = stripFrontMatter(source);
  const tokens = md.parse(body, {});
  const docId = reserveId(usedIds, documentId(file.rel));

  // Track body-level headings separately for title selection.
  const headings = [];
  const slugMap = new Map();
  for (const t of tokens) {
    if (t.type !== 'heading_open') continue;
    const level = Number(t.tag.slice(1));
    const isTop = t.level === 0; // top level of the document body
    headings.push({ token: t, level, isTop, text: '' });
  }
  // Heading text comes from the inline child that follows heading_open.
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i].type === 'heading_open') {
      const next = tokens[i + 1];
      const h = headings.find((x) => x.token === tokens[i]);
      if (h) h.text = next && next.type === 'inline' ? inlineText(next.children) : '';
    }
  }
  const startsWithH1 = headings.length > 0 && headings[0].isTop && headings[0].level === 1;

  // Assign ids: <document id>--<heading slug>, deduped through the global set.
  const slugCounts = new Map();
  for (const h of headings) {
    let base = slugify(h.text) || 'section';
    // GitHub-style per-document fragment map with duplicate counters.
    const seen = slugCounts.get(base) || 0;
    slugCounts.set(base, seen + 1);
    const fragmentKey = seen === 0 ? base : `${base}-${seen}`;
    const id = reserveId(usedIds, `${docId}--${base}`);
    h.id = id;
    slugMap.set(fragmentKey, id);
    slugMap.set(fragmentKey.toLowerCase(), id);
  }

  const synthesized = !startsWithH1;
  const fallbackTitle = path.basename(file.rel).replace(/\.(md|markdown)$/i, '');
  const title = startsWithH1 ? headings[0].text : (fmTitle || fallbackTitle);

  const headingByToken = new Map();
  for (const h of headings) headingByToken.set(h.token, h);

  // A document that does not start with an H1 (including an empty one) gets a
  // synthesized H1 from front matter `title`, else the file name.
  let synthHeading = null;
  if (synthesized) {
    const text = (fmTitle || fallbackTitle || 'Document').normalize('NFC');
    const base = slugify(text) || 'section';
    synthHeading = {
      id: reserveId(usedIds, `${docId}--${base}`),
      level: 1,
      text,
      isTop: true,
      synthetic: true,
    };
  }

  return {
    rel: file.rel,
    abs: file.abs,
    docId,
    fmTitle,
    title,
    tokens,
    headingByToken,
    synthHeading,
    headings: headings.filter((h) => h.isTop),
    allHeadings: headings,
    slugMap,
    startsWithH1,
    synthesized,
    isEmpty: tokens.length === 0,
  };
}

/** Reserve a page-unique id, appending -1, -2... on repeats. */
function reserveId(used, base) {
  let id = base;
  let n = 1;
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  used.add(id);
  return id;
}

module.exports = {
  loadMarkdownIt,
  createParser,
  parseDocument,
  stripFrontMatter,
  slugify,
  documentId,
  inlineText,
  reserveId,
};
