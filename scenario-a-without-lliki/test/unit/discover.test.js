'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const discover = require('../../src/discover');
const { tmpWiki, relPaths } = require('./helpers');

test('glob: ** matches across segments, * does not', () => {
  const m = discover.makeMatcher(['**/*.md']);
  assert.ok(m('a.md'));
  assert.ok(m('dir/sub/a.md'));
  const only = discover.makeMatcher(['*.md']);
  assert.ok(only('a.md'));
  assert.ok(!only('dir/a.md'));
});

test('default excludes: private (any depth, any case), drafts, dotfiles', () => {
  assert.ok(discover.isDefaultExcluded('private/credentials.md'));
  assert.ok(discover.isDefaultExcluded('a/b/Private/x.md'));
  assert.ok(discover.isDefaultExcluded('a/PRIVATE/x.md'));
  assert.ok(discover.isDefaultExcluded('drafts/roadmap.draft.md'));
  assert.ok(discover.isDefaultExcluded('a/PLAN.DRAFT.MD'));
  assert.ok(discover.isDefaultExcluded('.hidden.md'));
  assert.ok(discover.isDefaultExcluded('a/.dot/file.md'));
  assert.ok(discover.isDefaultExcluded('node_modules/pkg/index.md'));
  assert.ok(!discover.isDefaultExcluded('01-overview/index.md'));
  assert.ok(!discover.isDefaultExcluded('private.md')); // a file, not a folder
});

test('natural ordering is numeric-aware and locale-free', () => {
  assert.ok(discover.compareNatural('a2', 'a10') < 0);
  assert.ok(discover.compareNatural('10', '9') > 0);
});

test('index.md and README.md sort first within a folder', () => {
  const paths = ['dir/zeta.md', 'dir/README.md', 'dir/alpha.md', 'dir/index.md']
    .sort(discover.comparePaths);
  assert.ok(paths.indexOf('dir/index.md') < paths.indexOf('dir/alpha.md'));
  assert.ok(paths.indexOf('dir/README.md') < paths.indexOf('dir/zeta.md'));
});

test('discovery excludes private and drafts, orders deterministically', () => {
  const dir = tmpWiki({
    '01-overview/index.md': '# One',
    '02-arch/overview.md': '# Two',
    '02-arch/data.md': '# Data',
    'private/secret.md': '# secret PRIVATE-CANARY',
    'drafts/plan.draft.md': '# DRAFT-CANARY',
    '.hidden/x.md': '# hidden',
    '03-a10.md': '# ten',
    '03-a2.md': '# two',
  });
  const docs = discover.discover(dir, {
    include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true,
  }).map((d) => d.relPath);
  assert.ok(!docs.some((d) => /private|draft|hidden/.test(d)), `leak: ${docs}`);
  assert.strictEqual(docs[0], '01-overview/index.md');
  // numeric aware: a2 before a10
  const i2 = docs.indexOf('03-a2.md');
  const i10 = docs.indexOf('03-a10.md');
  assert.ok(i2 < i10, `natural order wrong: ${docs}`);
  // index first within 02-arch? overview vs data: both files, no index; alpha(data) before overview
  assert.ok(docs.indexOf('02-arch/data.md') < docs.indexOf('02-arch/overview.md'));
});

test('order config puts matching globs first, in order', () => {
  const dir = tmpWiki({
    'a.md': '# a', 'b.md': '# b', 'z/intro.md': '# z',
  });
  const docs = discover.discover(dir, {
    include: ['**/*.md'], exclude: [], order: ['z/**', 'b.md'], useDefaultExcludes: true,
  }).map((d) => d.relPath);
  assert.deepStrictEqual(docs, ['z/intro.md', 'b.md', 'a.md']);
});

test('walk reports a clear error for a missing wiki directory', () => {
  assert.throws(
    () => discover.walk('/definitely/not/here-xyz', { include: ['**/*.md'] }),
    /wiki directory not found/);
});

test('user exclude adds to defaults', () => {
  const dir = tmpWiki({ 'a.md': '#a', 'skip/me.md': '#s' });
  const docs = discover.discover(dir, {
    include: ['**/*.md'], exclude: ['skip/**'], order: [], useDefaultExcludes: true,
  }).map((d) => d.relPath);
  assert.deepStrictEqual(docs, ['a.md']);
});

test('useDefaultExcludes:false publishes private (documented risk)', () => {
  const dir = tmpWiki({ 'private/x.md': '# x', 'a.md': '# a' });
  const docs = discover.discover(dir, {
    include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: false,
  }).map((d) => d.relPath);
  assert.ok(docs.includes('private/x.md'));
});

test('symlink outside the wiki is not followed', () => {
  const dir = tmpWiki({ 'a.md': '# a' });
  const outside = tmpWiki({ 'secret.md': '# OUTSIDE-CANARY' });
  fs.symlinkSync(path.join(outside, 'secret.md'), path.join(dir, 'link.md'));
  const docs = discover.discover(dir, {
    include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true,
  }).map((d) => d.relPath);
  assert.ok(!docs.includes('link.md'), `outside symlink followed: ${docs}`);
});

test('symlink into an excluded area is not published', () => {
  const dir = tmpWiki({ 'private/secret.md': '# PRIVATE-CANARY' });
  fs.symlinkSync(path.join(dir, 'private', 'secret.md'), path.join(dir, 'visible.md'));
  const docs = discover.discover(dir, {
    include: ['**/*.md'], exclude: [], order: [], useDefaultExcludes: true,
  }).map((d) => d.relPath);
  assert.ok(!docs.includes('visible.md'));
});

test('aliases and direct asset paths respect real directory exclusions', () => {
  const dir = tmpWiki({ 'restricted/hidden.md': 'secret', 'public.md': 'public' });
  fs.symlinkSync('restricted', path.join(dir, 'alias'));
  fs.symlinkSync('restricted/hidden.md', path.join(dir, 'visible.md'));
  for (const exclude of [['restricted/**'], ['restricted']]) {
    const cfg = { include: ['**/*.md'], exclude };
    assert.deepStrictEqual(discover.discover(dir, cfg).map(d => d.relPath), ['public.md']);
    assert.ok(discover.makeExclusion(cfg)('restricted/image.png'));
  }
});
