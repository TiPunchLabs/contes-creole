// What the mounted tale holds in the graphics card and what is left once it is disposed of, through
// the QA harness (needs `vite` dev). Usage: SITE=url node .../scripts/disposal.mjs
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:5199/").replace(/\/?$/, "/");
const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(instrument, { virtual: false });
await page.goto(`${SITE}qa/calebassier/index.html?book=mila-calebassier`);
await page.waitForFunction(() => window.__cal, null, { timeout: 120000 });
const out = await page.evaluate(async () => {
  const api = await window.__cal.ready;
  for (let n = 0; n < 12; n++) {
    api.seek(n, 1e3);
    await new Promise((done) => setTimeout(done, 300));
  }
  const mounted = window.__perf.memory();
  api.dispose();
  return { mounted, disposed: window.__perf.memory() };
});
console.log(JSON.stringify({ ...out, errors }));
await browser.close();
