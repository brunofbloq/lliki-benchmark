'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const slug = require('../../src/slug');

test('anchor: lower-case, strips punctuation, spaces to dash', () => {
  assert.strictEqual(slug.anchorFromText('Hello, World!'), 'hello-world');
  assert.strictEqual(slug.anchorFromText('Under_scores and-dashes'), 'under_scores-and-dashes');
  assert.strictEqual(slug.anchorFromText('   '), 'section');
  assert.strictEqual(slug.anchorFromText('## Multiple   Spaces ##'), 'multiple-spaces');
});

test('anchor keeps unicode letters and marks', () => {
  assert.strictEqual(slug.anchorFromText('Café naïve'), 'café-naïve');
  assert.strictEqual(slug.anchorFromText('数据账本'), '数据账本');
  assert.strictEqual(slug.anchorFromText('Greek Αλφα'), 'greek-αλφα');
});

test('docSlug from relative path', () => {
  assert.strictEqual(slug.docSlugFromPath('02-architecture/overview.md'), '02-architecture-overview');
  assert.strictEqual(slug.docSlugFromPath('index.md'), 'index');
});

test('id factory: per-document then page-wide uniqueness', () => {
  const make = slug.makeIdFactory();
  const a = make('doc', 'notes');
  const b = make('doc', 'notes');
  const c = make('other', 'notes');
  assert.strictEqual(a, 'doc--notes');
  assert.strictEqual(b, 'doc--notes-1');
  assert.strictEqual(c, 'other--notes');
});
