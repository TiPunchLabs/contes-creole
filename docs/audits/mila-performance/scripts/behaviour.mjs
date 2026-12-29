// What a player would notice, on a virtual clock: a paused desktop keeps its full picture, and a
// page turn takes as long on a slow screen as on a fast one. Also the draw calls of each pass.
// Usage: SITE=url node docs/audits/mila-performance/scripts/behaviour.mjs
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { PROFILES, CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const SITE = process.env.SITE ?? "http://localhost:4197/";
const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
const errors = [];
/** A reader on the first page; `warm` is the virtual time (seconds) of each of the eight first steps. */
async function open(profile, warm = 0.5) {
  const page = await (await browser.newContext(PROFILES[profile])).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.addInitScript(instrument, { virtual: true });
  await page.goto(`${SITE}lire/?conte=mila&lire=fr`);
  await page.waitForSelector(".mila-loader.is-gone", { state: "attached", timeout: 180000 });
  // the way in runs on the real clock, the world on the virtual one
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(500);
    await page.evaluate((w) => window.__perf.step(w), warm);
  }
  return page;
}
const quality = (page) => page.evaluate(() => document.querySelector("canvas").dataset.quality);

// paused before the speed trial can end (two seconds of play, then ninety pictures)
const paused = await open("desktop", 0.1);
await paused.locator(".mila-pause").click();
await paused.evaluate(() => window.__perf.step(30));
console.log("paused desktop, 30 s: quality", await quality(paused));
await paused.close();

for (const hz of [60, 5]) {
  const page = await open("desktop");
  await page.evaluate((h) => window.__perf.step(3, h), hz);
  await page.locator(".mila-next").click();
  let seconds = 0;
  while (await page.locator(".mila-next").isDisabled()) {
    await page.evaluate((h) => window.__perf.step(0.2, h), hz);
    seconds += 0.2;
  }
  console.log(`turn 1>2 at ${hz} pictures a second: ${seconds.toFixed(1)} s`);
  await page.close();
}

const probe = await open("phone");
await probe.evaluate(() => window.__perf.step(8));
await probe.evaluate(() => window.__perf.start());
await probe.evaluate(() => window.__perf.step(1 / 30));
const [frame] = await probe.evaluate(() => window.__perf.stop());
console.log("phone page 1, per pass:", JSON.stringify({ calls: frame.calls, tris: frame.tris }));
console.log("errors:", errors.length, errors.slice(0, 5));
await browser.close();
