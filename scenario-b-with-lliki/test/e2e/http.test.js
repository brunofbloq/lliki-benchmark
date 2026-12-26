'use strict';
// The generated site must also work when served by a generic static HTTP host
// (technical requirement: "opening the generated website locally or serving it
// through generic static hosting"), including CSP, assets, and search.
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { launch, available } = require('./browser');

const SOURCE = process.env.FROZEN_WIKI ||
  'inputs/wiki-dataset';
const skip = !available ? 'Chromium not found' : !fs.existsSync(SOURCE) && 'frozen dataset missing';

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };

function serveStatic(out) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
    const abs = path.join(out, rel);
    if (!abs.startsWith(out + path.sep) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      res.writeHead(404); res.end('nope'); return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(abs)] || 'application/octet-stream' });
    fs.createReadStream(abs).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

test('site works served over local HTTP', { skip, timeout: 90000 }, async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wv-http-'));
  const out = path.join(root, 'out');
  execFileSync(path.join(__dirname, '..', '..', 'build.sh'), ['--wiki', SOURCE, '--out', out], { stdio: 'pipe' });
  const { server, port } = await serveStatic(out);
  t.after(() => {
    server.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const page = await launch({ width: 1280, height: 800 }, `http://127.0.0.1:${port}/index.html`, { allowLocalHttp: true });
  t.after(() => page.close());

  // Inline CSP script executes; layout and hooks are intact over http://.
  assert.equal(await page.evaluate(`document.documentElement.classList.contains('enhanced')`), true);
  assert.equal(await page.evaluate(`document.querySelector('button[data-search-toggle]').hidden`), false);
  assert.deepEqual(await page.evaluate(`(() => {
    const img = document.querySelector('img[src^="files/"]');
    return { loaded: img.complete && img.naturalWidth > 0 };
  })()`), { loaded: true }, 'relative asset reference did not resolve under HTTP');

  // Search runs without a backend and stays within the local origin.
  await page.click('button[data-search-toggle]');
  await page.type('ledger');
  const count = await page.evaluate(`document.querySelector('[data-search-count]').textContent`);
  assert.match(count, /^[1-9][0-9]* matches$/);
  assert.equal(await page.evaluate(`document.querySelectorAll('mark[data-match]').length > 0`), true);
  assert.equal(await page.evaluate(`document.querySelector('mark[data-current]') !== null`), true);

  // Deep link through the server lands on the section.
  await page.evaluate(`location.href = '/index.html#03-guides-setup--install'`);
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(await page.evaluate(`(() => {
    const h = document.getElementById('03-guides-setup--install');
    const bar = document.querySelector('header').getBoundingClientRect().bottom;
    return h.getBoundingClientRect().top >= bar - 2 && h.getBoundingClientRect().top < innerHeight;
  })()`), true);

  assert.deepEqual(page.problems, [], 'console errors while served over HTTP');
  const external = page.requests.filter(u => !u.startsWith(`http://127.0.0.1:${port}/`));
  assert.deepEqual(external, [], 'runtime request left the local origin');
});
