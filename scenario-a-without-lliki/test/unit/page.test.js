'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildPage } = require('../../src/page');

test('TOC nests skipped levels, escapes labels and resets between documents', () => {
  const doc = sections => ({ relPath: 'test.md', html: '', sections });
  const html = buildPage({ title: 'Test', documents: [
    doc([{ level: 1, title: '<a>"', id: 'one' }, { level: 4, title: '', id: 'four' }]),
    doc([{ level: 2, title: 'Next', id: 'two' }]),
  ] });
  assert.match(html, /href="#one">&lt;a&gt;&quot;<\/a>/);
  assert.match(html, /aria-label="Subsections of &lt;a&gt;&quot;" aria-expanded="false"/);
  assert.match(html, /<ul id="app:one" hidden><li>.*href="#four">Untitled<\/a><\/div><\/li>\s*<\/ul><\/li>\s*<li>.*href="#two"/);
});
