'use strict';

// Minimal Chrome DevTools Protocol driver over --remote-debugging-pipe, using
// only the standard library. CHROMIUM_PATH overrides the browser binary.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('node:child_process');

const BINARY = process.env.CHROMIUM_PATH || '/usr/bin/chromium';
const KEYS = { Enter: 13, Escape: 27, k: 75, Tab: 9 };
const MODIFIERS = { ctrl: 2, meta: 4, shift: 8 };

async function launch({ width = 1280, height = 800 } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-'));
  const child = spawn(BINARY, [
    '--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`,
    '--no-first-run', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const [, , , toBrowser, fromBrowser] = child.stdio;
  const pending = new Map();
  const errors = [];
  const requests = [];
  let id = 0;
  let buffer = '';

  // A failed launch must reject the first command rather than hanging
  // indefinitely (especially when the hosting suite has a live server).
  let failure;
  function disconnect(error) {
    failure ||= error;
    for (const waiter of pending.values()) waiter.reject(failure);
    pending.clear();
  }
  child.on('error', disconnect);
  toBrowser.on('error', disconnect);
  fromBrowser.on('error', disconnect);
  const exited = new Promise(done => child.once('close', (code, signal) => {
    disconnect(new Error(`Chromium closed (${signal ?? code})`));
    done();
  }));

  fromBrowser.setEncoding('utf8');
  fromBrowser.on('data', chunk => {
    const parts = (buffer + chunk).split('\0');
    buffer = parts.pop();
    for (const message of parts.map(part => JSON.parse(part))) {
      const { method, params } = message;
      if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.text);
      if (method === 'Log.entryAdded' && params.entry.level === 'error')
        errors.push(`${params.entry.text}${params.entry.url ? ` (${params.entry.url})` : ''}`);
      if (method === 'Network.requestWillBeSent') requests.push(params.request.url);
      const waiter = pending.get(message.id);
      if (!waiter) continue;
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result);
    }
  });

  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (failure) return reject(failure);
    pending.set(++id, { resolve, reject });
    toBrowser.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  for (const domain of ['Page', 'Runtime', 'Log', 'Network']) await page(`${domain}.enable`);
  await page('Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: 1, mobile: false });

  async function evaluate(expression) {
    const { result, exceptionDetails } = await page('Runtime.evaluate',
      { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception.description);
    return result.value;
  }
  // Two frames, so scroll handlers and layout have caught up.
  const settle = (ms = 0) => evaluate(`new Promise(done => setTimeout(() =>
    requestAnimationFrame(() => requestAnimationFrame(done)), ${ms}))`);

  return {
    errors,
    requests,
    evaluate,
    settle,
    async goto(url) {
      await page('Page.navigate', { url });
      for (let i = 0; i < 100; i += 1) {
        await new Promise(done => setTimeout(done, 50));
        if (await evaluate(`location.href !== 'about:blank' && document.readyState === 'complete'`)) {
          return settle();
        }
      }
      throw new Error(`page did not load: ${url}`);
    },
    async press(key, ...modifiers) {
      const bits = modifiers.reduce((sum, name) => sum | MODIFIERS[name], 0);
      const event = { key, code: key === 'k' ? 'KeyK' : key, modifiers: bits, windowsVirtualKeyCode: KEYS[key] };
      const text = key === 'Enter' ? '\r' : undefined;
      await page('Input.dispatchKeyEvent', { ...event, type: text ? 'keyDown' : 'rawKeyDown', text });
      await page('Input.dispatchKeyEvent', { ...event, type: 'keyUp' });
      await settle();
    },
    async click(selector) {
      const point = await evaluate(`(() => {
        const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      })()`);
      for (const type of ['mousePressed', 'mouseReleased']) {
        await page('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      }
      await settle();
    },
    // Replace the focused field's text the way typing or pasting would.
    async type(text) {
      await evaluate('document.activeElement.select()');
      if (text) await page('Input.insertText', { text });
      else await evaluate(`document.execCommand('delete')`);
      await settle(150);
    },
    async screenshot(file) {
      const { data } = await page('Page.captureScreenshot');
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
    },
    async close() {
      send('Browser.close').catch(() => {});
      await exited;
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

module.exports = { launch, available: fs.existsSync(BINARY) };
