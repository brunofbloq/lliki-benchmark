import { chromium } from "playwright-core";
const b = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
const p = await b.newPage();
await p.setContent("<main><h1 id='x'>Hi</h1></main>");
console.log("title-free text:", await p.textContent("h1"), "| browser", b.version());
await b.close();
