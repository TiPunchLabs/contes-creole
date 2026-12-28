// Ti Kannot through the built app: the pace of a page turn on a slow screen, both outcomes of the
// speed trial, background and resume, resizing, rapid turns, language change, reduced motion, and
// leaving and reopening. The canvas says nothing of its state, so the camera's place and the wetness
// of the paper are read from what is handed to the shaders.
// Usage: SITE=http://localhost:4199/ OUT=file.json node .../scripts/lifecycle.mjs
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { PROFILES, CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "lifecycle.json";
const URL_FR = `${SITE}lire/?conte=ti-kannot&lire=fr`;
const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail === "" ? "" : ` — ${detail}`}`);
};

/** Keeps the last camera place and wetness given to any shader. */
function watch() {
  const names = new WeakMap();
  const proto = WebGL2RenderingContext.prototype;
  const locate = proto.getUniformLocation;
  proto.getUniformLocation = function (program, name) {
    const location = locate.call(this, program, name);
    if (location) names.set(location, name);
    return location;
  };
  window.__seen = { camera: null, wash: 0 };
  const three = proto.uniform3f;
  proto.uniform3f = function (location, x, y, z) {
    if (location && names.get(location) === "uCam") window.__seen.camera = [x, y, z];
    return three.call(this, location, x, y, z);
  };
  const one = proto.uniform1f;
  proto.uniform1f = function (location, x) {
    if (location && names.get(location) === "uWash") window.__seen.wash = x;
    return one.call(this, location, x);
  };
}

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
  await page.addInitScript(watch);
  await page.goto(URL_FR);
  await page.waitForSelector("canvas", { state: "attached", timeout: 180000 });
  await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
  await page.waitForTimeout(1500);
  return { context, page, errors };
}
const seen = (page) => page.evaluate(() => ({ ...window.__seen }));
const width = (page) => page.evaluate(() => document.querySelector("canvas").width);
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// The pace of a turn: seconds until the camera is within 0.2 of its place and the paper is dry.
for (const hz of [60, 30, 20, 10, 5]) {
  const { context, page, errors } = await open("desktop", true);
  await page.evaluate(() => window.__perf.step(8));
  await page.locator(".reading-next").click();
  const path = [];
  for (let i = 1; i <= 150; i++) {
    await page.evaluate((rate) => window.__perf.step(0.2, rate), hz);
    path.push({ t: i * 0.2, ...(await seen(page)) });
  }
  const end = path.at(-1).camera;
  const camera = path.find((p) => far(p.camera, end) < 0.2)?.t;
  const dry = path.find((p) => p.t > 0.4 && p.wash === 0)?.t;
  check(
    `pace ${hz}/s: the turn keeps its time`,
    camera < 4 && dry < 2.4,
    `camera ${camera?.toFixed(1)} s, dry ${dry?.toFixed(1)} s`,
  );
  check(`pace ${hz}/s: console clean`, errors.length === 0, errors[0] ?? "");
  await context.close();
}

// The speed trial: a screen holding 30 pictures a second keeps the full picture, one at 20 does not.
for (const hz of [60, 30, 20, 10]) {
  const { context, page } = await open("phone", true);
  await page.evaluate((rate) => window.__perf.step(8, rate), hz);
  const w = await width(page);
  check(`speed trial at ${hz}/s`, w === (hz >= 30 ? 390 : 292), `canvas ${w} px`);
  await context.close();
}
{
  const { context, page } = await open("phone", false);
  await page.waitForTimeout(8000);
  const w = await width(page);
  check("speed trial, real clock after the way in: full picture", w === 390, `canvas ${w} px`);
  await context.close();
}

// Background: no frame for eight seconds, the page told it was hidden.
{
  const { context, page, errors } = await open("desktop", true);
  await page.evaluate(() => window.__perf.step(8));
  await page.locator(".reading-next").click();
  await page.evaluate(() => window.__perf.step(0.4));
  const before = await seen(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    window.__perf.skip(8);
    delete document.visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
    window.__perf.step(1 / 60);
  });
  const after = await seen(page);
  check(
    "background: the turn did not run on",
    far(before.camera, after.camera) < 0.5 && after.wash > 0.2,
    `moved ${far(before.camera, after.camera).toFixed(2)}, wash ${after.wash.toFixed(2)}`,
  );
  await page.evaluate(() => window.__perf.step(3));
  check("background: it resumes and dries", (await seen(page)).wash === 0);
  check("background: console clean", errors.length === 0, errors[0] ?? "");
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
    const s = await page.evaluate(() => {
      const c = document.querySelector("canvas");
      return { w: c.width, h: c.height };
    });
    check(
      `resize ${size.width}x${size.height}: canvas follows`,
      Math.abs(s.w / s.h - size.width / size.height) < 0.02,
      `${s.w}x${s.h}`,
    );
  }
  await page.locator(".reading-next").click();
  await page.setViewportSize({ width: 1000, height: 700 });
  for (const button of ["next", "next", "prev", "next", "prev", "prev"]) {
    await page.waitForTimeout(120);
    await page.locator(`.reading-${button}`).click();
  }
  await page.waitForTimeout(4000);
  check("rapid turns with a resize: the paper dries", (await seen(page)).wash === 0);
  await page.locator(".reading-toggle").click();
  await page.waitForTimeout(1600);
  check("text hidden", !(await page.locator(".reading-card").isVisible()));
  await page.locator(".reading-toggle").click();
  await page.waitForTimeout(1600);
  check("text shown again", await page.locator(".reading-card").isVisible());
  const before = await page.locator(".reading-card").textContent();
  await page.locator('.reading-langs [data-lang="gcf"]').click();
  await page.waitForTimeout(800);
  check(
    "language change: text changes",
    before !== (await page.locator(".reading-card").textContent()),
  );
  check("desktop session: console clean", errors.length === 0, errors.slice(0, 3).join(" | "));
  const had = errors.length;
  for (let i = 0; i < 3; i++) {
    await page.locator(".reading-back").click();
    await page.waitForURL((url) => url.pathname === "/contes/", { timeout: 30000 });
    await page.goto(URL_FR);
    await page.waitForSelector("canvas", { state: "attached", timeout: 180000 });
    await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
  }
  check("leave and reopen, three times", errors.length === had, errors.slice(had)[0] ?? "");
  await context.close();
}

{
  const { context, page, errors } = await open("phone", false, "reduce");
  for (let n = 2; n <= 12; n++) {
    await page.locator(".reading-next").click();
    await page.waitForTimeout(700);
  }
  const card = await page.locator(".reading-card").isVisible();
  check("reduced motion: twelve pages", card && (await seen(page)).wash === 0);
  check("reduced motion: console clean", errors.length === 0, errors.slice(0, 3).join(" | "));
  await context.close();
}

await browser.close();
writeFileSync(OUT, JSON.stringify(results, null, 2));
process.exitCode = results.every((r) => r.pass) ? 0 : 1;
