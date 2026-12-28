// The same instants of every page in two builds: the clock of the page is virtual and moves only
// when told, so breathing, wind and camera are where they were. Compare with diff.py.
// Usage: SITE=http://localhost:4197/ OUT=dir [PROFILES=phone,landscape,desktop] [MOTION=reduce]
//        node docs/audits/marchande-vents-performance/scripts/capture.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { instrument } from "./instrument.js";
import { PROFILES, CHROME_ARGS } from "./profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:4197/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "captures";
const NAMES = (process.env.PROFILES ?? "phone,landscape,desktop").split(",");
const PAGES = Number(process.env.PAGES ?? 12);
const TALE = process.env.TALE ?? "marchande-vents";
/** Seconds after a page turn: mid-wash, then along the action and after it. */
const INSTANTS = (process.env.INSTANTS ?? "0.4,1.6,4,7,10,14,20").split(",").map(Number);
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL ?? "chrome",
  args: CHROME_ARGS,
});
/** The interface fades on the real clock: CANVAS_ONLY leaves the drawn picture alone on screen. */
const STYLE = process.env.CANVAS_ONLY
  ? "body * { visibility: hidden !important; } canvas { visibility: visible !important; }"
  : undefined;
const errors = [];
await Promise.all(
  NAMES.map(async (name) => {
    const context = await browser.newContext({
      ...PROFILES[name],
      reducedMotion: process.env.MOTION ?? "no-preference",
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
    page.on(
      "console",
      (m) => ["error", "warning"].includes(m.type()) && errors.push(`${name}: ${m.text()}`),
    );
    await page.addInitScript(instrument, {
      virtual: true,
      multiDraw: process.env.MULTIDRAW !== "0",
    });
    await page.goto(`${SITE}lire/?conte=${TALE}&lire=fr`);
    await page.waitForSelector("canvas", { state: "attached", timeout: 180000 });
    await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
    await page.waitForTimeout(1500);
    // Page 1 too is entered by a turn, so that its clock starts the same way in any build.
    await page.locator(".reading-next").click();
    await page.evaluate(() => window.__perf.step(2));
    await page.locator(".reading-prev").click();
    for (let n = 1; n <= PAGES; n++) {
      if (n > 1) await page.locator(".reading-next").click();
      // The reading card turns on the page's own clock: give it its real time.
      await page.waitForTimeout(700);
      let at = 0;
      for (const instant of INSTANTS) {
        await page.evaluate((s) => window.__perf.step(s), instant - at);
        at = instant;
        const file = `${name}-p${String(n).padStart(2, "0")}-t${instant}.png`;
        await page.screenshot({ path: join(OUT, file), scale: "css", style: STYLE });
      }
    }
    await context.close();
  }),
);
await browser.close();
writeFileSync(join(OUT, "errors.json"), JSON.stringify(errors, null, 1));
console.log(`done, ${errors.length} console errors or warnings`);
