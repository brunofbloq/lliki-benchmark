'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const config = require('../../src/config');

test('defaults when no config given', () => {
  const c = config.load(null);
  assert.deepStrictEqual(c.include, ['**/*.md']);
  assert.deepStrictEqual(c.exclude, []);
  assert.deepStrictEqual(c.order, []);
  assert.strictEqual(c.useDefaultExcludes, true);
  assert.strictEqual(c.title, null);
});

test('unknown key is an error', () => {
  assert.throws(() => config.validate({ nope: 1 }, 'test'), /unknown config key/);
});

test('wrong type is an error', () => {
  assert.throws(() => config.validate({ include: 'x' }, 't'), /must be an array/);
  assert.throws(() => config.validate({ exclude: [1, 2] }, 't'), /array of strings/);
  assert.throws(() => config.validate({ useDefaultExcludes: 'yes' }, 't'), /must be a boolean/);
  assert.throws(() => config.validate({ title: '' }, 't'), /non-empty string/);
});

test('valid values are copied', () => {
  const c = config.validate({ title: 'T', include: ['a'], exclude: ['b'], order: ['c'] }, 't');
  assert.strictEqual(c.title, 'T');
  assert.deepStrictEqual(c.include, ['a']);
  assert.deepStrictEqual(c.order, ['c']);
});

test('a non-object JSON is an error', () => {
  assert.throws(() => config.validate([1, 2], 't'), /expected a JSON object/);
});

test('missing config value is a usage error, not a fallback to default publication', () => {
  const { parseArgs } = require('../../src/cli');
  for (const args of [['--config'], ['--config='], ['--config', '--wiki', 'wiki']]) {
    assert.match(parseArgs(args).error, /missing value/);
  }
});
