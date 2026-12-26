'use strict';

// Search behaviour in a real browser over file:// (FR-03, AC-08, AC-09).

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('node:child_process');
const { launch, available } = require('./browser');
const { tmpWiki } = require('../unit/helpers');

const BUILD = path.resolve(__dirname, '..', '..', 'build.sh');
const filler = Array.from({ length: 30 }, (_, i) => `Filler line ${i}.`).join('\n\n');
const WIKI = {
  'index.md': `# Guide

Plain intro about a double-entry **ledger** and a sentence that wraps
over a source line.

${filler}

## Lists

- apple item
- outer
    - apple nested

### Deep

A pineapple deep inside.

## Data

| Fruit | Price |
|---|---|
| apple | 1 |

\`\`\`js
const apple  = "a+b (x) [y]";
\`\`\`

# Other

${filler}

naïve café, Σίσυφος, 搜索功能, and \`Apple\` inline.

## Child

Nothing to see.

split

paragraph
`,
};

let site;
function build(wiki) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-out-'));
  execFileSync(BUILD, ['--wiki', wiki, '--out', out], { stdio: 'pipe' });
  return pathToFileURL(path.join(out, 'index.html')).href;
}

const STATE = `(() => {
  const all = s => Array.from(document.querySelectorAll(s));
  const toc = s => all('[data-toc] a' + s).map(a => a.textContent);
  const mark = document.querySelector('mark[data-current]');
  const rect = mark?.getBoundingClientRect();
  const covered = Math.max(document.querySelector('header').getBoundingClientRect().bottom,
    document.querySelector('[data-search-panel]').getBoundingClientRect().bottom);
  return {
    open: !document.querySelector('[data-search-panel]').hidden,
    focus: document.activeElement.getAttribute('data-search-input') !== null ? 'input'
      : document.activeElement.hasAttribute('data-search-toggle') ? 'toggle' : 'other',
    count: document.querySelector('[data-search-count]').textContent,
    empty: !!document.querySelector('[data-search-empty]').getClientRects().length,
    marks: all('mark[data-match]').length,
    currents: all('mark[data-current="true"]').length,
    index: all('mark[data-match]').indexOf(mark),
    visible: !!rect && rect.top >= covered && rect.bottom <= innerHeight && rect.height > 0,
    has: toc('[data-has-match]'),
    parents: toc('[data-has-child-match]'),
    expanded: all('[data-toc] button[aria-expanded=true]').map(b => b.previousElementSibling.textContent),
    overflow: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

for (const [width, height] of [[1280, 800], [390, 844]]) {
  describe(`search at ${width}x${height}`, { skip: !available && 'no Chromium' }, () => {
    let browser;
    let original;
    const state = () => browser.evaluate(STATE);
    const content = () => browser.evaluate(`document.querySelector('main').innerHTML`);
    const query = async text => {
      await browser.evaluate(`document.querySelector('[data-search-input]').focus()`);
      await browser.type(text);
      return state();
    };

    before(async () => {
      site ||= build(tmpWiki(WIKI));
      browser = await launch({ width, height });
      await browser.goto(site);
      original = await content();
    });
    after(() => browser?.close());

    test('the icon is centred and expands the input', async () => {
      const box = await browser.evaluate(`(() => {
        const r = document.querySelector('button[data-search-toggle]').getBoundingClientRect();
        return { centre: r.x + r.width / 2, top: r.y, page: document.documentElement.clientWidth };
      })()`);
      assert.ok(Math.abs(box.centre - box.page / 2) <= 1, `centre ${box.centre}`);
      assert.ok(box.top < 40);
      await browser.click('button[data-search-toggle]');
      const s = await state();
      assert.deepEqual([s.open, s.focus, s.count, s.empty], [true, 'input', '', false]);
      assert.equal(s.overflow, false);
    });

    test('matches text, tables, lists and code, ignoring case', async () => {
      const s = await query('APPLE');
      assert.equal(s.count, '6 matches'); // two list items, deep, cell, code, inline
      assert.equal(s.marks, 6);
      assert.deepEqual([s.currents, s.index, s.visible], [1, 0, true]);
      assert.deepEqual(s.has, ['Lists', 'Deep', 'Data', 'Other']);
      assert.deepEqual(s.parents, ['Guide', 'Lists']);
      assert.deepEqual(s.expanded.filter(name => name !== 'Other'), ['Guide', 'Lists']);
      assert.equal(s.overflow, false);
    });

    test('next and previous move, scroll and wrap', async () => {
      await browser.press('Enter');
      assert.equal((await state()).index, 1);
      await browser.press('Enter', 'shift');
      await browser.press('Enter', 'shift');
      let s = await state();
      assert.deepEqual([s.index, s.currents, s.visible], [5, 1, true]);
      await browser.click('button[data-search-next]');
      s = await state();
      assert.deepEqual([s.index, s.visible], [0, true]);
      await browser.click('button[data-search-prev]');
      assert.equal((await state()).index, 5);
    });

    test('matches span formatting and source lines but not paragraphs', async () => {
      for (const [text, expected] of [
        ['double-entry ledger', '1 match'], ['wraps over a source', '1 match'],
        ['a+b (x) [y]', '1 match'], ['const apple  =', '1 match'], ['const apple =', '0 matches'],
        ['NAÏVE CAFÉ', '1 match'], ['σίσυφοσ', '1 match'], ['搜索', '1 match'],
        ['nai\u0308ve', '1 match'], ['split paragraph', '0 matches'], ['.*', '0 matches'],
      ]) assert.equal((await query(text)).count, expected, text);
      const s = await query('double-entry ledger');
      assert.deepEqual([s.marks, s.currents], [1, 1]);
      assert.equal(await browser.evaluate(
        `document.querySelectorAll('mark[data-match-part].current').length`), 1);
    });

    test('a match at the very top of the page is not covered by the controls', async () => {
      await browser.evaluate('scrollTo(0, 0)');
      const s = await query('guide');
      assert.deepEqual([s.index, s.visible], [0, true]);
    });

    test('no result gives feedback and disables navigation', async () => {
      const s = await query('zebra');
      assert.deepEqual([s.count, s.empty, s.marks, s.has, s.parents],
        ['0 matches', true, 0, [], []]);
      await browser.press('Enter');
      assert.equal(await browser.evaluate(`document.querySelector('[data-search-next]').disabled`), true);
    });

    test('clearing restores the content and contents state', async () => {
      await query('apple');
      const s = await query('');
      assert.deepEqual([s.open, s.count, s.empty, s.marks, s.has, s.parents],
        [true, '', false, 0, [], []]);
      assert.ok(!s.expanded.includes('Lists'), 'search expansion removed');
      assert.equal(await content(), original);
    });

    test('a branch the reader closes stays closed until the query changes', async () => {
      await query('pineapple');
      await browser.evaluate(`document.querySelector('[data-search-next]').click()`);
      // Look at the far end of the page, away from the matching branch.
      await browser.evaluate('scrollTo(0, document.body.scrollHeight)');
      await browser.settle();
      assert.ok((await state()).expanded.includes('Lists'));
      await browser.evaluate(`Array.from(document.querySelectorAll('[data-toc] button'))
        .find(b => b.previousElementSibling.textContent === 'Lists').click()`);
      await browser.evaluate('scrollBy(0, -4000)');
      await browser.settle();
      await browser.evaluate('scrollTo(0, document.body.scrollHeight)');
      await browser.settle();
      assert.ok(!(await state()).expanded.includes('Lists'));
      assert.ok((await query('pineappl')).expanded.includes('Lists'));
    });

    test('Escape closes and restores; Ctrl/Cmd+K reopens', async () => {
      await query('apple');
      await browser.press('Escape');
      let s = await state();
      assert.deepEqual([s.open, s.focus, s.count, s.marks, s.has], [false, 'toggle', '', 0, []]);
      assert.equal(await content(), original);
      for (const modifier of ['ctrl', 'meta']) {
        await browser.press('k', modifier);
        s = await state();
        assert.deepEqual([s.open, s.focus], [true, 'input'], modifier);
        await browser.press('Escape');
      }
    });

    test('Enter before the debounce fires does not skip or lose a step', async () => {
      await browser.press('k', 'ctrl');
      await browser.evaluate(`(() => {
        const input = document.querySelector('[data-search-input]');
        input.value = 'apple';
        input.dispatchEvent(new Event('input'));
      })()`);
      await browser.press('Enter');
      await browser.settle(150);
      assert.equal((await state()).index, 1);
      await browser.press('Escape');
    });

    test('no script errors and no network requests', () => {
      assert.deepEqual(browser.errors, []);
      assert.deepEqual(browser.requests.filter(url => !url.startsWith('file:')), []);
    });
  });
}
