'use strict';

// The same page must work when served over a local HTTP server, the way
// generic static hosting would serve it (contract §2, AC-10). No runtime
// request may leave the server: the Chromium instance is started with host
// resolution disabled, and every request URL is recorded.

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('node:http');
const os = require('os');
const path = require('path');
const { execFileSync } = require('node:child_process');
const { launch, available } = require('./browser');

const BUILD = path.resolve(__dirname, '..', '..', 'build.sh');
const WIKI = {
  'a.md': '# One\n\n' + Array.from({ length: 40 }, (_, i) => `Line ${i} filler.`).join('\n\n') +
    '\n\n## Two\n\nneedle here and a [loop](#one).\n',
  'b.md': '# Three\n\nmore needles\n\n![pic](img.png)\n',
  'img.png': Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'),
};

let site;
let server;
let base;
function build(wiki) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-http-'));
  for (const [rel, content] of Object.entries(wiki)) {
    const abs = path.join(out, 'wiki', rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  }
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-httpdist-'));
  execFileSync(BUILD, ['--wiki', path.join(out, 'wiki'), '--out', dist], { stdio: 'pipe' });
  return dist;
}

function serve(dir) {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
      const abs = path.join(dir, rel);
      if (!abs.startsWith(dir + path.sep) && abs !== dir) {
        res.writeHead(403).end();
        return;
      }
      fs.readFile(abs, (err, body) => {
        if (err) { res.writeHead(404).end(); return; }
        const type = abs.endsWith('.html') ? 'text/html'
          : abs.endsWith('.css') ? 'text/css'
          : abs.endsWith('.js') ? 'text/javascript'
          : 'image/png';
        res.writeHead(200, { 'content-type': type }).end(body);
      });
    });
    srv.listen(0, '127.0.0.1', () => {
      base = `http://127.0.0.1:${srv.address().port}/`;
      resolve(srv);
    });
  });
}

describe('served over local http', { skip: !available && 'no Chromium' }, () => {
  let browser;

  before(async () => {
    site ||= build(WIKI);
    server = await serve(site);
    browser = await launch({ width: 1280, height: 800 });
    await browser.goto(base);
  });
  after(async () => {
    server?.close();
    await browser?.close();
  });

  test('the page and its assets load from the server only', async () => {
    await browser.evaluate(`document.querySelector('main img').scrollIntoView()`);
    await browser.settle(150);
    const status = await browser.evaluate(`(() => ({
      title: document.title,
      sections: document.querySelectorAll('main section[data-section]').length,
      name: !!document.querySelector('header [data-wiki-name]'),
      image: (() => {
        const img = document.querySelector('main img');
        return img ? { complete: img.complete, width: img.naturalWidth > 0 } : null;
      })(),
    }))()`);
    assert.equal(status.title, 'One');
    assert.equal(status.sections, 3);
    assert.ok(status.name);
    assert.ok(status.image && status.image.complete && status.image.width, 'asset did not load over http');
    assert.ok(browser.requests.includes(`${base}wiki/img.png`), 'asset request not recorded');
    assert.deepEqual(browser.requests.filter(u => !u.startsWith(base)), [], 'request left the server');
    assert.equal(browser.errors.length, 0, browser.errors.join('; '));
  });

  test('search and navigation work identically over http', async () => {
    await browser.click('button[data-search-toggle]');
    await browser.evaluate(`(() => {
      const i = document.querySelector('[data-search-input]');
      i.value = 'needle';
      i.dispatchEvent(new Event('input'));
    })()`);
    await browser.settle(200);
    const s = await browser.evaluate(`(() => ({
      count: document.querySelector('[data-search-count]').textContent,
      marks: document.querySelectorAll('mark[data-match]').length,
      current: document.querySelectorAll('mark[data-current="true"]').length,
      tocMatched: Array.from(document.querySelectorAll('[data-toc] a[data-has-match]'))
        .map(a => a.textContent),
    }))()`);
    assert.deepEqual([s.count, s.marks, s.current], ['2 matches', 2, 1]);
    assert.deepEqual(s.tocMatched, ['Two', 'Three']);
    await browser.press('Escape');
    await browser.evaluate(`document.querySelector('[data-toc] a[href="#b--three"]').click()`);
    await browser.settle();
    assert.equal(await browser.evaluate(
      `document.querySelector('[data-toc] a[aria-current="true"]').getAttribute('href')`),
    '#b--three');
    assert.deepEqual(browser.requests.filter(u => !u.startsWith(base)), []);
    assert.equal(browser.errors.length, 0, browser.errors.join('; '));
  });

  test('the copied asset is served with a stable relative path', async () => {
    const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
    assert.ok(html.includes('src="wiki/img.png"'), 'asset link is not wiki-relative');
    const res = await fetch(`${base}wiki/img.png`);
    assert.equal(res.status, 200);
  });
});
