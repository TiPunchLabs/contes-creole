// How long a page's action takes on a slow screen and on a fast one (virtual clock).
// Usage: SITE=url node docs/audits/mila-calebassier-performance/scripts/pace.mjs
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { PROFILES, CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const SITE = process.env.SITE ?? "http://localhost:4197/";
const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
const errors = [];
for (const hz of [60, 20, 10, 5]) {
  const page = await (await browser.newContext(PROFILES.desktop)).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.addInitScript(instrument, { virtual: true });
  await page.goto(`${SITE}lire/?conte=mila-calebassier&lire=fr`);
  await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
  await page.evaluate(() => window.__perf.step(30));
  await page.locator(".reading-next").click();
  let seconds = 0;
  do {
    await page.evaluate((h) => window.__perf.step(0.2, h), hz);
    seconds += 0.2;
  } while (
    seconds < 90 &&
    !(await page.evaluate(() => {
      const { page: shown, settled } = document.querySelector("canvas").dataset;
      return shown === "p02" && settled === "true";
    }))
  );
  console.log(`page 2 at ${hz} pictures a second: settled after ${seconds.toFixed(1)} s`);
  await page.close();
}
console.log("errors:", errors.length, errors.slice(0, 5));
await browser.close();
