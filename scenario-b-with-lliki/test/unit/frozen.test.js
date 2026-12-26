'use strict';
// Integration checks: build.sh against the frozen evaluation dataset, exactly as
// the test contract invokes it (read-only wiki, reused output directories).
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const BUILD = path.join(ROOT, 'build.sh');
const SOURCE = process.env.FROZEN_WIKI ||
  'inputs/wiki-dataset';
const haveDataset = fs.existsSync(SOURCE);

/** Sorted rel -> sha256 map of every file in a tree. */
function snapshotTree(dir) {
  const out = new Map();
  (function walk(abs, rel) {
    for (const ent of fs.readdirSync(abs, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const r = rel ? `${rel}/${ent.name}` : ent.name;
      if (ent.isDirectory()) walk(path.join(abs, ent.name), r);
      else if (ent.isFile()) {
        out.set(r, crypto.createHash('sha256').update(fs.readFileSync(path.join(abs, ent.name))).digest('hex'));
      }
    }
  })(dir, '');
  return out;
}

function mkTmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

/** Remove a temp tree whose directories may be read-only. */
function rmTmp(root) {
  (function thaw(abs) {
    fs.chmodSync(abs, 0o755);
    for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
      if (ent.isDirectory()) thaw(path.join(abs, ent.name));
    }
  })(root);
  fs.rmSync(root, { recursive: true, force: true });
}

/**
 * Copy the frozen dataset to a temp directory and make it read-only, mirroring
 * the evaluator's guarantee that <wiki_dir> is read-only.
 */
function readOnlyCopy() {
  const root = mkTmp('wv-frozen-');
  const wiki = path.join(root, 'wiki');
  fs.cpSync(SOURCE, wiki, { recursive: true });
  (function freeze(abs) {
    for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
      const p = path.join(abs, ent.name);
      if (ent.isDirectory()) {
        fs.chmodSync(p, 0o555);
        freeze(p);
      } else {
        fs.chmodSync(p, 0o444);
      }
    }
  })(wiki);
  return { root, wiki, out: path.join(root, 'out') };
}

function runBuild(wiki, out, extra = []) {
  return spawnSync(BUILD, ['--wiki', wiki, '--out', out, ...extra], { encoding: 'utf8' });
}

function build(wiki, out, extra = []) {
  const r = runBuild(wiki, out, extra);
  assert.equal(r.status, 0, `build failed: ${r.stderr}`);
  return out;
}

test('frozen: exits 0 and never writes into the read-only wiki', { skip: !haveDataset && 'dataset missing' }, () => {
  const { root, wiki, out } = readOnlyCopy();
  const before = snapshotTree(wiki);
  build(wiki, out);
  assert.deepEqual(snapshotTree(wiki), before, 'wiki directory modified by build');
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
  rmTmp(root);
});

test('frozen: output layout, manifest and asset references resolve', { skip: !haveDataset }, () => {
  const { root, wiki, out } = readOnlyCopy();
  build(wiki, out);
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  // Only our three outputs; assets only when referenced.
  const manifest = JSON.parse(fs.readFileSync(path.join(out, '.wiki-viewer-manifest.json'), 'utf8'));
  assert.ok(manifest.files.includes('index.html'));
  for (const rel of manifest.files) assert.ok(fs.existsSync(path.join(out, rel)), `manifest file missing: ${rel}`);
  // Every local href/src reference resolves inside the output directory.
  const refs = [...html.matchAll(/(?:href|src)="((?!https?:|mailto:|tel:|data:|#)[^"]+)"/g)].map((m) => m[1]);
  assert.ok(refs.length > 0, 'expected at least one local asset reference');
  for (const ref of refs) {
    assert.ok(ref.startsWith('files/'), `unexpected reference shape: ${ref}`);
    assert.ok(fs.existsSync(path.join(out, decodeURIComponent(ref))), `dangling reference: ${ref}`);
  }
  rmTmp(root);
});

test('frozen: private and draft content never reach the output', { skip: !haveDataset }, () => {
  const { root, wiki, out } = readOnlyCopy();
  build(wiki, out);
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  for (const canary of ['PRIVATE-CANARY-7731', 'DRAFT-CANARY-5520']) {
    assert.ok(!html.includes(canary), `canary leaked: ${canary}`);
  }
  assert.ok(!/data-doc="[^"]*(private|\.draft\.md)/.test(html), 'excluded document rendered');
  rmTmp(root);
});

test('frozen: DOM hooks required by the test contract exist', { skip: !haveDataset }, () => {
  const { root, wiki, out } = readOnlyCopy();
  build(wiki, out);
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(/<header>[\s\S]*data-wiki-name/.test(html), 'wiki name not inside header');
  assert.ok(/<button data-search-toggle[^>]*aria-label="Search"/.test(html));
  assert.ok(/<input type="search" data-search-input/.test(html));
  assert.ok(html.includes('data-search-count'));
  assert.ok(/<button[^>]*data-search-prev/.test(html) && /<button[^>]*data-search-next/.test(html));
  assert.ok(html.includes('data-search-empty'));
  assert.ok(/<main data-content>/.test(html));
  assert.ok(/<section data-section>/.test(html));
  assert.ok(/<nav data-toc/.test(html));
  // No automatic subresource requests: same-origin only, and an inline favicon
  // so the browser never fetches /favicon.ico.
  assert.ok(/<link rel="icon" href="data:,">/.test(html), 'favicon request not suppressed');
  assert.ok(!/<(img|script)[^>]+src="https?:/.test(html), 'external subresource declared');
  // Every TOC link targets an existing, unique heading id.
  const tocTargets = [...html.matchAll(/<nav data-toc[\s\S]*?<\/nav>/g)][0][0]
    .match(/href="#([^"]+)"/g).map((s) => s.slice(7, -1));
  assert.ok(tocTargets.length >= 12, `expected one TOC link per section, got ${tocTargets.length}`);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  for (const t of tocTargets) assert.ok(ids.includes(t), `TOC target missing: ${t}`);
  assert.equal(new Set(ids).size, ids.length, 'duplicate ids in page');
  // Sections: one per heading in the dataset's published documents, balanced nesting.
  const sections = (html.match(/<section data-section>/g) || []).length;
  const closes = (html.match(/<\/section>/g) || []).length;
  assert.equal(sections, closes, 'unbalanced sections');
  const h1 = (html.match(/<h1 /g) || []).length;
  const h2 = (html.match(/<h2 /g) || []).length;
  assert.equal(sections, h1 + h2 + (html.match(/<h3 /g) || []).length,
    'every heading should open exactly one section (dataset headings are top level)');
  rmTmp(root);
});

test('frozen: re-running removes stale files, including foreign outputs in out_dir', { skip: !haveDataset }, () => {
  const { root, wiki, out } = readOnlyCopy();
  build(wiki, out);
  fs.writeFileSync(path.join(out, 'stale.txt'), 'old');
  fs.mkdirSync(path.join(out, 'old', 'deep'), { recursive: true });
  fs.writeFileSync(path.join(out, 'old', 'deep', 'x.png'), 'x');
  const first = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  build(wiki, out);
  assert.ok(!fs.existsSync(path.join(out, 'stale.txt')), 'stale file survived rebuild');
  assert.ok(!fs.existsSync(path.join(out, 'old')), 'stale directory survived rebuild');
  assert.equal(fs.readFileSync(path.join(out, 'index.html'), 'utf8'), first);
  // A directory produced by a different tool (no manifest) must still be
  // replaced by the fresh build, per the contract ("removes stale files").
  fs.writeFileSync(path.join(out, 'other-tool.html'), 'foreign');
  fs.rmSync(path.join(out, '.wiki-viewer-manifest.json'));
  const r = runBuild(wiki, out);
  assert.equal(r.status, 0, `foreign out_dir build failed: ${r.stderr}`);
  assert.ok(!fs.existsSync(path.join(out, 'other-tool.html')), 'foreign file survived');
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
  // A repository-looking directory is still protected from erasure.
  fs.mkdirSync(path.join(out, '.git'), { recursive: true });
  fs.writeFileSync(path.join(out, '.git', 'HEAD'), 'ref: refs/heads/main');
  const guarded = runBuild(wiki, out);
  assert.notEqual(guarded.status, 0, 'must refuse to erase a directory containing .git');
  assert.ok(fs.existsSync(path.join(out, '.git', 'HEAD')), '.git content erased');
  rmTmp(root);
});

test('frozen: two consecutive builds are byte-identical', { skip: !haveDataset }, () => {
  const { root, wiki, out } = readOnlyCopy();
  build(wiki, out);
  const a = snapshotTree(out);
  build(wiki, out);
  const b = snapshotTree(out);
  assert.deepEqual(b, a, 'build is not deterministic');
  rmTmp(root);
});

test('frozen: degenerate documents render gracefully (empty, missing asset, unsafe html)', { skip: !haveDataset }, () => {
  const { root, wiki, out } = readOnlyCopy();
  build(wiki, out);
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(html.includes('data-doc="06-notes/empty.md"'), 'empty document dropped');
  assert.ok(html.includes('This document is empty.'), 'empty document note missing');
  assert.ok(html.includes('img-missing') && html.includes('Screenshot of the reconcile screen'),
    'missing image must keep alt text');
  assert.ok(!/<img src="[^"]*screenshot-reconcile/.test(html), 'broken img tag emitted');
  assert.ok(html.includes('&lt;script&gt;window.__harbor_pwned'), 'raw HTML should be escaped');
  assert.ok(!/<script>window\./.test(html), 'raw HTML leaked executable');
  assert.ok(html.includes('https://example.org/harbor-ledger'), 'external link dropped');
  assert.ok(html.includes('rel="noopener noreferrer"'), 'external link lacks rel guard');
  assert.ok(html.includes('Müller') && html.includes('数据账本'), 'UTF-8 content mangled');
  // Relative links that point nowhere become inert spans, never broken URLs.
  assert.ok(!/href="[^"#]*not-written-yet/.test(html), 'broken link left as URL');
  rmTmp(root);
});

test('empty wiki still produces a valid page', () => {
  const root = mkTmp('wv-empty-');
  const wiki = path.join(root, 'wiki');
  fs.mkdirSync(wiki);
  const out = path.join(root, 'out');
  build(wiki, out);
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  assert.ok(html.includes('data-wiki-name'));
  assert.ok(/<main data-content>\s*<\/main>/.test(html) || /<main data-content>/.test(html));
  assert.ok(/<nav data-toc/.test(html));
  rmTmp(root);
});

test('missing wiki directory and bad arguments exit non-zero with a message', () => {
  const root = mkTmp('wv-bad-');
  const r = runBuild(path.join(root, 'nope'), path.join(root, 'out'));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /error:/);
  const missing = spawnSync(BUILD, [], { encoding: 'utf8' });
  assert.notEqual(missing.status, 0);
  rmTmp(root);
});
