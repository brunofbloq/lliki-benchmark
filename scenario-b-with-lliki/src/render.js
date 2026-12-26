'use strict';
// Rendering: safe markdown-it rules, document sections, and the page template.

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { escapeHtml } = require('./util');

// Ids reserved for template elements (prefix wv-). Registered in the global
// id set before documents claim theirs.
const TEMPLATE_IDS = ['wv-contents', 'wv-search'];

/** Find the link_open matching a link_close token. */
function matchLinkOpen(tokens, idx) {
  let level = 0;
  for (let i = idx - 1; i >= 0; i -= 1) {
    if (tokens[i].type === 'link_close') level += 1;
    else if (tokens[i].type === 'link_open') {
      if (level === 0) return tokens[i];
      level -= 1;
    }
  }
  return null;
}

/**
 * Install the safe renderer rules on a markdown-it instance:
 *  - raw HTML is escaped, comments dropped (never emitted)
 *  - headings open and close sections, ids from the document pass
 *  - links/images use resolution decisions attached by links.js
 *  - table alignment styles become classes (no inline style= attributes)
 */
function installRules(md) {
  md.renderer.rules.html_block = (tokens, idx) => {
    const content = tokens[idx].content.trim();
    if (!content || content.startsWith('<!--')) return '';
    return `<div class="raw-html">${escapeHtml(content)}</div>\n`;
  };
  md.renderer.rules.html_inline = (tokens, idx) => {
    const content = tokens[idx].content.trim();
    if (!content || content.startsWith('<!--')) return '';
    return escapeHtml(content);
  };

  // A quoted/list heading cannot close a section outside its container.
  function closeSections(stack, depth, level = 0) {
    let html = '';
    while (stack.length && stack.at(-1).depth === depth && stack.at(-1).level >= level) {
      stack.pop();
      html += '</section>';
    }
    return html;
  }

  for (const type of ['blockquote_close', 'list_item_close']) {
    md.renderer.rules[type] = (tokens, idx, options, env, self) =>
      closeSections(env.stack, tokens[idx].level + 1) + self.renderToken(tokens, idx, options);
  }

  md.renderer.rules.heading_open = (tokens, idx, options, env) => {
    const t = tokens[idx];
    const h = env.headingByToken.get(t);
    const end = closeSections(env.stack, t.level, h.level);
    env.stack.push({ depth: t.level, level: h.level });
    h.sectionDepth = env.stack.length;
    return `${end}<section data-section><h${h.level} id="${escapeHtml(h.id)}">`;
  };
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const d = tokens[idx].meta.wvLink;
    if (!d) return self.renderToken(tokens, idx, options);
    if (d.kind === 'anchor' || d.kind === 'external' || d.kind === 'asset') {
      const cls = d.missingAnchor ? ' class="link-missing-anchor"' : '';
      const rel = d.kind === 'external' ? ' rel="noopener noreferrer"' : '';
      return `<a href="${escapeHtml(d.href)}"${cls}${rel}>`;
    }
    if (d.kind === 'inert') return '<span class="link-inert">';
    return '<span class="link-broken">';
  };
  md.renderer.rules.link_close = (tokens, idx, options, env, self) => {
    const open = matchLinkOpen(tokens, idx);
    const d = open && open.meta.wvLink;
    if (d && (d.kind === 'broken' || d.kind === 'inert')) return '</span>';
    return '</a>';
  };

  md.renderer.rules.image = (tokens, idx) => {
    const t = tokens[idx];
    const alt = escapeHtml(t.content || '');
    const d = t.meta.wvImage;
    const title = t.attrs
      ? t.attrs.filter(([k]) => k === 'title').map(([, v]) => ` title="${escapeHtml(v)}"`).join('')
      : '';
    if (!d || d.kind === 'broken') {
      // Missing, excluded or unsafe: placeholder with alt text, never an <img>.
      return `<span class="img-missing" role="img" aria-label="${alt || 'image'}">${alt || 'image'}</span>`;
    }
    if (d.kind === 'inert') return alt;
    if (d.kind === 'external') {
      // Remote image: a plain link showing the alt text; no runtime request.
      return `<a class="img-remote" href="${escapeHtml(d.href)}" rel="noopener noreferrer">${alt || escapeHtml(d.href)}</a>`;
    }
    if (d.kind === 'anchor') {
      // Image path pointed at a wiki document: not a renderable asset.
      return `<span class="img-missing" role="img" aria-label="${alt || 'image'}">${alt || 'image'}</span>`;
    }
    return `<img src="${escapeHtml(d.href)}" alt="${alt}"${title}>`;
  };

  for (const tag of ['th_open', 'td_open']) {
    md.renderer.rules[tag] = (tokens, idx) => {
      const t = tokens[idx];
      const style = t.attrGet ? t.attrGet('style') : null;
      const m = style && /text-align:\s*(left|center|right)/.exec(style);
      const cls = m ? ` class="align-${m[1]}"` : '';
      const scope = tag === 'th_open' ? ' scope="col"' : '';
      // Never emit inline style attributes (CSP hygiene).
      return `<${t.tag}${cls}${scope}>`;
    };
  }
}

/** Render one document to HTML. */
function renderDocument(doc, md) {
  const env = { stack: [], headingByToken: doc.headingByToken };
  let out = `<article class="doc" id="${escapeHtml(doc.docId)}" data-doc="${escapeHtml(doc.rel)}">\n`;
  if (doc.synthHeading) {
    // A document that does not start with an H1 gets a synthesized one; it is
    // the document's outer section, so real headings nest inside it.
    const h = doc.synthHeading;
    out += '<section data-section>';
    env.stack.push({ depth: 0, level: 1 });
    h.sectionDepth = 1;
    out += `<h1 id="${escapeHtml(h.id)}">${escapeHtml(h.text)}</h1>\n`;
  }
  if (doc.isEmpty && doc.synthHeading) {
    out += `<p class="doc-empty" data-search-skip>This document is empty.</p>\n`;
  }
  out += md.renderer.render(doc.tokens, md, env);
  while (env.stack.length) {
    out += '</section>';
    env.stack.pop();
  }
  out += '\n</article>\n';
  return out;
}

function renderToc(docs) {
  const root = { level: 0, children: [] };
  const stack = [root];
  for (const doc of docs) {
    const headings = doc.synthHeading ? [doc.synthHeading, ...doc.allHeadings] : doc.allHeadings;
    for (const { id, sectionDepth: level, text } of headings) {
      while (stack.at(-1).level >= level) stack.pop();
      const item = { id, level, text, children: [] };
      stack.at(-1).children.push(item);
      stack.push(item);
    }
  }

  function list(items) {
    return '<ul>' + items.map(({ id, text, children }) => {
      const label = escapeHtml(text || 'Untitled');
      const toggle = children.length
        ? `<button hidden aria-label="Subsections of ${label}" aria-expanded="true"></button>`
        : '';
      return `<li>${toggle}<a href="#${escapeHtml(id)}">${label}</a>` +
        (children.length ? list(children) : '') + '</li>';
    }).join('\n') + '</ul>';
  }
  return list(root.children);
}

function client(name) {
  return fs.readFileSync(path.join(__dirname, 'client', name), 'utf8').replace(/\r\n?/g, '\n');
}

function hash(source) {
  return "'sha256-" + crypto.createHash('sha256').update(source).digest('base64') + "'";
}

function renderPage({ wikiName, docsHtml, docs }) {
  const css = client('reader.css');
  // search.js listens after toc.js, so the drawer gets first use of Escape.
  const script = client('toc.js') + client('search.js');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${hash(css)}; script-src ${hash(script)}; img-src 'self' data:; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" href="data:,">
<title>${escapeHtml(wikiName)}</title>
<style>${css}</style>
</head>
<body>
<header>
<span data-wiki-name>${escapeHtml(wikiName)}</span>
<button data-search-toggle hidden aria-label="Search" aria-controls="wv-search" aria-expanded="false"></button>
<div data-search-panel id="wv-search" role="search" hidden>
<input type="search" data-search-input aria-label="Search this wiki" placeholder="Search" autocomplete="off" spellcheck="false">
<div class="search-status" aria-live="polite">
<span data-search-count></span>
<span data-search-position></span>
<span data-search-empty hidden>No matches found</span>
</div>
<button type="button" data-search-prev aria-label="Previous match" title="Previous match (Shift+Enter)" disabled></button>
<button type="button" data-search-next aria-label="Next match" title="Next match (Enter)" disabled></button>
<button type="button" data-search-close aria-label="Close search" title="Close search (Esc)">&times;</button>
</div>
<button data-menu aria-controls="wv-contents" aria-expanded="false">Contents</button>
</header>
<nav data-toc id="wv-contents" aria-label="Contents">
<strong>Contents</strong>
${renderToc(docs)}
</nav>
<main data-content>
${docsHtml.join('\n')}
</main>
<script>${script}</script>
</body>
</html>
`;
}

module.exports = { installRules, renderDocument, renderPage, TEMPLATE_IDS };
