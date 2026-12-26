'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const output = require('../../src/output');

function tmpdir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'out-test-')); }

function files(filesMap, assets = []) {
  return { files: new Map(filesMap), assets };
}

test('refuses writing into or around the wiki', () => {
  const wiki = tmpdir();
  const out = path.join(wiki, 'gen');
  assert.throws(
    () => output.writeSite(out, { wikiAbs: wiki, repoAbs: tmpdir() },
      files([['index.html', '<html></html>']])),
    /refusing to write output/);
});

test('refuses a non-empty unmarked output directory', () => {
  const wiki = tmpdir();
  const out = tmpdir();
  fs.writeFileSync(path.join(out, 'important.txt'), 'do not delete');
  assert.throws(
    () => output.writeSite(out, { wikiAbs: wiki, repoAbs: tmpdir() },
      files([['index.html', 'x']])),
    /not empty/);
  assert.ok(fs.existsSync(path.join(out, 'important.txt')), 'user file was deleted!');
});

test('a second build prunes stale files it did not produce', () => {
  const wiki = tmpdir();
  const out = tmpdir();
  fs.rmSync(out, { recursive: true, force: true });
  output.writeSite(out, { wikiAbs: wiki, repoAbs: tmpdir() },
    files([['index.html', '<html></html>'], ['app.css', 'body{}'], ['app.js', '//']]));
  fs.writeFileSync(path.join(out, 'old.js'), 'stale');
  fs.mkdirSync(path.join(out, 'wiki', 'gone'), { recursive: true });
  fs.writeFileSync(path.join(out, 'wiki', 'gone', 'a.svg'), 'stale');

  output.writeSite(out, { wikiAbs: wiki, repoAbs: tmpdir() },
    files([['index.html', '<html></html>'], ['app.css', 'body{}'], ['app.js', '//']]));
  assert.ok(!fs.existsSync(path.join(out, 'old.js')), 'stale file not pruned');
  assert.ok(!fs.existsSync(path.join(out, 'wiki', 'gone')), 'stale dir not pruned');
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
  assert.ok(fs.existsSync(path.join(out, output.MARKER)));
});

test('marker file is written', () => {
  const wiki = tmpdir();
  const out = path.join(tmpdir(), 'sub');
  output.writeSite(out, { wikiAbs: wiki, repoAbs: tmpdir() },
    files([['index.html', 'x']]));
  assert.match(fs.readFileSync(path.join(out, output.MARKER), 'utf8'), /static-wiki-viewer/);
});

test('root path refusal', () => {
  assert.throws(
    () => output.assertSafeOutput('/', { wikiAbs: tmpdir(), repoAbs: tmpdir(), home: '/home/x', root: '/' }),
    /filesystem root/);
});

test('home path refusal', () => {
  const home = tmpdir();
  assert.throws(
    () => output.assertSafeOutput(home, { wikiAbs: tmpdir(), repoAbs: tmpdir(), home, root: '/' }),
    /home folder/);
});

test('wiki containment handles aliases, missing descendants and double-dot names', () => {
  const wiki = tmpdir();
  const alias = path.join(tmpdir(), 'alias');
  fs.symlinkSync(wiki, alias);
  for (const [wikiAbs, out] of [[wiki, path.join(alias, 'new', 'site')],
    [alias, path.join(wiki, 'new')], [wiki, path.join(wiki, '..site')]]) {
    assert.throws(() => output.assertSafeOutput(out, { wikiAbs }), /around the wiki/);
  }
});

test('rebuilding replaces linked output entries without writing through them', () => {
  const wikiAbs = tmpdir();
  const out = tmpdir();
  const original = path.join(wikiAbs, 'source.md');
  fs.writeFileSync(original, 'original');
  fs.writeFileSync(path.join(wikiAbs, 'diagram.png'), 'image');
  fs.writeFileSync(path.join(out, output.MARKER), output.MARKER_VALUE);
  fs.linkSync(original, path.join(out, 'index.html'));
  fs.symlinkSync(wikiAbs, path.join(out, 'wiki'));
  output.writeSite(out, { wikiAbs }, files([['index.html', 'generated']], ['diagram.png']));
  assert.strictEqual(fs.readFileSync(original, 'utf8'), 'original');
  assert.strictEqual(fs.readFileSync(path.join(wikiAbs, 'diagram.png'), 'utf8'), 'image');
  assert.ok(!fs.lstatSync(path.join(out, 'wiki')).isSymbolicLink());
});
