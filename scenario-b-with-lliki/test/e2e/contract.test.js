'use strict';
// Contract validation in a real browser: build the frozen evaluation dataset and
// exercise the DOM hooks from TEST_CONTRACT.md, the FR-02 navigation behaviour,
// the FR-03 search basics, safety and UTF-8 handling, on both reference viewports.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { launch, available } = require('./browser');

const SOURCE = process.env.FROZEN_WIKI ||
  'inputs/wiki-dataset';
const skip = !available ? 'Chromium not found' : !fs.existsSync(SOURCE) && 'frozen dataset missing';

function buildFrozen() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wv-contract-'));
  const out = path.join(root, 'out');
  execFileSync(path.join(__dirname, '..', '..', 'build.sh'), ['--wiki', SOURCE, '--out', out], { stdio: 'pipe' });
  return { root, out, url: pathToFileURL(path.join(out, 'index.html')).href };
}

test('contract: desktop reader on the frozen dataset', { skip, timeout: 90000 }, async (t) => {
  const { root, url } = buildFrozen();
  const page = await launch({ width: 1280, height: 800 }, url);
  t.after(() => {
    page.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  // --- header hooks ---
  assert.equal(await page.evaluate(`document.querySelector('header [data-wiki-name]').textContent.trim()`),
    'Harbor Ledger Overview');
  assert.equal(await page.evaluate(`document.querySelector('button[data-search-toggle]').checkVisibility()`), true);
  assert.equal(await page.evaluate(`document.querySelector('input[data-search-input]').checkVisibility()`), false,
    'search input hidden before the toggle is activated');

  // --- one TOC link per section, targeting unique heading ids ---
  assert.deepEqual(await page.evaluate(`(() => {
    const links = [...document.querySelectorAll('nav[data-toc] a[href^="#"]')];
    const ids = links.map(a => a.getAttribute('href').slice(1));
    const missing = ids.filter(id => !document.getElementById(id));
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
    const sections = [...document.querySelectorAll('section[data-section]')];
    const firsts = sections.map(s => s.firstElementChild.id);
    return { links: ids.length, missing, dupes,
      covered: firsts.every(id => ids.includes(id)),
      currentCount: ids.length - new Set(ids).size === 0 };
  })()`), { links: 52, missing: [], dupes: [], covered: true, currentCount: true });

  // --- initial TOC state: main sections shown, subsections collapsed ---
  assert.deepEqual(await page.evaluate(`(() => {
    const top = document.querySelector('nav[data-toc] > ul > li > a');
    const visible = [...document.querySelectorAll('nav ul ul')].filter(u => !u.hidden).length;
    return { current: top.getAttribute('aria-current'), visibleBranches: visible };
  })()`), { current: 'true', visibleBranches: 1 },
  'at the top only the active branch is expanded');

  // Baselines at the untouched top-of-page state, compared after the search ends.
  const content = await page.evaluate(`document.querySelector('main[data-content]').innerHTML`);
  const contents = await page.evaluate(`document.querySelector('nav').innerHTML.replaceAll(' class=""', '')`);

  // --- section link navigation without a reload (AC-07) ---
  await page.evaluate(`window.__contractMarker = 'alive'`);
  await page.click('nav a[href="#02-architecture-overview--architecture"]');
  assert.deepEqual(await page.evaluate(`(() => {
    const h = document.getElementById('02-architecture-overview--architecture');
    const bar = document.querySelector('header').getBoundingClientRect().bottom;
    return {
      reloaded: window.__contractMarker !== 'alive',
      hash: location.hash,
      belowBar: h.getBoundingClientRect().top >= bar - 2,
      nearTop: h.getBoundingClientRect().top < bar + 160,
      ariaCurrent: document.querySelector('nav a[aria-current]').getAttribute('href'),
    };
  })()`), { reloaded: false, hash: '#02-architecture-overview--architecture', belowBar: true,
    nearTop: true, ariaCurrent: '#02-architecture-overview--architecture' });

  // --- active subsection expands while scrolling (AC-05/AC-06) ---
  await page.evaluate(`(() => {
    const h = document.getElementById('02-architecture-overview--components');
    scrollTo(0, h.getBoundingClientRect().top + scrollY - 20);
  })()`);
  assert.deepEqual(await page.evaluate(`(() => {
    const current = document.querySelector('nav a[aria-current]');
    const branch = [...document.querySelectorAll('nav button')].find(b => b.nextElementSibling === current);
    const subVisible = branch ? !branch.parentElement.lastElementChild.hidden : null;
    return {
      href: current.getAttribute('href'),
      subVisible,
      otherOpen: [...document.querySelectorAll('nav ul ul')].filter(u => !u.hidden).length,
    };
  })()`), { href: '#02-architecture-overview--components', subVisible: true, otherOpen: 2 },
  'the active section is expanded (plus its ancestor path), others stay collapsed');

  // --- deep link landing (FR-02: direct URL links) ---
  const deep = `${url}#05-testing-results--failures`;
  const page2 = await launch({ width: 1280, height: 800 }, deep);
  t.after(() => page2.close());
  assert.deepEqual(await page2.evaluate(`(() => {
    const h = document.getElementById('05-testing-results--failures');
    const bar = document.querySelector('header').getBoundingClientRect().bottom;
    return {
      visible: h.getBoundingClientRect().top >= bar - 2 && h.getBoundingClientRect().top < innerHeight,
      current: document.querySelector('nav a[aria-current]').getAttribute('href'),
    };
  })()`), { visible: true, current: '#05-testing-results--failures' });
  assert.deepEqual(page2.problems, [], 'console errors on deep link load');

  // --- search over the published content (AC-08/AC-09) ---
  await page.click('button[data-search-toggle]');
  const typed = async (text) => {
    await page.evaluate(`document.querySelector('[data-search-input]').select()`);
    await page.type(text);
    return page.evaluate(`(() => ({
      count: document.querySelector('[data-search-count]').textContent,
      emptyShown: document.querySelector('[data-search-empty]').checkVisibility(),
      marks: document.querySelectorAll('mark[data-match]').length,
      matches: new Set([...document.querySelectorAll('mark[data-match]')].map(m => m.dataset.match)).size,
      current: [...document.querySelectorAll('mark[data-current]')].map(m => m.dataset.match)[0],
      flagged: document.querySelectorAll('nav a[data-has-match]').length,
      expandedWithFlag: [...document.querySelectorAll('nav a[data-has-match]')]
        .some(a => { const b = a.parentElement.querySelector('button'); return b && !b.parentElement.lastElementChild.hidden; }),
    }))()`);
  };
  let s = await typed('reconcile'); // 7 visible-text occurrences in published documents
  assert.equal(s.count, '7 matches',
    'search must match rendered text only (not attribute values such as aria-label)');
  assert.equal(s.matches, 7);
  assert.equal(s.emptyShown, false);
  assert.equal(s.current, '0');
  assert.ok(s.flagged >= 5, `sections with matches flagged in TOC (got ${s.flagged})`);
  assert.equal(s.expandedWithFlag, true, 'sections containing matches are expanded');
  // Verify prev/next move the selection (Enter/Shift+Enter covered on fixtures).
  await page.click('button[data-search-next]');
  assert.equal(await page.evaluate(`document.querySelector('mark[data-current]').dataset.match`), '1');
  await page.click('button[data-search-prev]');
  await page.click('button[data-search-prev]');
  assert.equal(await page.evaluate(`document.querySelector('mark[data-current]').dataset.match`), '6',
    'prev wraps to the last match');

  s = await typed('qzqx-nosuchtext');
  assert.deepEqual({ count: s.count, emptyShown: s.emptyShown, marks: s.marks },
    { count: '0 matches', emptyShown: true, marks: 0 }, 'no-match feedback');

  // --- UTF-8 search and content (AC-08, technical requirements) ---
  // heading, paragraph, and a code block are all searched (FR-03)
  assert.equal((await typed('naïve')).count, '3 matches');
  assert.equal((await typed('对账完成')).count, '1 match');

  // --- clearing restores content and navigation (FR-03 last default rule) ---
  await page.evaluate(`(() => {
    const i = document.querySelector('[data-search-input]');
    i.value = '';
    i.dispatchEvent(new Event('input'));
    scrollTo(0, 0);
  })()`);
  assert.deepEqual(await page.evaluate(`({
    main: document.querySelector('main[data-content]').innerHTML,
    nav: document.querySelector('nav').innerHTML.replaceAll(' class=""', ''),
    marks: document.querySelectorAll('mark[data-match]').length,
    count: document.querySelector('[data-search-count]').textContent,
  })`), { main: content, nav: contents, marks: 0, count: '' });

  // --- safety: raw HTML never executes, remote images never load ---
  assert.equal(await page.evaluate(`window.__harbor_pwned === undefined`), true, 'injected script ran');
  assert.equal(await page.evaluate(
    `[...document.querySelectorAll('.raw-html')].some(e => e.textContent.includes('window.__harbor_pwned'))`), true);
  assert.equal(await page.evaluate(
    `document.body.innerText.includes('Search for "naïve" should match this sentence.')`), true);
  assert.deepEqual(await page.evaluate(`(() => {
    const img = document.querySelector('img[src^="files/"]');
    return { loaded: img && img.complete && img.naturalWidth > 0,
      missingNote: document.querySelector('.img-missing')?.textContent };
  })()`), { loaded: true, missingNote: 'Screenshot of the reconcile screen' });

  // --- responsive overflow and the offline guarantee ---
  assert.equal(await page.evaluate(`document.documentElement.scrollWidth - document.documentElement.clientWidth`), 0);
  assert.deepEqual(page.problems, [], 'console errors or uncaught exceptions');
  assert.deepEqual(page.requests.filter(u => !/^(file|data|about):/.test(u)), [], 'external runtime request');
});

test('contract: mobile reader on the frozen dataset', { skip, timeout: 90000 }, async (t) => {
  const { root, url } = buildFrozen();
  const page = await launch({ width: 390, height: 844 }, url);
  t.after(() => {
    page.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  // Contents button opens the drawer; choosing a link closes it and navigates.
  assert.equal(await page.evaluate(`document.querySelector('[data-menu]').checkVisibility()`), true);
  assert.equal(await page.evaluate(`document.querySelector('nav[data-toc]').checkVisibility()`), false);
  await page.click('[data-menu]');
  assert.equal(await page.evaluate(`document.querySelector('nav[data-toc]').checkVisibility()`), true);
  await page.click('nav a[href="#03-guides-setup--setup"]');
  assert.deepEqual(await page.evaluate(`(() => {
    const h = document.getElementById('03-guides-setup--setup');
    return {
      drawerClosed: !document.querySelector('nav[data-toc]').checkVisibility(),
      landed: h.getBoundingClientRect().top < innerHeight / 2,
      hash: location.hash,
    };
  })()`), { drawerClosed: true, landed: true, hash: '#03-guides-setup--setup' });

  // Search opens and counts on the small screen, without horizontal overflow.
  await page.click('button[data-search-toggle]');
  await page.type('ledger');
  const s = await page.evaluate(`(() => ({
    visible: document.querySelector('[data-search-input]').checkVisibility(),
    count: /^[0-9]+ matches$/.test(document.querySelector('[data-search-count]').textContent),
    marks: document.querySelectorAll('mark[data-match]').length,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }))()`);
  assert.deepEqual(s, { visible: true, count: true, marks: s.marks, overflow: 0 });
  assert.ok(s.marks > 0);
  await page.press('Escape');
  assert.equal(await page.evaluate(`document.querySelector('[data-search-input]').checkVisibility()`), false);

  assert.deepEqual(page.problems, []);
  assert.deepEqual(page.requests.filter(u => !/^(file|data|about):/.test(u)), []);
});
