// Every page of « Mila et le lambi » at the same instants (virtual clock), to compare two builds.
// Usage: SITE=http://localhost:4197/ DIR=out [PROFILES=phone,desktop] node .../capture.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { PROFILES, CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const SITE = process.env.SITE ?? "http://localhost:4197/";
const DIR = process.env.DIR ?? "captures";
mkdirSync(DIR, { recursive: true });
for (const name of (process.env.PROFILES ?? "phone,desktop,landscape").split(",")) {
  const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
  const page = await (await browser.newContext(PROFILES[name])).newPage();
  await page.addInitScript(instrument, { virtual: true });
  await page.goto(`${SITE}lire/?conte=mila&lire=fr`);
  await page.waitForSelector(".mila-loader.is-gone", { state: "attached", timeout: 180000 });
  // the way in runs on the real clock, the world on the virtual one
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__perf.step(0.5));
  }
  for (let n = 1; n <= 12; n++) {
    if (n > 1) await page.locator(".mila-next").click();
    await page.evaluate(() => window.__perf.step(10));
    // a long walk or swim: go on until she has arrived
    while (await page.locator(n < 12 ? ".mila-next" : ".mila-reread").isDisabled())
      await page.evaluate(() => window.__perf.step(1));
    // the reading UI fades in on the real clock
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.__perf.step(1 / 60));
    await page.screenshot({
      path: `${DIR}/${name}-p${String(n).padStart(2, "0")}.png`,
      scale: "css",
    });
  }
  await browser.close();
  console.log(name, "done");
}
