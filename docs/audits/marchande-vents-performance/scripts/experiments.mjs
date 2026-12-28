// Two questions the timings of measure.mjs cannot answer: what each pass costs the GPU (and the
// watercolour brush with it), and whether giving up `preserveDrawingBuffer` would gain anything.
// Usage: SITE=http://localhost:4199/ OUT=file.json node .../scripts/experiments.mjs
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "./instrument.js";
import { PROFILES, CHROME_ARGS } from "./profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "experiments.json";
const PAGES = [1, 8];
const median = (v) => {
  const s = v.filter((x) => x !== undefined && x !== null).sort((a, b) => a - b);
  return s.length ? Number(s[Math.floor(s.length / 2)].toFixed(3)) : null;
};
const VARIANTS = {
  passes: { split: true },
  "preserve-on": {},
  "preserve-off": { preserve: false },
};
const results = [];
for (let rep = 1; rep <= 3; rep++) {
  for (const profile of ["phone", "desktop"]) {
    for (const [variant, options] of Object.entries(VARIANTS)) {
      const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
      const page = await (await browser.newContext(PROFILES[profile])).newPage();
      await page.addInitScript(instrument, { virtual: false, ...options });
      await page.goto(`${SITE}lire/?conte=${process.env.TALE ?? "marchande-vents"}&lire=fr`);
      await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
      let at = 1;
      for (const n of PAGES) {
        for (; at < n; at++) {
          await page.locator(".reading-next").click();
          await page.waitForTimeout(300);
        }
        await page.waitForTimeout(7000);
        await page.evaluate(() => window.__perf.start());
        await page.waitForTimeout(3000);
        const frames = await page.evaluate(() => window.__perf.stop());
        const row = {
          rep,
          profile,
          variant,
          page: n,
          cpuMs: median(frames.map((f) => f.cpu)),
          gpuMs: median(frames.map((f) => f.gpu)),
          gpuPasses: options.split
            ? Object.fromEntries(
                ["shadow", "scene", "post"].map((p) => [
                  p,
                  median(frames.map((f) => f.passes?.[p])),
                ]),
              )
            : null,
        };
        results.push(row);
        console.log(JSON.stringify(row));
      }
      await browser.close();
    }
  }
}
writeFileSync(OUT, JSON.stringify(results, null, 1));
