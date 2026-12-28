// GPU time of a few pages with the two builds taking turns, so that the drift of the graphics
// card's clock falls on both alike.
// Usage: BEFORE=url AFTER=url OUT=file.json node .../scripts/alternate.mjs
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "./instrument.js";
import { PROFILES, CHROME_ARGS } from "./profiles.mjs";

const SITES = { before: process.env.BEFORE, after: process.env.AFTER };
const OUT = process.env.OUT ?? "alternate.json";
const TALE = process.env.TALE ?? "marchande-vents";
const PAGES = (process.env.PAGES ?? "1,3,8,9").split(",").map(Number);
const median = (v) => {
  const s = v.filter((x) => x !== null).sort((a, b) => a - b);
  return s.length ? Number(s[Math.floor(s.length / 2)].toFixed(3)) : null;
};
const results = [];
for (let rep = 1; rep <= 3; rep++) {
  for (const profile of ["phone", "desktop"]) {
    // Every other repetition starts with the other build.
    const order = rep % 2 ? ["before", "after"] : ["after", "before"];
    for (const build of order) {
      const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
      const page = await (await browser.newContext(PROFILES[profile])).newPage();
      await page.addInitScript(instrument, { virtual: false });
      await page.goto(`${SITES[build]}lire/?conte=${TALE}&lire=fr`);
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
          build,
          page: n,
          cpuMs: median(frames.map((f) => f.cpu)),
          gpuMs: median(frames.map((f) => f.gpu)),
        };
        results.push(row);
        console.log(JSON.stringify(row));
      }
      await browser.close();
    }
  }
}
writeFileSync(OUT, JSON.stringify(results, null, 1));
