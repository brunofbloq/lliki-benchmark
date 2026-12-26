'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Two roots, each with a child. Exercise the shipped client without a browser dependency.
test('scroll moves the single current link, opens ancestors and respects manual expansion', () => {
  const events = {};
  const listen = (type, fn) => { events[type] = fn; };
  const links = Array.from({ length: 4 }, (_, i) => ({
    getAttribute: () => '#' + i,
    setAttribute(key, value) { this[key] = value; },
    removeAttribute(key) { delete this[key]; },
    getClientRects: () => [],
  }));
  const buttons = [0, 2].map(i => ({
    nextElementSibling: links[i],
    parentElement: links[i].parentElement = {
      contains: link => link === links[i + 1],
      lastElementChild: {},
      classList: {
        toggle(key, value) { this[key] = value; },
        contains(key) { return this[key]; },
      },
    },
    addEventListener(type, fn) { this[type] = fn; },
    setAttribute(key, value) { this[key] = value; },
  }));
  let scroll = 0;
  const nav = { querySelectorAll: selector => selector === 'a' ? links : buttons, addEventListener() {} };
  const menu = {
    closest: () => ({ getBoundingClientRect: () => ({ bottom: 64 }) }),
    addEventListener() {},
  };
  const document = {
    querySelector: selector => selector === '[data-toc]' ? nav : menu,
    getElementById: id => ({ getBoundingClientRect: () => ({ top: 110 + id * 200 - scroll }) }),
    documentElement: { classList: { add() {} } },
    addEventListener: listen,
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../src/client/toc.js'), 'utf8'), {
    document, window: { addEventListener: listen }, requestAnimationFrame: fn => fn(),
    matchMedia: () => ({ addEventListener() {} }),
  });

  function check(index, first, second) {
    assert.deepEqual(links.filter(link => link['aria-current'] === 'true'), [links[index]]);
    assert.deepEqual(buttons.map(b => b['aria-expanded']), [String(first), String(second)]);
  }
  check(0, true, false);
  scroll = 230;
  events.scroll();
  check(1, true, false);
  assert.equal(links[0].parentElement.classList.path, true);
  scroll = 630;
  events.scroll();
  check(3, false, true);
  buttons[0].click();
  check(3, true, true);
  scroll = 430;
  events.scroll();
  check(2, true, true);
  buttons[0].click();
  check(2, false, true);
});
