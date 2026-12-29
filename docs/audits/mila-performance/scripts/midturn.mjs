// A page turn under water seen at five pictures a second: Mila, the camera and the shoal must stay
// together half way. Usage: SITE=url OUT=dir node docs/audits/mila-performance/scripts/midturn.mjs
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { PROFILES, CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const OUT = process.env.OUT ?? "midturn";
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
const page = await (await browser.newContext(PROFILES.desktop)).newPage();
await page.addInitScript(instrument, { virtual: true });
await page.goto(`${process.env.SITE}lire/?conte=mila&lire=fr`);
await page.waitForSelector(".mila-loader.is-gone", { state: "attached", timeout: 180000 });
for (let i = 0; i < 8; i++) {
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__perf.step(0.5));
}
for (let n = 2; n <= 8; n++) {
  await page.locator(".mila-next").click();
  if (n === 8) break;
  await page.evaluate(() => window.__perf.step(10));
  while (await page.locator(".mila-next").isDisabled())
    await page.evaluate(() => window.__perf.step(1));
}
for (let i = 1; i <= 3; i++) {
  await page.evaluate(() => window.__perf.step(1.2, 5));
  await page.screenshot({ path: `${OUT}/turn-${i}.png`, scale: "css" });
}
await browser.close();
