'use strict';
// Link and asset resolution. Runs after every document has ids, so all
// cross-document fragments are known before any link is rewritten.

const path = require('path');
const fs = require('fs');

const { slugify } = require('./document');
const { makeExcluder } = require('./discover');

const ALLOWED_ASSET_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'svg', 'pdf', 'txt', 'csv', 'json',
]);
const ALLOWED_LINK_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);

const SCHEME_RE = /^([A-Za-z][A-Za-z0-9+.-]*):/;

function decodeSafe(href) {
  try {
    return decodeURIComponent(href);
  } catch {
    return href; // leave malformed escapes as-is; they will not resolve
  }
}

/** Percent-encode each path segment for the output URL. */
function encodeAssetPath(rel) {
  return rel.split('/').map(encodeURIComponent).join('/');
}

/** Reject obvious active SVG content; never reuse checks across builds. */
function svgIsUnsafe(abs) {
  const source = fs.readFileSync(abs, 'utf8');
  return /<(?:[\w.-]+:)?script[\s>/]/i.test(source)
    || /\son[a-z]+\s*=/i.test(source)
    || /javascript\s*:/i.test(source)
    || source.includes('\0');
}

/**
 * @param ctx {
 *   wikiRoot: string,        // absolute, real
 *   files: Map(rel -> {rel, abs}),   // visible files (post-exclusion)
 *   dirs: Set(rel),                  // visible directories ('' = root)
 *   docsByRel: Map(rel -> doc),      // publishable documents
 *   docOrder: Map(rel -> index),     // discovery rank within a folder
 *   config, warnings: string[],
 * }
 */
function createResolver(ctx) {
  const excluded = makeExcluder(ctx.config);
  const assets = new Map(); // wikiRel -> output URL ('files/...')

  /** Resolve a target to the first (index-ish) document inside a folder. */
  function folderIndex(folderRel) {
    let best = null;
    for (const [rel] of ctx.docsByRel) {
      const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '';
      if (dir !== folderRel) continue;
      if (!best) best = rel;
      // docsByRel is iterated in discovery order; first wins.
    }
    return best;
  }

  /** Resolve a fragment against a document's slug map. */
  function resolveFragment(doc, frag, href) {
    if (!frag) return { href: `#${doc.docId}` };
    let id = doc.slugMap.get(frag) || doc.slugMap.get(frag.toLowerCase())
      || doc.slugMap.get(slugify(frag));
    if (!id) {
      ctx.warnings.push(`missing anchor "${frag}" in ${doc.rel} (from ${href})`);
      return { href: `#${doc.docId}`, missingAnchor: true };
    }
    return { href: `#${id}` };
  }

  /** Normalize a joined relative path; returns null when escaping the root. */
  function normalizeWithin(fromDir, target) {
    const joined = path.posix.normalize(
      (fromDir ? `${fromDir}/` : '') + target
    );
    if (joined === '..' || joined.startsWith('../')) return null;
    if (path.posix.isAbsolute(joined)) return null;
    return joined;
  }

  /**
   * Classify one link/image reference from `docRel`.
   * Returns { kind, href?, missingAnchor? }:
   *  kind: 'anchor' | 'external' | 'asset' | 'broken' | 'inert'
   */
  function resolve(docRel, hrefRaw, isImage) {
    if (typeof hrefRaw !== 'string' || hrefRaw.trim() === '') {
      const id = docIdOf(docRel);
      if (isImage || !id) return { kind: 'broken' };
      return { kind: 'anchor', href: `#${id}` };
    }
    const href = hrefRaw.trim();

    // Pure fragment: same document.
    if (href.startsWith('#')) {
      const doc = ctx.docsByRel.get(docRel);
      const frag = decodeSafe(href.slice(1));
      if (!doc) return { kind: 'broken' };
      const r = resolveFragment(doc, frag, hrefRaw);
      return { kind: 'anchor', ...r };
    }

    // Scheme check on the raw string before the fragment.
    const hashAt = href.indexOf('#');
    const target = decodeSafe(hashAt === -1 ? href : href.slice(0, hashAt));
    const frag = hashAt === -1 ? '' : decodeSafe(href.slice(hashAt + 1));
    const scheme = SCHEME_RE.exec(href);
    if (scheme) {
      if (ALLOWED_LINK_SCHEMES.has(scheme[1].toLowerCase())) {
        return { kind: 'external', href };
      }
      return { kind: 'inert' }; // javascript:, data:, vbscript:, ftp:, ...
    }
    if (target.startsWith('//')) return { kind: 'inert' }; // protocol-relative

    // Relative path from the document's directory.
    const docDir = docRel.includes('/') ? docRel.slice(0, docRel.lastIndexOf('/')) : '';
    const rel = normalizeWithin(docDir, target);
    if (rel === null) return { kind: 'broken' }; // escapes the wiki root

    // Known publishable document?
    const doc = ctx.docsByRel.get(rel);
    if (doc) {
      const r = resolveFragment(doc, frag, hrefRaw);
      return { kind: 'anchor', ...r };
    }

    // Directory (with or without trailing slash)?
    const folder = rel === '.' || rel === './' ? '' : rel.replace(/\/+$/, '');
    if (ctx.dirs.has(folder)) {
      const indexRel = folderIndex(folder);
      if (indexRel) {
        const r = resolveFragment(ctx.docsByRel.get(indexRel), frag, hrefRaw);
        return { kind: 'anchor', ...r };
      }
    }

    // Visible asset with an allowed extension?
    if (ctx.files.has(rel)) {
      const ext = (path.extname(rel).slice(1) || '').toLowerCase();
      if (ALLOWED_ASSET_EXTENSIONS.has(ext)) {
        const file = ctx.files.get(rel);
        if (ext === 'svg' && svgIsUnsafe(file.abs)) {
          ctx.warnings.push(`unsafe SVG treated as missing: ${rel}`);
          return { kind: 'broken' };
        }
        if (!assets.has(rel)) assets.set(rel, `files/${encodeAssetPath(rel)}`);
        return { kind: 'asset', href: assets.get(rel) };
      }
      // Visible but unpublishable (e.g. another .md not in include globs).
      return { kind: 'broken' };
    }

    // Excluded or missing.
    if (excluded(rel)) {
      ctx.warnings.push(`link to excluded target: ${rel}`);
    } else {
      ctx.warnings.push(`link to missing target: ${rel}`);
    }
    return { kind: 'broken' };
  }

  function docIdOf(docRel) {
    const d = ctx.docsByRel.get(docRel);
    return d ? d.docId : null;
  }

  /** Attach resolution decisions to link and image tokens of a document. */
  function applyTo(doc) {
    const visit = (tokens) => {
      for (const t of tokens) {
        if (t.type === 'link_open') {
          t.meta = t.meta || {};
          const href = t.attrGet('href') || '';
          const decision = resolve(doc.rel, href, false);
          if (decision.kind === 'broken') {
            ctx.warnings.push(`broken link "${href}" in ${doc.rel}`);
          }
          t.meta.wvLink = decision;
        } else if (t.type === 'link_close') {
          // matched via nesting at render time
        } else if (t.type === 'image') {
          t.meta = t.meta || {};
          const src = t.attrGet('src') || '';
          const decision = resolve(doc.rel, src, true);
          if (decision.kind === 'broken') {
            ctx.warnings.push(`missing image "${src}" in ${doc.rel}`);
          }
          t.meta.wvImage = decision;
        }
        if (t.children) visit(t.children);
      }
    };
    visit(doc.tokens);
  }

  return { resolve, applyTo, assets };
}

module.exports = { createResolver, ALLOWED_ASSET_EXTENSIONS, ALLOWED_LINK_SCHEMES, encodeAssetPath, decodeSafe };
