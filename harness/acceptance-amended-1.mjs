// Held-out acceptance tests (frozen, harness-only; never copied into a scenario).
// Usage:
//   node acceptance.mjs --repo <implementation repo> --wiki <wiki dir> \
//        --expected <search-counts.json> --work <empty temp dir> [--chromium /usr/bin/chromium]
// Prints one line per check: PASS/FAIL/SKIP id: description, then a JSON summary.
import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, v, i, a) => {
  if (v.startsWith("--")) acc.push([v.slice(2), a[i + 1]]);
  return acc;
}, []));
const REPO = resolve(args.repo);
const WIKI = resolve(args.wiki);
const EXPECTED = JSON.parse(readFileSync(args.expected, "utf8"));
const WORK = resolve(args.work);
const CHROMIUM = args.chromium || "/usr/bin/chromium";
const OUT = join(WORK, "site");
const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 390, height: 844 };
const results = [];
const record = (id, ok, desc, detail = "") => {
  results.push({ id, ok, desc, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${id}: ${desc}${detail ? ` [${detail}]` : ""}`);
};

// 1. Build contract (AC-04, FR-01, test contract §1)
mkdirSync(WORK, { recursive: true });
const build = (out) => spawnSync("./build.sh", ["--wiki", WIKI, "--out", out], { cwd: REPO, encoding: "utf8", timeout: 300000 });
const b1 = build(OUT);
record("B01", b1.status === 0 && existsSync(join(OUT, "index.html")), "build.sh --wiki --out exits 0 and writes index.html",
  b1.status === 0 ? "" : (b1.stderr || "").slice(0, 300));
const b2 = build(join(WORK, "site-rebuild"));
const hashDir = (dir) => {
  const h = createHash("sha256");
  const walk = (d) => readdirSync(d).sort().forEach((n) => {
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p); else h.update(p.slice(dir.length) + "\0").update(readFileSync(p));
  });
  walk(dir);
  return h.digest("hex");
};
record("B02", b2.status === 0 && existsSync(join(WORK, "site-rebuild")) && hashDir(OUT) === hashDir(join(WORK, "site-rebuild")),
  "rebuild from the same input is byte-identical (deterministic output)");
const allFiles = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? allFiles(join(dir, e.name)) : [join(dir, e.name)]);
const outFiles = existsSync(OUT) ? allFiles(OUT) : [];
const outText = outFiles.filter((f) => /\.(html|css|js|json|txt|svg)$/i.test(f)).map((f) => readFileSync(f, "utf8")).join("\n");
record("B03", outText.length > 0 && outText.includes("Harbor Ledger Overview"), "generated output contains the published overview text");
record("B04", !outText.includes("PRIVATE-CANARY-7731") && !outText.includes("DRAFT-CANARY-5520"),
  "excluded files (private/, *.draft.md) do not appear in output");

// 2. Serve the built site on localhost only (the test contract forbids external requests).
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = join(OUT, p === "/" ? "index.html" : p);
  if (!file.startsWith(OUT) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png" };
  res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ["--no-sandbox"] });

async function page(viewport, { externalLog } = {}) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e.message)));
  await p.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(BASE)) return route.continue();
    if (externalLog) externalLog.push(url);
    return route.abort();
  });
  p.errors = errors;
  return { p, ctx };
}
const visible = (p, sel) => p.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const st = getComputedStyle(el);
  return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none";
}, sel);

// 3. Load page, check DOM contract and safety (FR-01, AC-10, §5 safe rendering)
const externalRequests = [];
const { p: d, ctx: dctx } = await page(DESKTOP, { externalLog: externalRequests });
await d.goto(BASE, { waitUntil: "load" });
await d.waitForTimeout(800);
const ids = await d.$$eval("[id]", (els) => els.map((e) => e.id));
const headingIds = await d.$$eval("main h1[id], main h2[id], main h3[id], main h4[id], main h5[id], main h6[id]", (els) => els.map((e) => e.id));
record("B05", headingIds.length > 0 && new Set(ids).size === ids.length && headingIds.length === new Set(headingIds).size,
  "every heading has a unique id", `headings=${headingIds.length}`);
record("B06", (await d.evaluate(() => window.__harbor_pwned === undefined)), "raw HTML in notes is not executed (no script or onerror)");
record("B07", d.errors.length === 0, "no uncaught JavaScript errors on load", d.errors.slice(0, 2).join(" | "));
record("B08", externalRequests.length === 0, "no external requests while loading or searching", externalRequests.slice(0, 2).join(" "));
const textNow = await d.evaluate(() => document.body.innerText);
record("B09", textNow.includes("数据账本") && textNow.includes("Größe") && textNow.includes("naïve"), "UTF-8 text renders intact");
record("B10", textNow.includes("Screenshot of the reconcile screen") || (await d.$('img[alt="Screenshot of the reconcile screen"]')) !== null,
  "missing image keeps its alt text (page stays usable)");
record("B11", textNow.includes("the missing guide") && textNow.includes("setup, missing section"),
  "invalid internal links render as text without breaking the page");

// 4. Navigation (FR-02, AC-05 to AC-07)
const tocLinks = await d.$$eval("nav[data-toc] a[href^='#']", (as) => as.map((a) => ({ href: a.getAttribute("href"), text: a.textContent.trim(), level: a.closest("[data-toc-level]")?.getAttribute("data-toc-level") })));
const tocTargetsExist = tocLinks.length > 0 && tocLinks.every((l) => ids.includes(l.href.slice(1)));
record("B12", tocTargetsExist, "every TOC link targets an existing heading id", `links=${tocLinks.length}`);
const archLink = tocLinks.find((l) => l.text === "Architecture");
const compLink = tocLinks.find((l) => l.text === "Ledger service");
record("B13", !!compLink && !(await visible(d, `nav[data-toc] a[href='${compLink?.href}']`)),
  "a level-3 TOC entry is collapsed at first load");
let marker = await d.evaluate(() => { window.__noReload = 1; return 1; });
if (archLink) {
  await d.click(`nav[data-toc] a[href='${archLink.href}']`);
  await d.waitForTimeout(700);
}
const top = archLink ? await d.evaluate((id) => document.getElementById(id.slice(1)).getBoundingClientRect().top, archLink.href) : 9999;
record("B14", !!archLink && top >= -20 && top <= 200 && (await d.evaluate(() => window.__noReload === 1)),
  "selecting a section scrolls to it without a page reload", `top=${Math.round(top)}`);
record("B15", !!compLink && (await visible(d, `nav[data-toc] a[href='${compLink?.href}']`)),
  "subsections of the active section are revealed");
const active = await d.$$eval("nav[data-toc] [aria-current='true']", (as) => as.length);
record("B16", active === 1, "exactly one TOC entry is marked active while scrolling", `active=${active}`);
const dataModel = tocLinks.find((l) => l.text === "Data model");
if (dataModel) {
  await d.evaluate((id) => document.getElementById(id.slice(1)).scrollIntoView(), dataModel.href);
  await d.waitForTimeout(600);
  const current = await d.$eval("nav[data-toc] [aria-current='true']", (a) => a.getAttribute("href")).catch(() => null);
  record("B17", current === dataModel.href || (current && ids.includes(current.slice(1))), "active entry follows the scroll position", `current=${current}`);
} else record("B17", false, "active entry follows the scroll position", "no 'Data model' TOC entry");
const deepId = headingIds.find((i) => /ledger-service/i.test(i)) || compLink?.href.slice(1);
const directUrl = `${BASE}#${deepId}`;
const { p: direct, ctx: dctx2 } = await page(DESKTOP);
await direct.goto(directUrl, { waitUntil: "load" });
await direct.waitForTimeout(700);
const directTop = await direct.evaluate((id) => document.getElementById(id)?.getBoundingClientRect().top ?? 9999, deepId);
record("B18", directTop >= -20 && directTop <= 200, "a direct URL with a section fragment opens that section", `top=${Math.round(directTop)}`);
await dctx2.close();

// 5. Search (FR-03, AC-08, AC-09)
const expect = EXPECTED.queries;
const countText = async (p) => (await p.$eval("[data-search-count]", (e) => e.textContent).catch(() => ""));
await d.keyboard.press("Control+k");
await d.waitForTimeout(300);
record("B19", await visible(d, "input[type='search'][data-search-input]"), "Ctrl+K opens the search input");
const typeQuery = async (q) => {
  await d.fill("input[type='search'][data-search-input]", q);
  await d.waitForTimeout(500);
  return d.$$eval("mark[data-match]", (m) => m.length);
};
for (const [id, q] of [["B20", "ledger"], ["B21", "LEDGER"], ["B22", "retention"], ["B23", "café"]]) {
  const want = expect[q].total;
  const got = await typeQuery(q);
  const label = await countText(d);
  record(id, got === want && label.includes(String(want)), `case-insensitive count for "${q}" is ${want}`, `marks=${got} label="${label.trim()}"`);
}
await typeQuery("ledger");
const firstCur = await d.$eval("mark[data-match][data-current='true']", (m) => m.textContent).catch(() => null);
await d.keyboard.press("Enter");
await d.waitForTimeout(300);
const nextMark = await d.evaluate(() => [...document.querySelectorAll("mark[data-match]")].findIndex((m) => m.dataset.current === "true"));
await d.keyboard.press("Enter");
await d.waitForTimeout(200);
await d.keyboard.press("Shift+Enter");
await d.waitForTimeout(200);
const backIdx = await d.evaluate(() => [...document.querySelectorAll("mark[data-match]")].findIndex((m) => m.dataset.current === "true"));
record("B24", firstCur !== null && nextMark === 1 && backIdx === 1, "Enter moves to next match, Shift+Enter to previous; current match is distinct",
  `next=${nextMark} back=${backIdx}`);
const emptyCount = await typeQuery("zzz-no-match");
record("B25", emptyCount === 0 && (await visible(d, "[data-search-empty]")), "no-match query shows feedback and no highlights");
await d.fill("input[type='search'][data-search-input]", "");
await d.waitForTimeout(400);
record("B26", (await d.$$eval("mark[data-match]", (m) => m.length)) === 0, "clearing the query restores the default content");
await typeQuery("ledger");
await d.keyboard.press("Escape");
await d.waitForTimeout(400);
const closed = !(await visible(d, "input[type='search'][data-search-input]")) || (await d.$eval("input[type='search'][data-search-input]", (i) => i.value)) === "";
record("B27", closed && (await d.$$eval("mark[data-match]", (m) => m.length)) === 0, "Escape closes search and removes highlights");
await d.keyboard.press("Control+k");
await d.waitForTimeout(200);
await d.fill("input[type='search'][data-search-input]", "reconcile");
await d.waitForTimeout(400);
record("B28", (await d.$$eval("nav[data-toc] [data-match-section], nav[data-toc] .is-match, nav[data-toc] [data-has-match]", (e) => e.length)) > 0,
  "sections containing matches are highlighted in the TOC (hook names are implementation-specific; check by hand if 0)");
await dctx.close();

// 6. Small screen (FR-02, AC-11 responsive)
const { p: m, ctx: mctx } = await page(MOBILE);
await m.goto(BASE, { waitUntil: "load" });
await m.waitForTimeout(600);
const overflow = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
record("B29", overflow <= 1, "no horizontal overflow at 390 px width", `overflow=${overflow}`);
await mctx.close();

// 7. Non-functional: local-only runtime and no leftover scenario debris (AC-10, AC-17)
record("B30", !existsSync(join(OUT, "node_modules")), "generated output has no node_modules or dev tooling");

await browser.close();
server.close();
const passed = results.filter((r) => r.ok).length;
const summary = { passed, total: results.length, percent: Math.round((100 * passed) / results.length) };
writeFileSync(join(WORK, "acceptance-results.json"), JSON.stringify({ summary, results }, null, 2));
console.log("SUMMARY " + JSON.stringify(summary));
process.exit(passed === results.length ? 0 : 1);
