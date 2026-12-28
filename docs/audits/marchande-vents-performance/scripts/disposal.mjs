// What a mounted tale holds in the graphics card and what is left once it is disposed of, through
// the QA harness (needs `vite` dev), and how the batches are made up.
// Usage: SITE=http://localhost:5199/ node .../scripts/disposal.mjs
import { chromium } from "@playwright/test";
import { instrument } from "./instrument.js";
import { CHROME_ARGS } from "./profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:5199/").replace(/\/?$/, "/");
const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(instrument, { virtual: false });
await page.goto(`${SITE}qa/calebassier/index.html?book=marchande-vents`);
await page.waitForFunction(() => window.__cal, null, { timeout: 120000 });
const out = await page.evaluate(async () => {
  const api = await window.__cal.ready;
  // Every page once, so that everything has been sent to the card.
  for (let n = 0; n < 12; n++) {
    api.seek(n, 1e3);
    await new Promise((done) => setTimeout(done, 300));
  }
  const batches = [];
  api.scene.traverse((o) => o.isBatchedMesh && batches.push(o.instanceCount));
  const mounted = window.__perf.memory();
  api.dispose();
  return { batches, mounted, disposed: window.__perf.memory() };
});
const sizes = out.batches.sort((a, b) => a - b);
console.log(
  JSON.stringify({
    batches: sizes.length,
    instances: sizes.reduce((a, b) => a + b, 0),
    under4: sizes.filter((n) => n < 4).length,
    under8: sizes.filter((n) => n < 8).length,
    mounted: out.mounted,
    disposed: out.disposed,
    errors,
  }),
);
await browser.close();
