'use strict';

// Rendering pipeline (architecture §4.4–§4.6).
//
// Phase 1: parse every document, build the section tree, and assign stable,
//          unique ids. This must finish for all documents before links are
//          resolved, because a link in document A may point to a section of a
//          later document B.
// Phase 2: serialise each document to HTML, resolving internal links,
//          cross-document links and relative assets, recording copied assets
//          and warnings.
//
// Safety: `html:false` renders raw HTML as escaped text; markdown-it's default
// link validator refuses `javascript:` and similar URLs; table alignment is
// rewritten from an inline `style` to a class so the strict CSP still applies
// it. Nothing here trusts document content.

const fs = require('fs');
const path = require('path');
const mdit = require('../vendor/markdown-it.umd.min.js');
const MarkdownIt = mdit.default || mdit;
const slug = require('./slug');

const ALLOWED_ASSET_EXT = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'svg', 'pdf', 'txt', 'csv', 'json',
]);
const INTERNAL_MD_EXT = 'md';

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(s) {
  return escapeHtml(s);
}

// Encode a relative path (array of segments) for a URL, keeping `/`.
function encodeUrlPath(segments) {
  return segments.map((s) => encodeURIComponent(s)).join('/');
}

// Conservative SVG rejection. A filter, not a sanitiser (documented limitation).
function svgLooksUnsafe(text) {
  const s = text.toLowerCase();
  return (
    s.includes('<script') ||
    /\son[a-z]+\s*=/.test(s) ||
    s.includes('javascript:') ||
    s.includes('<foreignobject')
  );
}

function makeMd() {
  const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
  const alignClass = (style) => {
    if (!style) return null;
    if (style.includes('left')) return 'align-left';
    if (style.includes('right')) return 'align-right';
    if (style.includes('center')) return 'align-center';
    return null;
  };
  for (const type of ['th_open', 'td_open']) {
    md.renderer.rules[type] = (tokens, idx, options) => {
      const token = tokens[idx];
      const cls = alignClass(token.attrGet('style'));
      if (cls) token.attrs = [['class', cls]];
      return md.renderer.renderToken(tokens, idx, options);
    };
  }
  // Control tokens for section wrapping (emitted by buildSections).
  md.renderer.rules.section_open = (tokens, idx) => {
    const m = tokens[idx].meta;
    return `<section data-section data-level="${m.level}" data-id="${escapeAttr(m.id)}">\n`;
  };
  md.renderer.rules.section_close = () => '</section>\n';
  md.renderer.rules.empty_note = () =>
    '<p class="empty-note" data-empty aria-hidden="true"></p>\n';
  return md;
}

function newToken(type, tag, nesting, meta) {
  const t = new MarkdownIt.Token(type, tag, nesting);
  t.meta = meta || {};
  return t;
}

// markdown-it's Token has no clone(); copy the fields we mutate.
function cloneToken(t) {
  const c = new MarkdownIt.Token(t.type, t.tag, t.nesting);
  c.attrs = t.attrs ? t.attrs.slice() : null;
  c.map = t.map;
  c.level = t.level;
  c.content = t.content;
  c.markup = t.markup;
  c.info = t.info;
  c.meta = t.meta;
  c.block = t.block;
  c.hidden = t.hidden;
  if (t.children) c.children = t.children;
  return c;
}

// --- Front matter and text normalisation ---------------------------------

// Returns { body, title } where body is the Markdown without a leading YAML
// front matter block, and title is the `title:` value if present.
function extractFrontMatter(text) {
  const normalized = text.replace(/^\uFEFF/, '').normalize('NFC');
  const lines = normalized.split(/\r?\n/);
  if (lines[0] && lines[0].trim() === '---') {
    // Find a closing ---; only accept a block of `key: value` lines.
    let end = -1;
    let valid = true;
    let title = null;
    for (let i = 1; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.trim() === '---') { end = i; break; }
      if (line.trim() === '') { valid = false; break; }
      const m = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
      if (!m) { valid = false; break; }
      if (m[1] === 'title') title = m[2].trim().replace(/^["']|["']$/g, '');
    }
    if (end > 0 && valid) {
      return { body: lines.slice(end + 1).join('\n'), title };
    }
  }
  return { body: normalized, title: null };
}

function fileTitle(relPath, fmTitle) {
  if (fmTitle) return fmTitle;
  const base = path.basename(relPath).replace(/\.md$/i, '');
  return base || 'Document';
}

// --- Section building (phase 1) ------------------------------------------

function collectText(children) {
  let s = '';
  for (const c of children) {
    if (c.type === 'text' || c.type === 'code_inline') s += c.content;
    else if (c.type === 'image') s += collectText(c.children || []);
    else if (c.children) s += collectText(c.children);
  }
  return s;
}

// Assigns ids to all headings and splices section_open/close around all
// headings. Mutates and returns { tokens, sections }.
function buildSections(tokens, ctx) {
  const { docSlug, anchorCounts, usedIds } = ctx;
  const sections = [];
  const stack = [];
  const out = [];

  const makeId = (text) => {
    const raw = slug.anchorFromText(text);
    let anchor = raw;
    if (anchorCounts.has(raw)) {
      const n = anchorCounts.get(raw) + 1;
      anchorCounts.set(raw, n);
      anchor = `${raw}-${n}`;
    } else {
      anchorCounts.set(raw, 0);
    }
    let base = `${docSlug}--${anchor}`;
    let id = base;
    let k = 0;
    while (usedIds.has(id)) { k += 1; id = `${base}-${k}`; }
    usedIds.add(id);
    return { id, anchor };
  };

  function closeSection() {
    out.push(newToken('section_close', 'section', 0));
    stack.pop();
  }

  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    if (t.type === 'heading_open') {
      const hLevel = parseInt(t.tag.slice(1), 10);

      const inline = tokens[i + 1];
      const closeTok = tokens[i + 2];
      const text = inline && inline.type === 'inline' ? collectText(inline.children || []) : '';
      const { id, anchor } = makeId(text);
      const open = cloneToken(t);
      open.attrs = open.attrs ? open.attrs.slice() : [];
      open.attrSet('id', id);

      // Heading ranks compete only within the same Markdown container.
      while (stack.at(-1)?.scope === t.level && stack.at(-1).level >= hLevel) {
        closeSection();
      }
      out.push(newToken('section_open', 'section', 0, { level: hLevel, id }));
      stack.push({ scope: t.level, level: hLevel });
      sections.push({ level: hLevel, depth: stack.length, id, anchor, title: text });
      out.push(open);
      if (inline) out.push(inline);
      if (closeTok) out.push(closeTok);
      i += 3;
      continue;
    }
    // End local sections before closing a list item or blockquote.
    while (stack.length && stack.at(-1).scope > t.level) closeSection();
    out.push(t);
    i += 1;
  }
  while (stack.length) closeSection();
  return { tokens: out, sections };
}

// --- Link / asset resolution (phase 2) -----------------------------------

const EXTERNAL_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

// Resolve one link or image target. Returns an object describing the outcome.
//   { kind: 'external', url }
//   { kind: 'internal', id, broken }        (broken = anchor not found)
//   { kind: 'asset', url }                  (asset recorded for copying)
//   { kind: 'broken' }                       (missing / excluded file)
//   { kind: 'rejected' }                     (unsafe scheme)
function resolveTarget(target, docRel, ctx) {
  const {
    absWiki, docIndex, assetRegistry, warnings, excluded, existsInWiki,
  } = ctx;

  // Split before decoding: %23 is part of a filename, not a fragment.
  function decode(value) {
    try { return decodeURIComponent(value); } catch { return value; }
  }
  const hashAt = target.indexOf('#');
  const filePart = decode(hashAt < 0 ? target : target.slice(0, hashAt));
  const frag = hashAt < 0 ? '' : decode(target.slice(hashAt + 1));

  // Same-document anchor.
  if (filePart === '' && frag !== '') {
    const info = docIndex.get(docRel);
    const found = info && info.anchorToId[frag];
    if (found) return { kind: 'internal', id: found, broken: false };
    if (info && info.firstId) {
      warn(warnings, docRel, `anchor #${frag} not found`);
      return { kind: 'internal', id: info.firstId, broken: true };
    }
    return { kind: 'broken' };
  }

  // Scheme present: keep safe externals, reject the rest.
  if (filePart && (EXTERNAL_RE.test(filePart) || filePart.startsWith('//'))) {
    if (/^(https?:|mailto:)/i.test(filePart) || filePart.startsWith('//')) {
      return { kind: 'external', url: target };
    }
    return { kind: 'rejected' };
  }

  // Resolve a relative path inside the wiki.
  let relInWiki;
  if (filePart.startsWith('/')) {
    relInWiki = path.posix.normalize(filePart.slice(1));
  } else {
    const dir = path.posix.dirname(docRel);
    relInWiki = path.posix.normalize(path.posix.join(dir === '.' ? '' : dir, filePart));
  }
  if (relInWiki.startsWith('..') || path.posix.isAbsolute(relInWiki)) {
    return { kind: 'broken' }; // escapes the wiki
  }

  // Published document target.
  if (/\.md$/i.test(relInWiki) && docIndex.has(relInWiki) && !excluded(relInWiki)) {
    const info = docIndex.get(relInWiki);
    if (frag === '') return { kind: 'internal', id: info.firstId, broken: false };
    const found = info.anchorToId[frag];
    if (found) return { kind: 'internal', id: found, broken: false };
    warn(warnings, docRel, `anchor #${frag} not found in ${relInWiki}`);
    return { kind: 'internal', id: info.firstId, broken: true };
  }

  // Excluded document: never reveal.
  if (/\.md$/i.test(relInWiki) && excluded(relInWiki)) {
    warn(warnings, docRel, `link to excluded file ${relInWiki}`);
    return { kind: 'broken' };
  }

  // Asset: must be inside the wiki, exist, be allowed, not excluded. A symlink
  // is followed only when its real target also sits inside the wiki and is not
  // excluded (the same rule discovery applies to documents, D-09).
  const ext = path.extname(relInWiki).slice(1).toLowerCase();
  if (excluded(relInWiki)) {
    warn(warnings, docRel, `asset excluded ${relInWiki}`);
    return { kind: 'broken' };
  }
  if (!existsInWiki(relInWiki)) {
    warn(warnings, docRel, `missing asset ${relInWiki}`);
    return { kind: 'broken' };
  }
  let realAbs;
  try {
    realAbs = ctx.resolveAssetRealPath(relInWiki);
  } catch {
    warn(warnings, docRel, `missing asset ${relInWiki}`);
    return { kind: 'broken' };
  }
  const inside = realAbs === ctx.wikiReal || realAbs.startsWith(`${ctx.wikiReal}${path.sep}`);
  if (!inside) {
    warn(warnings, docRel, `asset outside the wiki ${relInWiki}`);
    return { kind: 'broken' };
  }
  const targetRel = path.relative(ctx.wikiReal, realAbs).split(path.sep).join('/');
  if (targetRel !== relInWiki && excluded(targetRel)) {
    warn(warnings, docRel, `asset excluded ${relInWiki}`);
    return { kind: 'broken' };
  }
  if (!ALLOWED_ASSET_EXT.has(ext)) {
    warn(warnings, docRel, `asset type not allowed ${relInWiki}`);
    return { kind: 'broken' };
  }
  if (ext === 'svg' && svgLooksUnsafe(ctx.readAsset(relInWiki))) {
    warn(warnings, docRel, `svg rejected ${relInWiki}`);
    return { kind: 'broken' };
  }
  if (!assetRegistry.has(relInWiki)) assetRegistry.set(relInWiki, { ext });
  let url = `wiki/${encodeUrlPath(relInWiki.split('/'))}`;
  if (frag) url += `#${encodeUrlPath([frag])}`;
  return { kind: 'asset', url };
}

function warn(list, file, message) {
  list.push({ file, message });
}

// --- Document renderer (phase 2) -----------------------------------------

// Resolves links and images by installing renderer rules for a single render
// pass. A small stack pairs a rewritten broken `<a>` with its `</a>` close so
// both become a `<span>`. All inserted markup is escaped from token data; the
// document content itself is never trusted.
function renderDocumentHtml(md, tokens, ctx) {
  const rules = md.renderer.rules;
  const hadLinkOpen = Object.prototype.hasOwnProperty.call(rules, 'link_open');
  const savedLink = rules.link_open;
  const savedImg = rules.image;

  rules.link_open = (tokens_, idx, options, env, slf) => {
    const token = tokens_[idx];
    const href = token.attrGet('href');
    const r = resolveTarget(href, env.docRel, ctx);
    if (r.kind === 'external') {
      ctx._linkStack.push('a');
      token.attrSet('rel', 'noopener noreferrer');
      token.attrSet('target', '_blank');
      return slf.renderToken(tokens_, idx, options);
    }
    if (r.kind === 'internal') {
      ctx._linkStack.push('a');
      token.attrSet('href', `#${r.id}`);
      if (r.broken) token.attrJoin('class', 'broken-link');
      return slf.renderToken(tokens_, idx, options);
    }
    if (r.kind === 'asset') {
      ctx._linkStack.push('a');
      token.attrSet('href', r.url);
      return slf.renderToken(tokens_, idx, options);
    }
    // broken or rejected: emit an inert span instead of a link.
    ctx._linkStack.push('span');
    token.tag = 'span';
    token.attrs = [['class', 'broken-link']];
    return slf.renderToken(tokens_, idx, options);
  };
  rules.link_close = (tokens_, idx, options, env, slf) => {
    const tag = ctx._linkStack.pop() || 'a';
    tokens_[idx].tag = tag;
    return slf.renderToken(tokens_, idx, options);
  };

  rules.image = (tokens_, idx, options, env, slf) => {
    const token = tokens_[idx];
    const src = token.attrGet('src');
    const alt = collectText(token.children || []);
    const r = resolveTarget(src, env.docRel, ctx);
    if (r.kind === 'asset') {
      return `<img src="${escapeAttr(r.url)}" alt="${escapeAttr(alt)}" loading="lazy">`;
    }
    if (r.kind === 'external') {
      // I-07: external images are not loaded; show the alt text as a link.
      return `<a class="external-image" href="${escapeAttr(r.url)}" rel="noopener noreferrer" target="_blank">${escapeHtml(alt)}</a>`;
    }
    // missing / broken / rejected
    return `<span class="missing-asset" role="img" aria-label="${escapeAttr(alt)}">${escapeHtml(alt)}</span>`;
  };

  ctx._linkStack = [];
  try {
    return md.renderer.render(tokens, md.options, { docRel: ctx.currentDoc });
  } finally {
    if (hadLinkOpen) rules.link_open = savedLink; else delete rules.link_open;
    rules.image = savedImg;
    delete rules.link_close;
    ctx._linkStack = [];
  }
}

// --- Top-level build -----------------------------------------------------

// docs: ordered array of { relPath, absPath }.
// Returns { documents, warnings, assets, docIndex }.
function buildSite(docs, options) {
  const { absWiki, excluded } = options;
  const md = makeMd();
  const warnings = [];
  const assetRegistry = new Map();
  const usedIds = new Set();

  const existsInWiki = (relInWiki) => {
    try {
      const st = fs.statSync(path.join(absWiki, relInWiki));
      return st.isFile();
    } catch {
      return false;
    }
  };
  const readAbs = (relInWiki) => {
    try {
      return fs.readFileSync(path.join(absWiki, relInWiki), 'utf8');
    } catch {
      return '';
    }
  };
  let wikiReal;
  try {
    wikiReal = fs.realpathSync(absWiki);
  } catch {
    wikiReal = absWiki;
  }

  // --- Phase 1: parse + sections + ids ---
  const parsed = [];
  const docIndex = new Map(); // relPath -> { firstId, anchorToId, slug, sections }
  for (const doc of docs) {
    const raw = fs.readFileSync(doc.absPath, 'utf8');
    const { body, title } = extractFrontMatter(raw);
    const isEmpty = body.trim() === '';
    let tokens = md.parse(body, {});
    const docSlug = slug.docSlugFromPath(doc.relPath);

    // I-05 / I-04: ensure the document starts with a level-0 heading.
    const firstReal = tokens.find((t) => t.type === 'heading_open' && t.level === 0);
    if (!firstReal) {
      const titleText = fileTitle(doc.relPath, title);
      const heading = makeSyntheticHeading(titleText);
      tokens = heading.concat(tokens);
    } else if (tokens[0].type !== 'heading_open' || tokens[0].level !== 0) {
      // Content precedes the first heading: wrap it under a title heading.
      const titleText = fileTitle(doc.relPath, title);
      const heading = makeSyntheticHeading(titleText);
      tokens = heading.concat(tokens);
    }
    if (isEmpty) {
      tokens = tokens.concat([newToken('empty_note', 'p', 0)]);
    }

    const built = buildSections(tokens, {
      docSlug,
      anchorCounts: new Map(),
      usedIds,
    });
    const anchorToId = Object.create(null);
    for (const s of built.sections) if (!(s.anchor in anchorToId)) anchorToId[s.anchor] = s.id;
    parsed.push({
      relPath: doc.relPath,
      tokens: built.tokens,
      sections: built.sections,
    });
    docIndex.set(doc.relPath, {
      firstId: built.sections.length ? built.sections[0].id : null,
      anchorToId,
      slug: docSlug,
      sections: built.sections,
      isEmpty,
    });
  }

  // --- Phase 2: render with link/asset resolution ---
  const ctx = {
    absWiki, docIndex, warnings, excluded,
    existsInWiki,
    wikiReal,
    resolveAssetRealPath: (rel) => fs.realpathSync(path.join(absWiki, rel)),
    assetRegistry,
    currentDoc: null,
  };
  ctx.readAsset = (rel) => readAbs(rel);
  const documents = [];
  for (const doc of parsed) {
    ctx.currentDoc = doc.relPath;
    const html = renderDocumentHtml(md, doc.tokens, ctx);
    documents.push({
      relPath: doc.relPath,
      html,
      sections: doc.sections,
      isEmpty: docIndex.get(doc.relPath).isEmpty,
    });
  }

  return { documents, warnings, assets: assetRegistry, docIndex };
}

function makeSyntheticHeading(text) {
  const open = newToken('heading_open', 'h1', 1);
  const inline = newToken('inline', '', 0);
  const t = newToken('text', '', 0);
  t.content = text;
  inline.children = [t];
  inline.content = text;
  const close = newToken('heading_close', 'h1', -1);
  return [open, inline, close];
}

module.exports = {
  escapeHtml,
  escapeAttr,
  encodeUrlPath,
  svgLooksUnsafe,
  ALLOWED_ASSET_EXT,
  makeMd,
  extractFrontMatter,
  buildSections,
  buildSite,
  collectText,
};
