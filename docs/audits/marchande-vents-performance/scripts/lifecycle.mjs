// What qa/vents.mjs does not reach: the story's pace on a slow screen, background and resume,
// resizing, language change, reduced motion, rapid page turns, and what is left after leaving and
// reopening the tale.
// Usage: SITE=http://localhost:4199/ OUT=file.json [SHOTS=dir] node .../scripts/lifecycle.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { instrument } from "./instrument.js";
import { PROFILES, CHROME_ARGS } from "./profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "lifecycle.json";
const SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const URL_FR = `${SITE}lire/?conte=marchande-vents&lire=fr`;
const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail === "" ? "" : ` — ${detail}`}`);
};

const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL ?? "chrome",
  args: CHROME_ARGS,
});

async function open(profile, virtual, motion = "no-preference") {
  const context = await browser.newContext({ ...PROFILES[profile], reducedMotion: motion });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  await page.addInitScript(instrument, { virtual });
  await page.goto(URL_FR);
  await page.waitForSelector("canvas[data-page]", { timeout: 180000 });
  await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
  await page.waitForTimeout(1500);
  return { context, page, errors };
}
const state = (page) =>
  page.evaluate(() => {
    const c = document.querySelector("canvas[data-page]");
    return c && { page: c.dataset.page, settled: c.dataset.settled, w: c.width, h: c.height };
  });

/** Story seconds, stepped at `hz` pictures a second, until the page says its action is over. */
async function secondsToSettle(page, hz) {
  let seconds = 0;
  while ((await state(page)).settled !== "true" && seconds < 60) {
    await page.evaluate((r) => window.__perf.step(0.2, r), hz);
    seconds += 0.2;
  }
  return Number(seconds.toFixed(1));
}

// The pace of the story: page 2 (6 s of action) at five screen rates, through the built app.
for (const hz of [60, 30, 20, 10, 5]) {
  const { context, page, errors } = await open("desktop", true);
  await page.locator(".reading-next").click();
  const seconds = await secondsToSettle(page, hz);
  check(
    `pace ${hz}/s: page 2 settles in its own time`,
    seconds > 5.5 && seconds < 7,
    `${seconds} s`,
  );
  check(`pace ${hz}/s: console clean`, errors.length === 0, errors[0] ?? "");
  await context.close();
}

// Background: no frame for eight seconds, which headless Chrome will not do by itself, so the
// virtual clock jumps and the page is told it was hidden.
for (const told of [true, false]) {
  const { context, page, errors } = await open("desktop", true);
  await page.locator(".reading-next").click();
  await page.evaluate(() => window.__perf.step(1.5));
  await page.evaluate((hide) => {
    if (hide) {
      Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }
    window.__perf.skip(8);
    delete document.visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
    window.__perf.step(0.5);
  }, told);
  const name = told ? "background, hidden tab" : "background, stalled with no notice";
  check(`${name}: the story did not run on`, (await state(page)).settled === "false");
  await page.evaluate(() => window.__perf.step(5));
  check(`${name}: it resumes and settles`, (await state(page)).settled === "true");
  check(`${name}: console clean`, errors.length === 0, errors[0] ?? "");
  await context.close();
}

{
  const { context, page, errors } = await open("desktop", false);
  for (const size of [
    { width: 700, height: 900 },
    { width: 900, height: 500 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(800);
    const s = await state(page);
    check(
      `resize ${size.width}x${size.height}: canvas follows`,
      Math.abs(s.w / s.h - size.width / size.height) < 0.02,
      `${s.w}x${s.h}`,
    );
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `resize-${size.width}.png`) });
  }
  // Resize in the middle of a page change, then turn back and forth faster than a wash lasts.
  await page.locator(".reading-next").click();
  await page.setViewportSize({ width: 1000, height: 700 });
  for (const button of ["next", "next", "prev", "next", "prev", "prev"]) {
    await page.waitForTimeout(120);
    await page.locator(`.reading-${button}`).click();
  }
  await page.waitForFunction(
    () => document.querySelector("canvas[data-page]").dataset.settled === "true",
    null,
    { timeout: 30000 },
  );
  check("rapid turns with a resize: settles", true, (await state(page)).page);
  if (SHOTS) await page.screenshot({ path: join(SHOTS, "rapid-turns.png") });
  await page.locator(".reading-toggle").click();
  await page.waitForTimeout(1600);
  check("text hidden", !(await page.locator(".reading-card").isVisible()));
  await page.locator(".reading-toggle").click();
  await page.waitForTimeout(1600);
  check("text shown again", await page.locator(".reading-card").isVisible());

  const langButton = page.locator('.reading-langs [data-lang="gcf"]');
  if (await langButton.count()) {
    const before = await page.locator(".reading-card").textContent();
    await langButton.click();
    await page.waitForTimeout(800);
    check(
      "language change: text changes",
      before !== (await page.locator(".reading-card").textContent()),
    );
  } else check("language change: control found", false, "no control");
  check("desktop session: console clean", errors.length === 0, errors.slice(0, 3).join(" | "));

  // Leaving loads the library's own document, so the browser frees the tale's; what is checked is
  // that it leaves cleanly and opens again, three times over.
  const seen = errors.length;
  for (let i = 0; i < 3; i++) {
    await page.locator(".reading-back").click();
    await page.waitForURL((url) => url.pathname === "/contes/", { timeout: 30000 });
    await page.goto(URL_FR);
    await page.waitForSelector("canvas[data-page]", { timeout: 180000 });
    await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
  }
  check("leave and reopen, three times", errors.length === seen, errors.slice(seen)[0] ?? "");
  await context.close();
}

{
  const { context, page, errors } = await open("phone", false, "reduce");
  for (let n = 2; n <= 12; n++) {
    await page.locator(".reading-next").click();
    await page.waitForTimeout(700);
  }
  const s = await state(page);
  check("reduced motion: twelve pages", s.page === "p12" && s.settled === "true", s.page);
  check("reduced motion: console clean", errors.length === 0, errors.slice(0, 3).join(" | "));
  await context.close();
}

await browser.close();
writeFileSync(OUT, JSON.stringify(results, null, 2));
process.exitCode = results.every((r) => r.pass) ? 0 : 1;
