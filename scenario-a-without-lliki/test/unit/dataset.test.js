'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('node:child_process');

const REPO = path.resolve(__dirname, '..', '..');
const BUILD = path.join(REPO, 'build.sh');
const WIKI = 'inputs/wiki-dataset';

function hasDataset() {
  try { return fs.statSync(WIKI).isDirectory(); } catch { return false; }
}

const it = hasDataset() ? test : test.skip;

it('the dataset builds with the expected counts and no canary in output', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'dataset-out-'));
  execFileSync(BUILD, ['--wiki', WIKI, '--out', out], { stdio: 'pipe' });
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');

  // 12 published documents, 52 sections, 52 unique heading ids.
  assert.strictEqual((html.match(/<article /g) || []).length, 12);
  assert.strictEqual((html.match(/<section/g) || []).length, 52);
  const ids = [...html.matchAll(/<h[1-6] id="([^"]*)"/g)].map((m) => m[1]);
  assert.strictEqual(ids.length, 52);
  assert.strictEqual(new Set(ids).size, 52, 'duplicate heading ids');
  assert.strictEqual((html.match(/<section/g) || []).length, (html.match(/<\/section>/g) || []).length);

  const toc = html.match(/<nav data-toc[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepStrictEqual([...toc.matchAll(/<a href="#([^"]+)"/g)].map(m => m[1]), ids);
  assert.strictEqual((toc.match(/aria-expanded="false"/g) || []).length,
    (toc.match(/<ul [^>]+ hidden>/g) || []).length);

  // Search controls of the test contract and the script that drives them.
  for (const hook of ['data-search-toggle aria-label="Search"', 'type="search" data-search-input',
    'data-search-count', 'data-search-prev', 'data-search-next', 'data-search-empty',
    '<script src="search.js" defer>']) assert.ok(html.includes(hook), hook);
  assert.ok(fs.existsSync(path.join(out, 'search.js')));

  // Privacy canaries never appear in any output file.
  for (const f of allFiles(out)) {
    const body = fs.readFileSync(path.join(out, f), 'utf8');
    assert.ok(!body.includes('PRIVATE-CANARY-7731'), `private canary in ${f}`);
    assert.ok(!body.includes('DRAFT-CANARY-5520'), `draft canary in ${f}`);
  }
  assert.ok(fs.existsSync(path.join(out, 'wiki', 'assets', 'diagram.svg')));
});

it('two builds are byte-identical (determinism)', () => {
  const a = fs.mkdtempSync(path.join(os.tmpdir(), 'det-a-'));
  const b = fs.mkdtempSync(path.join(os.tmpdir(), 'det-b-'));
  execFileSync(BUILD, ['--wiki', WIKI, '--out', a], { stdio: 'pipe' });
  execFileSync(BUILD, ['--wiki', WIKI, '--out', b], { stdio: 'pipe' });
  for (const f of allFiles(a)) {
    assert.deepStrictEqual(
      fs.readFileSync(path.join(a, f)), fs.readFileSync(path.join(b, f)),
      `${f} differs between builds`);
  }
});

it('the build never writes into the read-only wiki', () => {
  const before = snapshot(WIKI);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ro-out-'));
  execFileSync(BUILD, ['--wiki', WIKI, '--out', out], { stdio: 'pipe' });
  assert.strictEqual(snapshot(WIKI), before);
});

function snapshot(dir) {
  return allFiles(dir)
    .map((f) => `${f}:${fs.statSync(path.join(dir, f)).mtimeMs}:${fs.readFileSync(path.join(dir, f)).length}`)
    .join('|');
}

function allFiles(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs);
      else out.push(path.relative(dir, abs).split(path.sep).join('/'));
    }
  };
  walk(dir);
  return out.sort();
}
