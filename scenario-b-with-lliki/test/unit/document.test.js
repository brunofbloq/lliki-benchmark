'use strict';
const test = require('node:test');
const assert = require('node:assert');

const {
  createParser, parseDocument, stripFrontMatter, slugify, documentId, reserveId,
} = require('../../src/document');

test('slugify: lowercase, keeps unicode letters/numbers, spaces to dash', () => {
  assert.strictEqual(slugify('Hello, World!'), 'hello-world');
  assert.strictEqual(slugify('Café and naïve matching'), 'café-and-naïve-matching');
  assert.strictEqual(slugify('数据账本 ✅'), '数据账本');
  assert.strictEqual(slugify('a — b'), 'a-b');
  assert.strictEqual(slugify('  0001  Keep  '), '0001-keep');
});

test('documentId: path segments joined with a dash', () => {
  assert.strictEqual(documentId('02-architecture/overview.md'), '02-architecture-overview');
  assert.strictEqual(documentId('a.markdown'), 'a');
});

test('stripFrontMatter: removes block, reads title only', () => {
  const r = stripFrontMatter('---\ntitle: "My Doc"\ntags: [a]\n---\n\n# H\n');
  assert.strictEqual(r.title, 'My Doc');
  assert.strictEqual(r.body, '\n# H\n');
  const n = stripFrontMatter('# H\n');
  assert.strictEqual(n.title, undefined);
  assert.strictEqual(n.body, '# H\n');
});

test('reserveId: repeats get -1, -2', () => {
  const used = new Set();
  assert.strictEqual(reserveId(used, 'x'), 'x');
  assert.strictEqual(reserveId(used, 'x'), 'x-1');
  assert.strictEqual(reserveId(used, 'x'), 'x-2');
});

const fs = require('fs');
const os = require('os');
const path = require('path');

function parseDoc(rel, source, used) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wvdoc-'));
  const abs = path.join(dir, 'doc.md');
  fs.writeFileSync(abs, source);
  return parseDocument({ rel, abs }, createParser(), used || new Set());
}

test('parseDocument: duplicate headings get suffixed ids, unique page-wide', () => {
  const used = new Set();
  const doc = parseDoc('a.md', '# T\n\n## Goals\n\nx\n\n## Goals\n\ny\n', used);
  const ids = doc.headings.map((h) => h.id);
  assert.strictEqual(ids[1], 'a--goals');
  assert.strictEqual(ids[2], 'a--goals-1');
});

test('parseDocument: ids are unique across documents with same heading text', () => {
  const used = new Set();
  const d1 = parseDoc('x/a.md', '# Same\n## Notes\n', used);
  const d2 = parseDoc('y/a.md', '# Same\n## Notes\n', used);
  assert.notStrictEqual(d1.headings[1].id, d2.headings[1].id);
  assert.strictEqual(d1.headings[1].id, 'x-a--notes');
  assert.strictEqual(d2.headings[1].id, 'y-a--notes');
});

test('parseDocument: non-H1 start synthesizes an H1', () => {
  const doc = parseDoc('guides/setup-tips.md', '## Only sub\n\nbody\n');
  assert.strictEqual(doc.synthesized, true);
  assert.strictEqual(doc.synthHeading.text, 'setup-tips');
  assert.match(doc.synthHeading.id, /^guides-setup-tips--setup-tips$/);
});

test('parseDocument: front matter title feeds the synthesized heading', () => {
  const doc = parseDoc('n.md', '---\ntitle: Friendly Name\n---\n\nbody only\n');
  assert.strictEqual(doc.synthHeading.text, 'Friendly Name');
  assert.strictEqual(doc.synthHeading.id, 'n--friendly-name');
});

test('parseDocument: empty document still gets a heading record', () => {
  const doc = parseDoc('e.md', '');
  assert.strictEqual(doc.isEmpty, true);
  assert.strictEqual(doc.synthHeading.id, 'e--e');
});

test('parseDocument: headings in quotes and lists are not top-level titles', () => {
  const doc = parseDoc('q.md', '# Top\n\n> ## Quoted\n\n- ### List heading\n');
  assert.strictEqual(doc.headings.length, 1); // only "Top" is top-level
  const quoted = doc.allHeadings.find((h) => h.text === 'Quoted');
  assert.ok(quoted && !quoted.isTop && quoted.id);
});

test('parseDocument: code fence hash lines are not headings', () => {
  const doc = parseDoc('f.md', '# T\n\n```sh\n# not a heading\n```\n');
  assert.strictEqual(doc.allHeadings.length, 1);
});

test('parseDocument: fragment slug map handles repeated headings GitHub-style', () => {
  const doc = parseDoc('r.md', '# T\n\n## Notes\n\n## Notes\n');
  assert.strictEqual(doc.slugMap.get('notes'), 'r--notes');
  assert.strictEqual(doc.slugMap.get('notes-1'), 'r--notes-1');
});

test('parseDocument: NFC normalization of source text', () => {
  // "café" written as e + combining acute must normalize to precomposed é.
  const doc = parseDoc('u.md', '# cafe\u0301\n');
  assert.strictEqual(doc.headings[0].text, 'café');
});
