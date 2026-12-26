'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { discover, naturalCompare } = require('../../src/discover');
const { defaultConfig } = require('../../src/config');

const FIXTURE = path.join(__dirname, '..', 'fixtures', 'mini-wiki');

function freshWiki() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wvwiki-'));
  const wiki = path.join(dir, 'wiki');
  fs.cpSync(FIXTURE, wiki, { recursive: true });
  return { dir, wiki };
}

test('discover: default exclusions remove private, draft, dot files, node_modules', () => {
  const { wiki } = freshWiki();
  const { docs } = discover(wiki, defaultConfig());
  const rels = docs.map((d) => d.rel);
  for (const banned of [
    'private/secret.md', 'drafts/x.draft.md', '.hidden.md',
    'node_modules/nm.md', '.dotdir/inside.md',
  ]) {
    assert.ok(!rels.includes(banned), `${banned} must be excluded`);
  }
  assert.ok(rels.includes('a-first.md'));
});

test('discover: index.md first, then natural order; Z before a (code point)', () => {
  const { wiki } = freshWiki();
  const { docs } = discover(wiki, defaultConfig());
  const rels = docs.map((d) => d.rel);
  // Code point order: digits before uppercase before lowercase; digit runs
  // compare numerically, so 01-dir < 2-two < 10-ten < Zed < a-first.
  assert.deepStrictEqual(rels, [
    '01-dir/index.md', '01-dir/b.md', '01-dir/other.md',
    '2-two.md', '10-ten.md', 'Zed.md',
    'a-first.md', 'empty.md', 'fence-hash.md', 'links.md',
    'noheadings.md', 'nosyn.md', 'quote-heading.md', 'space name.md', 'unsafe.md',
  ]);
});

test('discover: symlinks are skipped with a warning', () => {
  const { wiki } = freshWiki();
  fs.writeFileSync(path.join(os.tmpdir(), 'outside-target.md'), '# Outside\n');
  fs.symlinkSync(path.join(os.tmpdir(), 'outside-target.md'), path.join(wiki, 'link.md'));
  fs.symlinkSync('/etc', path.join(wiki, 'etcdir'));
  const { docs, warnings } = discover(wiki, defaultConfig());
  const rels = docs.map((d) => d.rel);
  assert.ok(!rels.includes('link.md'));
  assert.ok(!rels.includes('etcdir/passwd'));
  assert.ok(warnings.some((w) => w.includes('symlink') && w.includes('link.md')));
});

test('discover: order config places matching globs first', () => {
  const { wiki } = freshWiki();
  const config = defaultConfig();
  config.order = ['unsafe.md', '2-*.md'];
  const { docs } = discover(wiki, config);
  const rels = docs.map((d) => d.rel);
  assert.strictEqual(rels[0], 'unsafe.md');
  assert.strictEqual(rels[1], '2-two.md');
});

test('discover: include globs select documents', () => {
  const { wiki } = freshWiki();
  const config = defaultConfig();
  config.include = ['*.markdown', '01-dir/**'];
  const { docs } = discover(wiki, config);
  const rels = docs.map((d) => d.rel);
  assert.deepStrictEqual(rels.sort(), ['01-dir/b.md', '01-dir/index.md', '01-dir/other.md'].sort());
});

test('naturalCompare: digits compare numerically, text by code point', () => {
  assert.ok(naturalCompare('2-a', '10-a') < 0);
  assert.ok(naturalCompare('Z', 'a') < 0);
  assert.ok(naturalCompare('a', 'ab') < 0);
});
