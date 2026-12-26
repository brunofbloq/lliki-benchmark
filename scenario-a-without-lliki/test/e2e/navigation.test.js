'use strict';

// Layout and navigation behaviour (FR-02, AC-05 to AC-07) and the DOM hooks of
// the test contract, checked in a real browser over file:// on the dataset build.

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('node:child_process');
const { launch, available } = require('./browser');
const { tmpWiki } = require('../unit/helpers');

const REPO = path.resolve(__dirname, '..', '..');
const BUILD = path.join(REPO, 'build.sh');
const DATASET = 'inputs/wiki-dataset';

const filler = Array.from({ length: 12 }, (_, i) => `Filler paragraph ${i}.`).join('\n\n');
const WIKI = {
  'guide.md': `# Alpha

${filler}

## Beta

${filler}

### Gamma

${filler}

## Delta

${filler}
`,
  'second.md': `---
title: Second Page
---

${filler}

# Édition
`,
  'third.md': `# Third

${filler}
`,
};

let site;
let datasetSite;
const noDataset = !fs.existsSync(DATASET) && 'no frozen wiki dataset';
function build(wiki) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-nav-'));
  execFileSync(BUILD, ['--wiki', wiki, '--out', out], { stdio: 'pipe' });
  const url = pathToFileURL(path.join(out, 'index.html')).href;
  // A copy with the script tags removed simulates a JavaScript-off browser
  // while keeping the test driver itself able to evaluate.
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
    .replace(/<script [^>]*><\/script>\n?/g, '');
  fs.writeFileSync(path.join(out, 'nojs.html'), html);
  return { url, nojs: pathToFileURL(path.join(out, 'nojs.html')).href, out };
}

const TOC = `(() => {
  const all = s => Array.from(document.querySelectorAll(s));
  const row = a => a.closest('.toc-row');
  const state = a => ({
    text: a.textContent,
    current: a.getAttribute('aria-current') === 'true',
    ancestors: row(a).firstElementChild.hasAttribute('data-active-ancestor'),
    open: row(a).nextElementSibling
      ? row(a).querySelector('button').getAttribute('aria-expanded') === 'true' : null,
  });
  return {
    links: all('[data-toc] a[href^="#"]').map(a => a.getAttribute('href').slice(1)),
    ids: all('main section[data-section]').map(s => s.dataset.id),
    active: all('[data-toc] a[aria-current]').length,
    states: all('[data-toc] a').map(state),
    drawer: document.querySelector('[data-toc]').hasAttribute('data-open'),
    overflow: document.documentElement.scrollWidth > innerWidth,
  };
})()`;

function byText(states, text) {
  const found = states.filter(s => s.text === text);
  assert.equal(found.length, 1, `contents entry "${text}"`);
  return found[0];
}


for (const [width, height, mobile] of [[1280, 800, false], [390, 844, true]]) {
  describe(`navigation at ${width}x${height}`, { skip: !available && 'no Chromium' }, () => {
    let browser;
    let hrefs;
    const toc = async () => browser.evaluate(TOC);

    before(async () => {
      site ||= build(tmpWiki(WIKI));
      if (!noDataset) datasetSite ||= build(DATASET);
      browser = await launch({ width, height });
      await browser.goto(site.url);
      const t = await toc();
      hrefs = t.links;
    });
    after(() => browser?.close());

    test('contract hooks exist and one link targets each section', async () => {
      const t = await toc();
      assert.ok(t.ids.length >= 5);
      assert.deepEqual(t.links, t.ids);
      assert.ok(t.links.includes('second--\u00e9dition'), `unicode id missing: ${t.links}`);
      for (const id of t.links) {
        assert.ok(await browser.evaluate(
          `!!document.getElementById(${JSON.stringify(id)})`), `no element for #${id}`);
      }
    });

    test('main sections are visible, subsections collapsed at load', async () => {
      const t = await toc();
      assert.equal(byText(t.states, 'Alpha').open, false);
      assert.equal(byText(t.states, 'Beta').open, false);
      assert.ok(!byText(t.states, 'Alpha').ancestors);
    });

    test('the first section is active at load, without expanding it', async () => {
      const t = await toc();
      assert.deepEqual([t.active, byText(t.states, 'Alpha').current, byText(t.states, 'Alpha').open],
        [1, true, false]);
    });

    test('a contents link moves the content and updates the state without reload', async () => {
      const before = await browser.evaluate('location.href');
      await browser.evaluate(`document.querySelector('[data-toc] a[href="#third--third"]').click()`);
      await browser.settle();
      const after = await browser.evaluate(`(() => ({
        href: location.href,
        top: document.querySelector('section[data-id="third--third"]').getBoundingClientRect().top,
        header: document.querySelector('.site-header').getBoundingClientRect().height,
      }))()`);
      assert.equal(after.href.split('#')[1], 'third--third');
      assert.ok(after.top >= after.header - 1, `heading under the header: ${after.top}`);
      assert.ok(after.top < after.header + 80, `heading too far down: ${after.top}`);
      assert.equal(before.split('#')[0], after.href.split('#')[0]);
      const t = await toc();
      assert.equal(byText(t.states, 'Third').current, true);
    });

    test('scrolling highlights the active section and expands its parent', async () => {
      await browser.evaluate('scrollTo(0, 0)');
      await browser.settle();
      await browser.evaluate(`scrollTo(0, document.querySelector('section[data-id="guide--gamma"]').offsetTop + 10)`);
      await browser.settle();
      const t = await toc();
      assert.equal(byText(t.states, 'Gamma').current, true);
      assert.equal(byText(t.states, 'Beta').open, true);
      assert.equal(byText(t.states, 'Beta').ancestors, true);
      assert.notEqual(byText(t.states, 'Delta').open, true);
      assert.equal(t.active, 1);
    });

    test('leaving a section collapses it again', async () => {
      await browser.evaluate(`scrollTo(0, document.querySelector('section[data-id="guide--delta"]').offsetTop + 10)`);
      await browser.settle();
      const t = await toc();
      assert.equal(byText(t.states, 'Delta').current, true);
      assert.equal(byText(t.states, 'Beta').open, false);
      assert.equal(byText(t.states, 'Beta').ancestors, false);
    });

    test('a manual expansion survives scrolling away and a manual collapse survives returning', async () => {
      await browser.evaluate(`scrollTo(0, 0)`);
      await browser.settle();
      await browser.evaluate(`Array.from(document.querySelectorAll('[data-toc] a'))
        .find(a => a.textContent === 'Beta').closest('.toc-row').querySelector('button').click()`);
      await browser.settle();
      assert.equal(byText((await toc()).states, 'Beta').open, true);
      await browser.evaluate(`scrollTo(0, document.querySelector('section[data-id="guide--delta"]').offsetTop + 10)`);
      await browser.settle();
      assert.equal(byText((await toc()).states, 'Beta').open, true, 'manual expansion lost');
      await browser.evaluate(`Array.from(document.querySelectorAll('[data-toc] a'))
        .find(a => a.textContent === 'Beta').closest('.toc-row').querySelector('button').click()`);
      await browser.settle();
      await browser.evaluate(`scrollTo(0, document.querySelector('section[data-id="guide--beta"]').offsetTop + 10)`);
      await browser.settle();
      assert.notEqual(byText((await toc()).states, 'Beta').open, true, 'manual collapse lost');
    });

    test('a manual closure on the active path is dropped when the reader moves away', async () => {
      await browser.goto(site.url);
      await browser.evaluate(`scrollTo(0, document.querySelector('section[data-id="guide--beta"]').offsetTop + 10)`);
      await browser.settle();
      assert.equal(byText((await toc()).states, 'Beta').open, true, 'active section should auto-expand');
      await browser.evaluate(`Array.from(document.querySelectorAll('[data-toc] a'))
        .find(a => a.textContent === 'Beta').closest('.toc-row').querySelector('button').click()`);
      await browser.settle();
      assert.notEqual(byText((await toc()).states, 'Beta').open, true);
      await browser.evaluate(`scrollTo(0, document.querySelector('section[data-id="third--third"]').offsetTop + 10)`);
      await browser.settle();
      assert.notEqual(byText((await toc()).states, 'Alpha').open, true, 'closed state leaked elsewhere');
      await browser.evaluate(`scrollTo(0, document.querySelector('section[data-id="guide--beta"]').offsetTop + 10)`);
      await browser.settle();
      assert.equal(byText((await toc()).states, 'Beta').open, true, 'collapse was never dropped');
    });

    test('the browser back button returns to the previous section', async () => {
      await browser.evaluate('scrollTo(0, 0)');
      await browser.settle();
      await browser.evaluate(`document.querySelector('[data-toc] a[href="#second--\u00e9dition"]').click()`);
      await browser.settle();
      await browser.evaluate(`document.querySelector('[data-toc] a[href="#guide--delta"]').click()`);
      await browser.settle();
      await browser.evaluate('history.back()');
      await browser.settle();
      assert.equal(await browser.evaluate('location.hash'), '#second--%C3%A9dition');
      assert.equal(await browser.evaluate('decodeURIComponent(location.hash)'), '#second--\u00e9dition');
      const top = await browser.evaluate(
        `document.getElementById('second--\u00e9dition').getBoundingClientRect().top`);
      const header = await browser.evaluate(
        `document.querySelector('.site-header').getBoundingClientRect().height`);
      assert.ok(Math.abs(top - header) < 90, `back landed at ${top}, header ${header}`);
      assert.equal(byText((await toc()).states, 'Édition').current, true);
    });

    test('a direct link to a section opens it, including a unicode id', async () => {
      await browser.goto(`${site.url}#guide--gamma`);
      const t = await toc();
      assert.equal(byText(t.states, 'Gamma').current, true);
      assert.equal(byText(t.states, 'Beta').open, true);
      const top = await browser.evaluate(
        `document.getElementById('guide--gamma').getBoundingClientRect().top`);
      const covered = await browser.evaluate(`(() => {
        const el = document.getElementById('guide--gamma');
        const r = el.getBoundingClientRect();
        return r.top < document.querySelector('.site-header').getBoundingClientRect().bottom;
      })()`);
      assert.ok(!covered, `heading hidden under the header at ${top}`);
    });

    test('a direct link to a document title opens the collapsed synthetic heading', async () => {
      await browser.goto(`${site.url}#second--second-page`);
      const t = await toc();
      assert.equal(byText(t.states, 'Second Page').current, true);
    });

    test('the site stays usable with the search bar open', async () => {
      await browser.goto(site.url);
      await browser.click('button[data-search-toggle]');
      await browser.evaluate(`(() => {
        const input = document.querySelector('[data-search-input]');
        input.value = 'gamma';
        input.dispatchEvent(new Event('input'));
      })()`);
      await browser.settle(200);
      await browser.evaluate(`document.querySelector('[data-toc] a[href="#guide--delta"]').click()`);
      await browser.settle();
      const s = await browser.evaluate(`(() => {
        const r = document.getElementById('guide--delta').getBoundingClientRect();
        const bar = document.querySelector('[data-search-panel]').getBoundingClientRect();
        return { top: r.top, bottom: bar.bottom, header: r.top >= bar.bottom - 1 };
      })()`);
      assert.ok(s.header, `heading at ${s.top} under the bar at ${s.bottom}`);
      assert.equal(byText((await toc()).states, 'Delta').current, true);
      await browser.press('Escape');
    });

    test('no horizontal overflow while scrolling the whole page', { skip: noDataset }, async () => {
      await browser.goto(datasetSite.url);
      const overflow = await browser.evaluate(`(async () => {
        const step = Math.round(innerHeight * 0.8);
        for (let y = 0; y < document.body.scrollHeight; y += step) {
          scrollTo(0, y);
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
          if (document.documentElement.scrollWidth > innerWidth) return y;
        }
        return false;
      })()`);
      assert.equal(overflow, false, `overflow at scroll ${overflow}`);
    });

    test('the contents drawer opens, navigates and closes on touch targets', async () => {
      await browser.goto(site.url);
      const visible = await browser.evaluate(
        `!!document.querySelector('[data-toc-toggle]').getClientRects().length`);
      assert.equal(visible, mobile);
      if (!mobile) return;
      assert.equal((await toc()).drawer, false);
      await browser.click('button[data-toc-toggle]');
      assert.equal((await toc()).drawer, true);
      const box = await browser.evaluate(`(() => {
        const b = document.querySelector('[data-toc] button[aria-expanded]').getBoundingClientRect();
        return Math.min(b.width, b.height);
      })()`);
      assert.ok(box >= 44, `disclosure target too small: ${box}px`);
      await browser.evaluate(`document.querySelector('[data-toc] a[href="#guide--beta"]').click()`);
      await browser.settle();
      assert.equal((await toc()).drawer, false, 'drawer still open after selecting a section');
      assert.equal(byText((await toc()).states, 'Beta').current, true);
      await browser.click('button[data-toc-toggle]');
      await browser.press('Escape');
      assert.equal((await toc()).drawer, false, 'Escape did not close the drawer');
    });

    test('the page is readable and scrollable without JavaScript', { skip: noDataset }, async () => {
      const noJs = await launch({ width, height });
      try {
        await noJs.goto(`${datasetSite.nojs}#06-notes-unicode--café-and-naïve-matching`);
        const s = await noJs.evaluate(`(() => {
          const h = document.getElementById('06-notes-unicode--café-and-naïve-matching');
          const r = h.getBoundingClientRect();
          return {
            text: h.textContent,
            visible: r.top >= 0 && r.top < innerHeight * 0.4,
            content: document.querySelector('main').textContent.length,
            overflow: document.documentElement.scrollWidth > innerWidth,
          };
        })()`);
        assert.match(s.text, /Café and naïve matching/);
        assert.ok(s.visible, `fragment landed at ${s.top}`);
        assert.ok(s.content > 4000, `only ${s.content} characters of content`);
        assert.equal(s.overflow, false);
      } finally {
        await noJs.close();
      }
    });

    test('keyboard-only: Tab reaches the controls and Enter activates them', async () => {
      await browser.goto(site.url);
      const identify = `(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        return el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 24) || el.tagName;
      })()`;
      const seen = [];
      const stepTo = async (target, max) => {
        for (let i = 0; i < max; i += 1) {
          await browser.press('Tab');
          const id = await browser.evaluate(identify);
          if (id && seen[seen.length - 1] !== id) seen.push(id);
          if (id === target) return true;
        }
        return false;
      };
      assert.ok(await stepTo('Search', 6), `search button not in tab order: ${seen}`);
      if (mobile) {
        assert.ok(await stepTo('Contents', 6), `contents toggle not reachable: ${seen}`);
        await browser.press('Enter'); // open the drawer by keyboard
        assert.equal((await toc()).drawer, true, 'drawer did not open by keyboard');
      }
      assert.ok(await stepTo('Subsections of Alpha', 8), `disclosure unreachable: ${seen}`);
      await browser.press('Enter'); // expand Alpha by keyboard
      assert.equal(byText((await toc()).states, 'Alpha').open, true, 'disclosure not keyboard-operable');
      await browser.press('k', 'ctrl');
      assert.equal(await browser.evaluate('document.activeElement.hasAttribute("data-search-input")'), true);
      await browser.press('Escape');
      assert.equal(await browser.evaluate('document.activeElement.hasAttribute("data-search-toggle")'), true);
    });
  });
}

describe('dataset behaviour', { skip: noDataset || (!available && 'no Chromium') }, () => {
  let browser;

  before(async () => {
    datasetSite ||= build(DATASET);
    browser = await launch({ width: 1280, height: 800 });
    await browser.goto(datasetSite.url);
  });
  after(() => browser?.close());

  test('searching the dataset marks every match and restores cleanly', async () => {
    await browser.click('button[data-search-toggle]');
    await browser.evaluate(`(() => {
      const i = document.querySelector('[data-search-input]');
      i.value = 'ledger';
      i.dispatchEvent(new Event('input'));
    })()`);
    await browser.settle(300);
    const s = await browser.evaluate(`(() => ({
      count: document.querySelector('[data-search-count]').textContent,
      marks: document.querySelectorAll('mark[data-match]').length,
      sections: new Set(Array.from(document.querySelectorAll('mark[data-match]'))
        .map(m => m.closest('section[data-section]')?.dataset.id)).size,
      toc: document.querySelectorAll(
        '[data-toc] a[data-has-match],[data-toc] a[data-has-child-match]').length,
    }))()`);
    const n = Number(s.count.split(' ')[0]);
    assert.ok(n >= 8, `expected many matches, got ${s.count}`);
    assert.equal(s.marks, n);
    assert.ok(s.sections >= 3, `matches span only ${s.sections} sections`);
    assert.ok(s.toc >= s.sections, 'contents does not flag matching branches');
    await browser.press('Escape');
    const clean = await browser.evaluate(`({
      marks: document.querySelectorAll('mark').length,
      toc: document.querySelectorAll('[data-toc] [data-has-match],[data-toc] [data-has-child-match]').length,
    })`);
    assert.deepEqual(clean, { marks: 0, toc: 0 });
    assert.deepEqual(browser.errors, []);
    assert.deepEqual(browser.requests.filter(u => !u.startsWith('file:')), []);
  });

  test('internal dataset links resolve to in-page sections', async () => {
    const r = await browser.evaluate(`(() => {
      const bad = Array.from(document.querySelectorAll('main a[href^="#"]'))
        .filter(a => !document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))));
      const resolved = document.querySelectorAll('main a[href^="#"]').length;
      return { bad: bad.map(a => a.getAttribute('href')), resolved };
    })()`);
    assert.equal(r.bad.length, 0, `unresolved: ${r.bad}`);
    assert.ok(r.resolved >= 5, `only ${r.resolved} internal links`);
  });

  test('a wiki with no publishable documents still renders a working page', async () => {
    const dir = tmpWiki({ 'private/x.md': '# hidden' });
    const empty = build(dir);
    await browser.goto(empty.url);
    const s = await browser.evaluate(`(() => ({
      name: document.querySelector('header [data-wiki-name]').textContent,
      articles: document.querySelectorAll('article').length,
      toggle: !document.querySelector('[data-search-toggle]').hidden,
      input: (() => {
        document.querySelector('[data-search-toggle]').click();
        return document.querySelector('[data-search-panel]').hidden === false;
      })(),
    }))()`);
    assert.ok(s.name.length > 0);
    assert.equal(s.articles, 0);
    assert.equal(s.toggle, true);
    assert.equal(s.input, true, 'search panel did not open on an empty site');
    await browser.press('Escape');
    assert.deepEqual(browser.errors, []);
  });
});
