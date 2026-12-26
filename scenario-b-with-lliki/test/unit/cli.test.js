'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const { parseArgs } = require('../../src/cli');

const ROOT = path.join(__dirname, '..', '..');
const DATASET = 'inputs/wiki-dataset';

test('parseArgs: requires --wiki and --out', () => {
  assert.throws(() => parseArgs([]), /missing required argument --wiki/);
  assert.throws(() => parseArgs(['--wiki', 'w']), /missing required argument --out/);
  assert.throws(() => parseArgs(['--wiki']), /missing value for --wiki/);
  assert.throws(() => parseArgs(['--x']), /unknown argument/);
  assert.deepStrictEqual(parseArgs(['--wiki', 'w', '--out', 'o']), { wiki: 'w', out: 'o', config: null });
});

const maybe = fs.existsSync(DATASET) ? test : test.skip;

maybe('sample dataset: build.sh end to end', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'wv-e2e-'));
  execFileSync(path.join(ROOT, 'build.sh'), ['--wiki', DATASET, '--out', out], { stdio: 'pipe' });
  const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');

  // Contract basics
  assert.ok(html.includes('<main data-content>'));
  assert.ok(html.includes('<span data-wiki-name>Harbor Ledger Overview</span>'));
  const sections = (html.match(/<section data-section>/g) || []).length;
  assert.ok(sections >= 12, `expected sections, got ${sections}`);

  // Exclusions and canaries
  assert.ok(!html.includes('PRIVATE-CANARY-7731'));
  assert.ok(!html.includes('DRAFT-CANARY-5520'));
  assert.ok(!html.includes('credentials'));
  assert.ok(!html.includes('roadmap'));

  // Safety
  const reader = ['toc.js', 'search.js']
    .map(name => fs.readFileSync(path.join(__dirname, '../../src/client', name), 'utf8')).join('');
  assert.deepStrictEqual(html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi), [`<script>${reader}</script>`]);
  assert.ok(html.includes('&lt;script&gt;'));

  // Anchors all resolve; ids unique
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  assert.strictEqual(ids.length, new Set(ids).size);
  const idSet = new Set(ids);
  for (const m of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(idSet.has(m[1]), `unresolved #${m[1]}`);
  }

  // Assets: only the referenced one is copied
  assert.ok(fs.existsSync(path.join(out, 'files', 'assets', 'diagram.svg')));

  // Determinism: re-run must be byte-identical
  const out2 = fs.mkdtempSync(path.join(os.tmpdir(), 'wv-e2e2-'));
  execFileSync(path.join(ROOT, 'build.sh'), ['--wiki', DATASET, '--out', out2], { stdio: 'pipe' });
  assert.strictEqual(
    fs.readFileSync(path.join(out, 'index.html'), 'utf8'),
    fs.readFileSync(path.join(out2, 'index.html'), 'utf8')
  );

  // Exit code non-zero on bad usage
  assert.throws(() => execFileSync(path.join(ROOT, 'build.sh'), ['--wiki', DATASET], { stdio: 'pipe' }));
});
