'use strict';
// Minimal Chromium DevTools client over --remote-debugging-pipe: no dependencies.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const executable = process.env.CHROMIUM || '/usr/bin/chromium';

async function launch({ width, height }, url, { allowLocalHttp = false } = {}) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'wv-chromium-'));
  // Keep the offline guarantee for tests, but a local HTTP server must still be
  // reachable when the caller asks for it (identity mapping listed first wins).
  const resolverRules = allowLocalHttp
    ? 'MAP 127.0.0.1 127.0.0.1, MAP localhost localhost, MAP * ~NOTFOUND'
    : 'MAP * ~NOTFOUND';
  const child = spawn(executable, [
    '--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`,
    '--no-first-run', '--disable-background-networking', '--disable-gpu',
    `--host-resolver-rules=${resolverRules}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const waiting = new Map();
  const problems = [];
  const requests = [];
  const listeners = new Map();
  let id = 0;
  let buffer = '';
  child.stdio[4].setEncoding('utf8');
  child.stdio[4].on('data', chunk => {
    const parts = (buffer + chunk).split('\0');
    buffer = parts.pop();
    for (const message of parts.map(JSON.parse)) {
      if (message.id) {
        const { resolve, reject } = waiting.get(message.id);
        waiting.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
        continue;
      }
      const { method, params } = message;
      if (method === 'Runtime.exceptionThrown') problems.push(params.exceptionDetails.exception?.description);
      if (method === 'Log.entryAdded' && params.entry.level === 'error') problems.push(params.entry.text);
      if (method === 'Network.requestWillBeSent') requests.push(params.request.url);
      listeners.get(method)?.();
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    waiting.set(++id, { resolve, reject });
    child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);
  for (const domain of ['Page', 'Runtime', 'Log', 'Network']) await call(`${domain}.enable`);
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const loaded = new Promise(resolve => listeners.set('Page.loadEventFired', resolve));
  await call('Page.navigate', { url });
  await loaded;

  /** Evaluate an expression in the page, after two frames so scroll handlers have run. */
  async function evaluate(expression) {
    const { result, exceptionDetails } = await call('Runtime.evaluate', {
      expression: `new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))).then(() => (${expression}))`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception.description);
    return result.value;
  }

  const KEYS = { Enter: 13, Escape: 27, k: 75 };
  /** Real key press. Modifiers: 2 = Ctrl, 4 = Meta, 8 = Shift. */
  async function press(key, modifiers = 0) {
    const event = { key, modifiers, windowsVirtualKeyCode: KEYS[key] };
    const text = key === 'Enter' ? { text: '\r' } : {};
    await call('Input.dispatchKeyEvent', { type: 'keyDown', ...event, ...text });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
  }

  async function click(selector) {
    const point = await evaluate(`(() => {
      const box = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    })()`);
    for (const type of ['mousePressed', 'mouseReleased']) {
      await call('Input.dispatchMouseEvent', { type, button: 'left', clickCount: 1, ...point });
    }
  }

  async function screenshot(file) {
    const { data } = await call('Page.captureScreenshot');
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
  }

  async function close() {
    const exited = new Promise(resolve => child.once('exit', resolve));
    send('Browser.close').catch(() => {});
    await exited;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }

  const type = text => call('Input.insertText', { text });
  return { evaluate, press, type, click, screenshot, close, problems, requests };
}

module.exports = { launch, available: fs.existsSync(executable) };
