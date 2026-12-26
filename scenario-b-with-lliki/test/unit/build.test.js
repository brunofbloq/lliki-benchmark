'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { build } = require('../../src/cli');

const FIXTURE = path.join(__dirname, '..', 'fixtures', 'mini-wiki');

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function miniBuild(extraConfig) {
  const base = tempDir('wv-');
  const wiki = path.join(base, 'wiki');
  fs.cpSync(FIXTURE, wiki, { recursive: true });
  const out = path.join(base, 'out');
  let configFile;
  if (extraConfig) {
    configFile = path.join(base, 'config.json');
    fs.writeFileSync(configFile, JSON.stringify(extraConfig));
  }
  const result = build({ wiki, out, config: configFile });
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  return { base, wiki, out, html, result };
}

test('build: output layout and manifest', () => {
  const { out, html } = miniBuild();
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
  const manifest = JSON.parse(fs.readFileSync(path.join(out, '.wiki-viewer-manifest.json'), 'utf8'));
  assert.strictEqual(manifest.generator, 'wiki-viewer');
  assert.ok(manifest.files.includes('index.html'));
  assert.ok(manifest.files.includes('files/assets/diagram.svg'));
  assert.ok(html.includes('<main data-content>'));
  assert.ok(html.includes('<span data-wiki-name>'));
});

test('build: canaries from excluded files never appear in output', () => {
  const { out } = miniBuild();
  for (const f of ['index.html', '.wiki-viewer-manifest.json']) {
    const data = fs.readFileSync(path.join(out, f), 'utf8');
    assert.ok(!data.includes('CANARY'), `${f} contains canary`);
  }
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const file of walk(out)) {
    if (fs.statSync(file).size > 1_000_000) continue;
    assert.ok(!fs.readFileSync(file, 'utf8').includes('CANARY'), file);
  }
});

test('build: ids are unique and every in-page anchor resolves', () => {
  const { html } = miniBuild();
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  assert.strictEqual(ids.length, new Set(ids).size, 'duplicate ids');
  const idSet = new Set(ids);
  const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(anchors.length > 0);
  for (const a of anchors) assert.ok(idSet.has(a), `unresolved anchor #${a}`);
});

test('build: sections nest and are balanced', () => {
  const { html } = miniBuild();
  const opens = (html.match(/<section data-section>/g) || []).length;
  const closes = (html.match(/<\/section>/g) || []).length;
  assert.strictEqual(opens, closes);
  // a-fold: h2 section nested inside h1 section
  assert.match(html, /<section data-section><h1[^>]*>[\s\S]*?<section data-section><h2/);
});

test('build: raw HTML is escaped and comments dropped', () => {
  const { html } = miniBuild();
  const reader = ['toc.js', 'search.js']
    .map(name => fs.readFileSync(path.join(__dirname, '../../src/client', name), 'utf8')).join('');
  assert.deepStrictEqual(html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi), [`<script>${reader}</script>`]);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&lt;img src=x onerror='));
  assert.ok(!html.includes('a comment'));
  assert.ok(html.includes('Inline &lt;b&gt;bold tag&lt;/b&gt;'));
});

test('build: unsafe schemes never become links', () => {
  const { html } = miniBuild();
  assert.ok(!/href="javascript:/i.test(html));
  assert.ok(!/href="vbscript:/i.test(html));
  assert.ok(!/<a[^>]+href="data:/i.test(html), 'data: link emitted (favicon data:, is allowed outside anchors)');
  assert.ok(!/href="file:/i.test(html));
  // markdown-it leaves javascript: as literal text; custom schemes get inert spans
  assert.ok(html.includes('[js](javascript:alert(1))'));
  assert.ok(html.includes('class="link-inert"'));
  assert.ok(html.includes('<a href="https://example.com"'));
  assert.ok(html.includes('<a href="mailto:a@b.c"'));
});

test('build: broken and excluded link targets become spans, no path leaks', () => {
  const { html } = miniBuild();
  assert.ok(html.includes('<span class="link-broken">missing</span>'));
  assert.ok(html.includes('<span class="link-broken">private</span>'));
  assert.ok(!html.includes('private/secret'));
  assert.ok(!html.includes('SECRET-CANARY'));
});

test('build: folder link resolves to its index document', () => {
  const { html } = miniBuild();
  assert.ok(/<a href="#01-dir-index">folder<\/a>/.test(html));
});

test('build: cross-doc fragments, missing anchors, percent-encoded paths', () => {
  const { html } = miniBuild();
  assert.ok(/<a href="#a-first--goals">frag<\/a>/.test(html));
  assert.ok(/<a href="#a-first" class="link-missing-anchor">badfrag<\/a>/.test(html));
  assert.ok(/<a href="#space-name--space-doc">encoded<\/a>/.test(html));
});

test('build: path-escaping references are broken, nothing outside is copied', () => {
  const { out, html } = miniBuild();
  assert.ok(html.includes('<span class="link-broken">escape</span>'));
  assert.ok(!fs.existsSync(path.join(out, 'files', 'etc')));
});

test('build: assets copied for referenced files only, url-encoded paths', () => {
  const { out, html } = miniBuild();
  assert.ok(fs.existsSync(path.join(out, 'files', 'assets', 'diagram.svg')));
  assert.ok(html.includes('<img src="files/assets/diagram.svg" alt="safe">'));
  // evil SVG: treated as missing, never copied
  assert.ok(!fs.existsSync(path.join(out, 'files', 'assets', 'evil.svg')));
  assert.ok(html.includes('class="img-missing"'));
  assert.ok(!/alt="evil"/.test(html) || html.includes('img-missing'));
});

test('build: remote image becomes a link, not an img', () => {
  const { html } = miniBuild();
  assert.ok(!html.includes('<img src="https://example.com/x.png"'));
  assert.ok(/<a class="img-remote" href="https:\/\/example.com\/x.png" rel="noopener noreferrer">remote<\/a>/.test(html));
});

test('build: table alignment uses classes, no inline style attributes', () => {
  const { html } = miniBuild();
  assert.ok(!/ style="/.test(html));
  assert.ok(html.includes('<th class="align-left" scope="col">Left</th>'));
  assert.ok(html.includes('<th class="align-right" scope="col">Right</th>'));
});

test('build: synthesized heading and empty note for degenerate documents', () => {
  const { html } = miniBuild();
  assert.ok(html.includes('<h1 id="nosyn--nosyn">nosyn</h1>'));
  assert.ok(html.includes('id="empty--empty"'));
  assert.ok(html.includes('This document is empty.'));
  // document without headings but with text: content lands under the H1 section
  assert.match(html, /<h1 id="noheadings--noheadings">noheadings<\/h1>[\s\S]*?<p>Just text/);
});

test('build: code fence hash lines stay in <pre>', () => {
  const { html } = miniBuild();
  assert.match(html, /<pre><code[^>]*># comment line/);
});

test('build: config title overrides wiki name', () => {
  const { html } = miniBuild({ title: 'Custom Wiki' });
  assert.ok(html.includes('<span data-wiki-name>Custom Wiki</span>'));
});

test('build: useDefaultExcludes false publishes private files', () => {
  const { html } = miniBuild({ useDefaultExcludes: false });
  assert.ok(html.includes('SECRET-CANARY-42'));
});

test('build: extra exclude glob drops a document', () => {
  const { html } = miniBuild({ exclude: ['unsafe.md'] });
  assert.ok(!html.includes('id="unsafe"'));
});

test('build: deterministic across two runs (byte-identical)', () => {
  const { out, wiki, base } = miniBuild();
  const out2 = path.join(base, 'out2');
  build({ wiki, out: out2 });
  const a = fs.readFileSync(path.join(out, 'index.html'));
  const b = fs.readFileSync(path.join(out2, 'index.html'));
  assert.deepStrictEqual(a, b);
});

test('build: stale output files are removed; foreign dirs cleared, repos refused', () => {
  const { out, wiki, base } = miniBuild();
  fs.writeFileSync(path.join(out, 'stale.css'), 'old');
  build({ wiki, out }); // manifest present -> wipe and rewrite
  assert.ok(!fs.existsSync(path.join(out, 'stale.css')));
  // Output of another tool (no manifest): regenerated in place, per the contract.
  const foreign = tempDir('wv-foreign-');
  fs.writeFileSync(path.join(foreign, 'index.html'), 'other tool');
  const r = build({ wiki, out: foreign });
  assert.ok(r.warnings.some((w) => /cleared unrelated files/.test(w)), 'no clearing warning');
  assert.match(fs.readFileSync(path.join(foreign, 'index.html'), 'utf8'), /data-content/);
  // A git repository is never erased.
  const repo = tempDir('wv-repo-');
  fs.mkdirSync(path.join(repo, '.git'));
  fs.writeFileSync(path.join(repo, '.git', 'HEAD'), 'ref: refs/heads/main');
  assert.throws(() => build({ wiki, out: repo }), /git repository/);
  assert.ok(fs.existsSync(path.join(repo, '.git', 'HEAD')));
});

test('build: refuses output overlapping the wiki', () => {
  const { wiki } = miniBuild();
  assert.throws(() => build({ wiki, out: wiki }), /is the wiki directory/);
  assert.throws(() => build({ wiki, out: path.join(wiki, 'sub') }), /inside the wiki/);
  assert.throws(() => build({ wiki: path.join(wiki, '01-dir'), out: wiki }), /contains the wiki/);
});

test('build: wiki tree is never modified', () => {
  const base = tempDir('wv-ro-');
  const wiki = path.join(base, 'wiki');
  fs.cpSync(FIXTURE, wiki, { recursive: true });
  const before = snapshot(wiki);
  build({ wiki, out: path.join(base, 'out') });
  assert.deepStrictEqual(snapshot(wiki), before);
});

function snapshot(dir) {
  const out = {};
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(path.join(d, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(d, r);
      else out[r] = fs.readFileSync(path.join(d, r)).toString('hex');
    }
  };
  walk(dir, '');
  return out;
}

test('TOC mirrors section order and groups repeated subsection titles', () => {
  const { html } = miniBuild();
  const toc = html.match(/<nav data-toc[^>]*>([\s\S]*?)<\/nav>/)[1];
  const headings = [...html.matchAll(/<section data-section><h\d id="([^"]+)"/g)];
  const links = [...toc.matchAll(/<a href="#([^"]+)"/g)];
  assert.deepStrictEqual(links.map(m => m[1]), headings.map(m => m[1]));
  assert.match(toc, /Alpha Doc<\/a><ul><li><a href="#a-first--goals">Goals<\/a><\/li>\s*<li><a href="#a-first--goals-1">Goals<\/a><\/li><\/ul>/);
});

test('inline reader resources are authorized by exact CSP hashes', () => {
  const { html } = miniBuild();
  const policy = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  for (const [, tag, body] of html.matchAll(/<(style|script)[^>]*>([\s\S]*?)<\/\1>/g)) {
    const digest = require('node:crypto').createHash('sha256').update(body).digest('base64');
    assert.ok(policy.includes(`${tag}-src 'sha256-${digest}'`));
  }
});

test('build: quoted and list headings have scoped sections and TOC links', () => {
  const { html } = miniBuild();
  assert.match(html, /<blockquote>\s*<section data-section><h2[^>]+>Quoted heading[\s\S]*?<\/section><\/blockquote>/);
  assert.match(html, /<li>\s*<section data-section><h3[^>]+>List heading<\/h3>\s*<\/section><\/li>/);
  for (const slug of ['quoted-heading', 'list-heading']) {
    assert.ok(html.includes('href="#quote-heading--' + slug + '"'));
  }
});

test('build: attachment links and encoded delimiters survive resolution', () => {
  const { wiki, out } = miniBuild();
  fs.writeFileSync(path.join(wiki, 'a#b.txt'), 'notes');
  fs.writeFileSync(path.join(wiki, 'more.md'),
    '# More\n\n[notes](a%23b.txt) [external](https://example.com/?q=a%26b)');
  build({ wiki, out });
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(html.includes('<a href="files/a%23b.txt">notes</a>'));
  assert.ok(html.includes('href="https://example.com/?q=a%26b"'));
});

test('build: explicit empty include publishes nothing', () => {
  assert.strictEqual(miniBuild({ include: [] }).result.docs.length, 0);
});

test('output: filesystem root contains every path on that volume', () => {
  const { isWithin } = require('../../src/output');
  assert.ok(isWithin(FIXTURE, path.parse(FIXTURE).root));
});

test('build: recheck SVG content after changes in the same process', () => {
  const { wiki, out } = miniBuild();
  const rel = 'assets/diagram.svg';
  fs.copyFileSync(path.join(wiki, 'assets/evil.svg'), path.join(wiki, rel));
  build({ wiki, out });
  assert.ok(!fs.existsSync(path.join(out, 'files', rel)));
});
