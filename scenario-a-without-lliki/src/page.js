'use strict';

// Page assembly (architecture §4.7). Builds the single `index.html`.

const { escapeHtml } = require('./render');

// Content Security Policy: no inline script or style, no network. `data:` for
// images is allowed; everything else is same-origin only.
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function articleHtml(doc) {
  const attrs = `data-doc="${escapeHtml(doc.relPath)}"`;
  const inner = doc.html.replace(/\s+$/, '');
  return `<article ${attrs}>\n${inner}\n</article>`;
}

// Mirror the renderer's level stack, resetting at every document boundary.
function tocItems(sections) {
  const roots = [];
  const stack = [];
  for (const section of sections) {
    const depth = section.depth ?? section.level;
    while (stack.length && stack.at(-1).depth >= depth) stack.pop();
    const item = { ...section, depth, children: [] };
    (stack.at(-1)?.children || roots).push(item);
    stack.push(item);
  }
  return roots.map(tocItem).join('');
}

function tocItem({ id, title, children }) {
  const label = escapeHtml(title || 'Untitled');
  const target = escapeHtml(id);
  const control = children.length
    ? `<button type="button" aria-label="Subsections of ${label}" aria-expanded="false" aria-controls="app:${target}"></button>`
    : '';
  const group = children.length
    ? `<ul id="app:${target}" hidden>${children.map(tocItem).join('')}</ul>`
    : '';
  return `<li><div class="toc-row"><a href="#${target}">${label}</a>${control}</div>${group}</li>
`;
}

function icon(path) {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg>`;
}

// Static controls; search.js reveals the toggle and drives the rest.
const SEARCH = `<div class="search" role="search">
      <button type="button" data-search-toggle aria-label="Search" aria-controls="app:search" aria-expanded="false" title="Search (Ctrl/Cmd+K)" hidden>${icon('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5 21 21')}</button>
      <div id="app:search" data-search-panel hidden>
        <input type="search" data-search-input aria-label="Search the wiki" placeholder="Search" autocomplete="off" spellcheck="false">
        <span data-search-count role="status"></span>
        <button type="button" data-search-prev aria-label="Previous match" title="Previous match (Shift+Enter)" disabled>${icon('M6 15l6-6 6 6')}</button>
        <button type="button" data-search-next aria-label="Next match" title="Next match (Enter)" disabled>${icon('M6 9l6 6 6-6')}</button>
        <button type="button" data-search-close aria-label="Close search" title="Close (Esc)">${icon('M6 6l12 12M18 6 6 18')}</button>
        <p data-search-empty role="status" hidden>No matches found</p>
      </div>
    </div>`;

// documents: array of { relPath, html, sections }.
function buildPage({ title, documents }) {
  const body = documents.map(articleHtml).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escapeHtml(CSP)}">
<link rel="icon" href="data:,">
<title>${escapeHtml(title)}</title>
<link rel="stylesheet" href="app.css">
</head>
<body>
<header class="site-header">
  <div class="site-header-inner">
    <span class="wiki-name" data-wiki-name>${escapeHtml(title)}</span>
    ${SEARCH}
    <button type="button" data-toc-toggle aria-controls="app:toc" aria-expanded="false">Contents</button>
  </div>
</header>
<nav data-toc id="app:toc" aria-label="Contents">
  <div class="toc-title">Contents</div>
  <ul>${documents.map(doc => tocItems(doc.sections)).join('')}</ul>
</nav>
<main data-content class="content">
${body}
</main>
<script src="app.js" defer></script>
<script src="search.js" defer></script>
</body>
</html>
`;
}

// Resolve the wiki name (interpretation I-08): config title, else the first
// heading of the first published document, else the wiki folder name.
function resolveTitle({ configTitle, documents, wikiDirName }) {
  if (configTitle) return configTitle;
  if (documents.length && documents[0].sections.length) {
    const first = documents[0].sections[0];
    if (first.title) return first.title;
  }
  return wikiDirName || 'Wiki';
}

module.exports = { buildPage, resolveTitle, CSP };
