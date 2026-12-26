'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const render = require('../../src/render');
const discover = require('../../src/discover');
const { tmpWiki } = require('./helpers');

// Build a site from a wiki dir; returns the render result plus the index HTML.
function build(files, opts = {}) {
  const dir = tmpWiki(files);
  const docs = discover.discover(dir, {
    include: ['**/*.md'], exclude: [], order: [],
    useDefaultExcludes: opts.useDefaultExcludes !== false,
  });
  const excludedFn = (rel) => (opts.useDefaultExcludes !== false && discover.isDefaultExcluded(rel));
  const site = render.buildSite(docs, { absWiki: dir, excluded: excludedFn });
  return { dir, site, html: site.documents.map((d) => d.html).join('\n') };
}

function headingIds(html) {
  return [...html.matchAll(/<h[1-6] id="([^"]*)"/g)].map((m) => m[1]);
}

test('sections nest by heading level, ids are prefixed by doc slug', () => {
  const { html } = build({ 'a/one.md': '# Top\n## Sub\n### Deep\n## Sub2\n' });
  assert.match(html, /<section data-section data-level="1" data-id="a-one--top">/);
  assert.match(html, /<section data-section data-level="2" data-id="a-one--sub">/);
  assert.match(html, /<section data-section data-level="3" data-id="a-one--deep">/);
  const opens = (html.match(/<section/g) || []).length;
  const closes = (html.match(/<\/section>/g) || []).length;
  assert.strictEqual(opens, closes);
  assert.strictEqual(opens, 4);
});

test('level skips nest under the nearest lower level, tag kept', () => {
  const { html } = build({ 'x.md': '# H1\n### H3\n' });
  assert.match(html, /<section data-section data-level="1"/);
  assert.match(html, /<section data-section data-level="3"/);
  assert.match(html, /<h3 id="x--h3"/);
});

test('duplicate headings within a document get numeric suffixes', () => {
  const { html } = build({ 'x.md': '# Notes\n## Notes\n## Notes\n' });
  const ids = headingIds(html);
  assert.ok(ids.includes('x--notes'));
  assert.ok(ids.includes('x--notes-1'));
  assert.ok(ids.includes('x--notes-2'));
  assert.strictEqual(new Set(ids).size, ids.length);
});

test('empty document gets a file-name section and an empty note (I-04)', () => {
  const { html, site } = build({ '06-notes/empty.md': '' });
  assert.strictEqual(site.documents[0].isEmpty, true);
  assert.match(html, /<h1 id="06-notes-empty--empty">empty<\/h1>/);
  assert.match(html, /data-empty/);
});

test('heading-less document gets a synthetic title heading (I-05)', () => {
  const { html } = build({ 'guides/intro.md': 'Just a paragraph.\n' });
  assert.match(html, /<h1 id="guides-intro--intro">intro<\/h1>/);
  assert.match(html, /<section data-section data-level="1" data-id="guides-intro--intro">/);
  assert.match(html, /Just a paragraph\./);
});

test('front-matter title is used for the synthetic heading', () => {
  const { html } = build({ 'x.md': '---\ntitle: Custom Title\n---\n\nContent.\n' });
  assert.match(html, /<h1 id="x--custom-title">Custom Title<\/h1>/);
});

test('headings inside blockquote/list get scoped sections (I-06)', () => {
  const { html, site } = build({ 'x.md': '# Real\n\n> # quoted\n\n- item\n\n  # nested\n' });
  const sections = (html.match(/<section/g) || []).length;
  assert.strictEqual(sections, 3);
  assert.deepStrictEqual(site.documents[0].sections.map(s => s.depth), [1, 2, 2]);
  assert.match(html, /<\/section>\s*<\/blockquote>/);
  assert.match(html, /<\/section>\s*<\/li>/);
  assert.match(html, /<h1 id="x--quoted">quoted<\/h1>/); // nested heading got an id
});

test('unsafe html is escaped; javascript: links are inert (D-07)', () => {
  const { html } = build({
    'x.md': '# T\n\n<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[bad](javascript:alert(1))\n',
  });
  assert.ok(!/<script>alert/.test(html), 'raw script leaked');
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.ok(!/<a\b[^>]*href="javascript/i.test(html), 'javascript: became a clickable link');
  assert.ok(!/href="javascript:/.test(html), 'javascript: href survived');
});

test('external links get rel=noopener noreferrer', () => {
  const { html } = build({ 'x.md': '# T\n\n[site](https://example.org/a)\n' });
  assert.match(html, /<a href="https:\/\/example\.org\/a"[^>]*rel="noopener noreferrer"/);
});

test('internal .md link resolves to the target first section id', () => {
  const { site } = build({ 'a.md': '# A\n\nSee [b](b.md).\n', 'b.md': '# Bee\n' });
  const a = site.documents.find((d) => d.relPath === 'a.md').html;
  assert.match(a, /href="#b--bee"/);
});

test('internal .md#anchor resolves to the section id', () => {
  const { site } = build({ 'a.md': '# A\n\nSee [b note](b.md#note).\n', 'b.md': '# Bee\n## Note\n' });
  const a = site.documents.find((d) => d.relPath === 'a.md').html;
  assert.match(a, /href="#b--note"/);
});

test('same-document #anchor resolves', () => {
  const { site } = build({ 'a.md': '# A\n\n[go](#sub)\n## Sub\n' });
  assert.match(site.documents[0].html, /href="#a--sub"/);
});

test('known .md with unknown anchor falls back to first section, marked broken + warning', () => {
  const { site } = build({ 'a.md': '# A\n\n[go](b.md#nope)\n', 'b.md': '# Bee\n' });
  const a = site.documents.find((d) => d.relPath === 'a.md').html;
  assert.match(a, /href="#b--bee"[^>]*class="broken-link"|class="broken-link"[^>]*href="#b--bee"/);
  assert.ok(site.warnings.some((w) => /nope/.test(w.message)));
});

test('missing page link becomes an inert broken-link span', () => {
  const { site } = build({ 'a.md': '# A\n\n[missing](ghost.md)\n' });
  assert.match(site.documents[0].html, /<span class="broken-link">missing<\/span>/);
  assert.ok(!/href="ghost\.md"/.test(site.documents[0].html));
  assert.ok(site.warnings.some((w) => /ghost\.md/.test(w.message)));
});

test('missing image becomes missing-asset span with alt text', () => {
  const { site } = build({ 'a.md': '# A\n\n![No pic](ghost.png)\n' });
  assert.match(site.documents[0].html, /<span class="missing-asset" role="img" aria-label="No pic">No pic<\/span>/);
});

test('external image is rendered as alt-text link, not loaded (I-07)', () => {
  const { site } = build({ 'a.md': '# A\n\n![ext](https://example.org/p.png)\n' });
  assert.match(site.documents[0].html, /<a class="external-image" href="https:\/\/example\.org\/p\.png"/);
});

test('existing allowed asset is copied and linked under wiki/', () => {
  const dir = tmpWiki({ 'a.md': '# A\n\n![d](assets/d.svg)\n', 'assets/d.svg': '<svg xmlns="http://www.w3.org/2000/svg"></svg>' });
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.ok(site.assets.has('assets/d.svg'));
  assert.match(site.documents[0].html, /<img src="wiki\/assets\/d\.svg" alt="d"/);
});

test('asset in a private folder is never linked or copied (D-09)', () => {
  const dir = tmpWiki({ 'a.md': '# A\n\n![s](private/secret.png)\n', 'private/secret.png': 'x' });
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.ok(!site.assets.has('private/secret.png'));
  assert.match(site.documents[0].html, /missing-asset/);
});

test('asset symlink into the private folder is never copied (D-09)', () => {
  const dir = tmpWiki({ 'a.md': '# A\n\n![s](pub.png)\n', 'private/secret.png': 'PRIVATE-CANARY' });
  fs.symlinkSync(path.join(dir, 'private', 'secret.png'), path.join(dir, 'pub.png'));
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.ok(!site.assets.has('pub.png'), 'asset symlink leaked an excluded file');
  assert.match(site.documents[0].html, /missing-asset/);
});

test('asset symlink outside the wiki is never copied', () => {
  const dir = tmpWiki({ 'a.md': '# A\n\n![s](out.png)\n' });
  const outside = tmpWiki({ 'leak.png': 'OUTSIDE-CANARY' });
  fs.symlinkSync(path.join(outside, 'leak.png'), path.join(dir, 'out.png'));
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.ok(!site.assets.has('out.png'), 'asset symlink escaped the wiki');
});

test('svg with a script handler is rejected, not copied', () => {
  const dir = tmpWiki({ 'a.md': '# A\n\n![x](bad.svg)\n', 'bad.svg': '<svg><script>alert(1)</script></svg>' });
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.ok(!site.assets.has('bad.svg'));
});

test('disallowed asset extension is not copied even if it exists', () => {
  const dir = tmpWiki({ 'a.md': '# A\n\n[d](evil.html)\n', 'evil.html': '<script>1</script>' });
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.ok(!site.assets.has('evil.html'));
  assert.match(site.documents[0].html, /broken-link/);
});

test('link escaping the wiki is treated as broken', () => {
  const dir = tmpWiki({ 'sub/a.md': '# A\n\n[out](../../etc/passwd)\n' });
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.match(site.documents[0].html, /broken-link/);
});

test('table alignment is emitted as a class, not inline style', () => {
  const { html } = build({ 'x.md': '# T\n\n| a | b |\n|:--|--:|\n| 1 | 2 |\n' });
  assert.match(html, /class="align-left"/);
  assert.match(html, /class="align-right"/);
  assert.ok(!/style="text-align/.test(html), 'inline style leaked (CSP would block it)');
});

test('inline code and fenced code render literally', () => {
  const { html } = build({ 'x.md': '# T\n\nuse `a && b`\n\n```\n<b>x</b>\n```\n' });
  assert.match(html, /<code>a &amp;&amp; b<\/code>/);
  assert.match(html, /<pre><code>[\s\S]*&lt;b&gt;x&lt;\/b&gt;/);
});

test('leading slash targets resolve from the wiki root', () => {
  const dir = tmpWiki({ 'a.md': '# A\n\n[p](/docs/page.md)\n', 'docs/page.md': '# P\n' });
  const docs = discover.discover(dir, { include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true });
  const site = render.buildSite(docs, { absWiki: dir, excluded: (r) => discover.isDefaultExcluded(r) });
  assert.match(site.documents[0].html, /href="#docs-page--p"/);
});

test('fragment lookup handles prototype names and encoded path delimiters', () => {
  const { html, site } = build({
    'x.md': '# Top\n## Constructor\n[local](#constructor) [other](a%23b.md#constructor) ![pic](a%23b.png)',
    'a#b.md': '# Constructor',
    'a#b.png': 'image',
  });
  assert.match(html, /href="#x--constructor"/);
  assert.match(html, /href="#ab--constructor"/);
  assert.match(html, /src="wiki\/a%23b.png"/);
  assert.deepStrictEqual(site.warnings, []);
});
