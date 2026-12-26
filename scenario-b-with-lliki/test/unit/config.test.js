'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { globToRegExp, globMatch, loadConfig } = require('../../src/config');

test('glob: * does not cross separators, ** does', () => {
  assert.ok(globMatch('*.md', 'a.md'));
  assert.ok(!globMatch('*.md', 'd/a.md'));
  assert.ok(globMatch('**/*.md', 'd/a.md'));
  assert.ok(globMatch('**/*.md', 'a.md'));
  assert.ok(globMatch('**/private/**', 'x/private/a.md'));
  assert.ok(globMatch('**/private/**', 'private/a/b.md'));
});

test('glob: ? matches one non-separator char', () => {
  assert.ok(globMatch('a?.md', 'ab.md'));
  assert.ok(!globMatch('a?.md', 'a.md'));
  assert.ok(!globMatch('a?.md', 'a/.md'));
});

test('glob: case-insensitive', () => {
  assert.ok(globMatch('**/*.DRAFT.MD', 'x/y.Draft.md'));
  assert.ok(globMatch('**/private/**', 'Private/a.md'));
});

test('globToRegExp escapes regex metacharacters', () => {
  const re = globToRegExp('a+b(c).md');
  assert.ok(re.test('a+b(c).md'));
  assert.ok(!re.test('axbxcxdxe'));
});

function tempConfig(data) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wvcfg-'));
  const file = path.join(dir, 'config.json');
  fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  return file;
}

test('loadConfig: defaults', () => {
  const c = loadConfig(tempConfig({}));
  assert.deepStrictEqual(c.include, ['**/*.md', '**/*.markdown']);
  assert.deepStrictEqual(c.exclude, []);
  assert.strictEqual(c.useDefaultExcludes, true);
});

test('loadConfig: malformed JSON is an error', () => {
  assert.throws(() => loadConfig(tempConfig('{oops')), /not valid JSON/);
});

test('loadConfig: unknown key is an error', () => {
  assert.throws(() => loadConfig(tempConfig({ nope: 1 })), /unknown key/);
});

test('loadConfig: wrong value types are errors', () => {
  assert.throws(() => loadConfig(tempConfig({ exclude: 'x' })), /must be an array/);
  assert.throws(() => loadConfig(tempConfig({ title: 5 })), /must be a string/);
  assert.throws(() => loadConfig(tempConfig({ useDefaultExcludes: 'yes' })), /must be a boolean/);
});
