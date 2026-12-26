'use strict';
// Search behaviour in a real browser, on a generated site opened over file://.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { launch, available } = require('./browser');

const filler = Array.from({ length: 60 }, (_, i) => `Filler paragraph ${i}.`).join('\n\n');
const WIKI = {
  'a.md': `# Alpha\n\n${filler}\n\n## Beta\n\nIntro.\n\n### Gamma\n\nNeedle in a paragraph. A nee**dl**e across markup, and needle\nwith a soft break: two\nwords. Hard  \nbreak. Literal a+b (c) [d].\n\n- list NEEDLE\n- other\n\n| Head | Needle head |\n|---|---|\n| cell | needle cell |\n\n\`\`\`\ncode Needle\n\`\`\`\n\nendof\n\nblockstart Ünïcode 日本語\n`,
  'b.md': `# Delta\n\n${filler}\n\n## Epsilon\n\nNothing here.\n\n## Needle heading\n\nText.\n`,
  'empty.md': '',
};

const TOTAL = 8; // paragraph x3, list, table head, table cell, code, heading

function build() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wv-search-'));
  fs.mkdirSync(path.join(root, 'wiki'));
  for (const [name, text] of Object.entries(WIKI)) fs.writeFileSync(path.join(root, 'wiki', name), text);
  execFileSync(path.join(__dirname, '../../build.sh'), ['--wiki', path.join(root, 'wiki'), '--out', path.join(root, 'out')], { stdio: 'pipe' });
  return { root, url: pathToFileURL(path.join(root, 'out', 'index.html')).href };
}

const STATE = `({
  count: document.querySelector('[data-search-count]').textContent,
  empty: document.querySelector('[data-search-empty]').checkVisibility(),
  input: document.querySelector('[data-search-input]').checkVisibility(),
  marks: [...document.querySelectorAll('mark[data-match]')].map(m => m.textContent),
  matches: new Set([...document.querySelectorAll('mark[data-match]')].map(m => m.dataset.match)).size,
  current: [...document.querySelectorAll('mark[data-current=true]')].map(m => m.dataset.match),
  currentText: [...document.querySelectorAll('mark[data-current=true]')].map(m => m.textContent).join(''),
  flagged: [...document.querySelectorAll('nav a[data-has-match]')].map(a => a.textContent + ':' + a.dataset.hasMatch),
  expanded: [...document.querySelectorAll('nav button[aria-expanded=true]')].map(b => b.nextElementSibling.textContent),
  inView: [...document.querySelectorAll('mark[data-current=true]')].every(m => {
    const box = m.getBoundingClientRect();
    return box.top >= document.querySelector('header').getBoundingClientRect().bottom && box.bottom <= innerHeight;
  }),
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
})`;

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`search at ${viewport.width}x${viewport.height}`, { skip: !available && 'Chromium not found', timeout: 60000 }, async t => {
    const { root, url } = build();
    const page = await launch(viewport, url);
    t.after(async () => {
      await page.close();
      fs.rmSync(root, { recursive: true, force: true });
    });
    const state = () => page.evaluate(STATE);
    const query = async text => {
      await page.evaluate(`document.querySelector('[data-search-input]').select()`);
      await page.type(text);
      return state();
    };
    const shots = process.env.SCREENSHOTS;
    const shot = name => shots && page.screenshot(path.join(shots, `${name}-${viewport.width}.png`));

    const content = await page.evaluate(`document.querySelector('main').innerHTML`);
    // An emptied class attribute is left behind by scroll spy; it carries no state.
    const contents = () => page.evaluate(`document.querySelector('nav').innerHTML.replaceAll(' class=""', '')`);
    const before = await contents();
    assert.equal((await state()).input, false);
    assert.equal(await page.evaluate(`(() => {
      const box = document.querySelector('[data-search-toggle]').getBoundingClientRect();
      return Math.round(box.x + box.width / 2 - document.documentElement.clientWidth / 2);
    })()`), 0, 'toggle is centred');
    await shot('closed');

    await page.click('[data-search-toggle]');
    assert.equal((await state()).input, true);
    assert.equal(await page.evaluate(`document.activeElement.matches('[data-search-input]')`), true);

    let s = await query('nEeDlE');
    assert.equal(s.count, `${TOTAL} matches`);
    assert.equal(s.matches, TOTAL);
    assert.ok(s.marks.length > TOTAL, 'a match across markup uses several marks');
    assert.equal(s.empty, false);
    assert.deepEqual(s.current, ['0']);
    assert.equal(s.inView, true);
    assert.deepEqual(s.flagged, ['Alpha:child', 'Beta:child', 'Gamma:own', 'Delta:child', 'Needle heading:own']);
    assert.ok(['Alpha', 'Beta', 'Delta'].every(name => s.expanded.includes(name)), String(s.expanded));
    assert.equal(s.overflow, 0);
    await shot('results');

    // Enter / Shift+Enter, with wrap-around in both directions.
    await page.press('Enter');
    s = await state();
    assert.deepEqual([...new Set(s.current)], ['1']);
    assert.equal(s.currentText.toLowerCase(), 'needle');
    assert.ok(s.current.length > 1, 'every mark of the current match is flagged');
    await page.press('Enter', 8);
    await page.press('Enter', 8);
    s = await state();
    assert.deepEqual(s.current, [String(TOTAL - 1)]);
    assert.equal(s.inView, true);
    await page.press('Enter');
    assert.deepEqual((await state()).current, ['0']);
    await page.click('[data-search-prev]');
    assert.deepEqual((await state()).current, [String(TOTAL - 1)]);
    await page.click('[data-search-next]');
    assert.deepEqual((await state()).current, ['0']);
    await page.press('Enter'); // the buttons leave focus in the input
    assert.deepEqual([...new Set((await state()).current)], ['1']);

    s = await query('two words');
    assert.equal(s.count, '1 match', 'soft line break');
    assert.equal((await query('hard break')).count, '1 match', 'hard line break');
    assert.equal((await query('a+b (c) [d]')).count, '1 match', 'pattern characters are literal');
    assert.equal((await query('endofblockstart')).count, '0 matches', 'no match across blocks');
    assert.equal((await query('ünïCODE 日本')).count, '1 match');
    assert.equal((await query('document is empty')).count, '0 matches', 'generator notes are skipped');

    s = await query('zzz-not-there');
    assert.equal(s.count, '0 matches');
    assert.equal(s.empty, true);
    assert.equal(s.marks.length, 0);
    assert.deepEqual(s.flagged, []);
    assert.equal(await page.evaluate(`document.querySelector('[data-search-next]').disabled`), true);
    await page.press('Enter');
    await shot('empty');

    // Deleting the query restores content and contents, leaving the field open.
    await query('needle');
    await page.evaluate(`(() => {
      const input = document.querySelector('[data-search-input]');
      input.value = '';
      input.dispatchEvent(new Event('input'));
    })()`);
    s = await state();
    assert.equal(s.count, '');
    assert.equal(s.empty, false);
    assert.equal(s.input, true);
    assert.equal(await page.evaluate(`document.querySelector('main').innerHTML`), content);

    // Esc closes; Ctrl+K and Cmd+K reopen. State is restored at the top of the page.
    await query('needle');
    await page.press('Escape');
    s = await state();
    assert.equal(s.input, false);
    assert.equal(await page.evaluate(`document.querySelector('main').innerHTML`), content);
    await page.evaluate(`scrollTo(0, 0)`);
    assert.equal(await contents(), before);
    for (const modifier of [2, 4]) {
      await page.press('k', modifier);
      s = await state();
      assert.equal(s.input, true);
      await page.press('Escape');
      assert.equal((await state()).input, false);
    }

    // A manual expansion made before searching survives; the close button works.
    if (viewport.width > 899) {
      await page.click('nav li:nth-child(2) > button');
      const manual = (await state()).expanded;
      assert.ok(manual.includes('Delta'));
      await page.press('k', 2);
      await query('needle');
      await page.click('[data-search-close]');
      await page.evaluate(`scrollTo(0, 0)`);
      assert.deepEqual((await state()).expanded, manual);
    } else {
      // Contents stays reachable while searching; Escape shuts it before search.
      await page.press('k', 2);
      await query('needle');
      await page.click('[data-menu]');
      await shot('drawer');
      assert.equal(await page.evaluate(`document.querySelector('nav a[data-has-match]').checkVisibility()`), true);
      await page.press('Escape');
      assert.equal((await state()).input, true);
      await page.press('Escape');
      assert.equal((await state()).input, false);
    }

    assert.deepEqual(page.problems, []);
    assert.deepEqual(page.requests.filter(u => !/^(file|data|about):/.test(u)), []);
  });
}
