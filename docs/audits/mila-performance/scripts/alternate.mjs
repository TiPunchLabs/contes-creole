// GPU time of a few pages of « Mila et le lambi » with two builds taking turns, so that the drift of
// the graphics card's clock falls on both alike.
// Usage: BEFORE=url AFTER=url OUT=file.json node docs/audits/mila-performance/scripts/alternate.mjs
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { PROFILES, CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const SITES = { before: process.env.BEFORE, after: process.env.AFTER };
const OUT = process.env.OUT ?? "alternate.json";
const PAGES = (process.env.PAGES ?? "1,2,5,8").split(",").map(Number);
const median = (v) => {
  const s = v.filter((x) => x !== null).sort((a, b) => a - b);
  return s.length ? Number(s[s.length >> 1].toFixed(3)) : null;
};
const results = [];
const REPS = Number(process.env.REPS ?? 3);
for (let rep = 1; rep <= REPS; rep++) {
  for (const profile of ["phone", "desktop"]) {
    // Every other repetition starts with the other build.
    for (const build of rep % 2 ? ["before", "after"] : ["after", "before"]) {
      const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
      const page = await (await browser.newContext(PROFILES[profile])).newPage();
      await page.addInitScript(instrument, { virtual: false });
      await page.goto(`${SITES[build]}lire/?conte=mila&lire=fr`);
      await page.waitForSelector(".mila-loader.is-gone", { state: "attached", timeout: 180000 });
      let at = 1;
      for (const n of PAGES) {
        // a click waits for the button, disabled while the page turns
        for (; at < n; at++) await page.locator(".mila-next").click();
        await page.waitForTimeout(9000);
        await page.evaluate(() => window.__perf.start());
        await page.waitForTimeout(3000);
        const frames = await page.evaluate(() => window.__perf.stop());
        const span = frames.at(-1).at - frames[0].at;
        const row = {
          rep,
          profile,
          build,
          page: n,
          quality: await page.evaluate(() => document.querySelector("canvas").dataset.quality),
          fps: Number((((frames.length - 1) * 1000) / span).toFixed(1)),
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
