// Real-time cost of each page of « La marchande mystérieuse », measured from outside the app: WebGL
// calls, requestAnimationFrame and GPU timer queries are wrapped by an init script, so any build is
// measured by the same code and nothing is added to the sources.
// Usage: SITE=http://localhost:4197/ OUT=file.json [PROFILES=phone,desktop] [REPS=3] [THROTTLE=4]
//        [PAGES=12] node docs/audits/marchande-vents-performance/scripts/measure.mjs
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "./instrument.js";
import { PROFILES, CHROME_ARGS } from "./profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:4197/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "measures.json";
const NAMES = (process.env.PROFILES ?? "phone,desktop").split(",");
const REPS = Number(process.env.REPS ?? 3);
const PAGES = Number(process.env.PAGES ?? 12);
const TALE = process.env.TALE ?? "marchande-vents";
const THROTTLE = Number(process.env.THROTTLE ?? 1);
const MULTIDRAW = process.env.MULTIDRAW !== "0";
/** Seconds after the page turn at which sampling starts, and how long it lasts. */
const WINDOW = { from: 7, seconds: 3 };

const quantile = (values, q) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return Number(sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))].toFixed(3));
};
const stats = (values) => ({
  n: values.length,
  median: quantile(values, 0.5),
  p95: quantile(values, 0.95),
});

/** Aggregates the frames of one window, those that redraw the shadow map apart. */
function summarise(frames) {
  const side = (list) => {
    const per = (key) =>
      Object.fromEntries(
        ["scene", "shadow", "post"].map((pass) => [
          pass,
          quantile(
            list.map((f) => f[key][pass]),
            0.5,
          ),
        ]),
      );
    return {
      frames: list.length,
      cpuMs: stats(list.map((f) => f.cpu)),
      gpuMs: stats(list.map((f) => f.gpu).filter((v) => v !== null)),
      calls: per("calls"),
      triangles: per("tris"),
    };
  };
  const intervals = frames.slice(1).map((f, i) => f.at - frames[i].at);
  const span = frames.length > 1 ? frames.at(-1).at - frames[0].at : 0;
  return {
    subDraws: quantile(
      frames.map((f) => f.subDraws),
      0.5,
    ),
    fps: span ? Number((((frames.length - 1) * 1000) / span).toFixed(2)) : null,
    intervalMs: stats(intervals),
    cpuMs: stats(frames.map((f) => f.cpu)),
    gpuMs: stats(frames.map((f) => f.gpu).filter((v) => v !== null)),
    withShadows: side(frames.filter((f) => f.calls.shadow > 0)),
    withoutShadows: side(frames.filter((f) => f.calls.shadow === 0)),
  };
}

const runs = [];
let environment = null;
for (let rep = 1; rep <= REPS; rep++) {
  for (const name of NAMES) {
    // A new browser each time: cold HTTP cache and cold shader cache.
    const browser = await chromium.launch({
      channel: process.env.QA_CHANNEL ?? "chrome",
      args: CHROME_ARGS,
    });
    const context = await browser.newContext(PROFILES[name]);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.addInitScript(instrument, { virtual: false, multiDraw: MULTIDRAW });
    const cdp = await context.newCDPSession(page);
    await cdp.send("Performance.enable");
    if (THROTTLE > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
    const started = Date.now();
    await page.goto(`${SITE}lire/?conte=${TALE}&lire=fr`);
    await page.waitForSelector("canvas", { state: "attached", timeout: 180000 });
    const firstPictureMs = Date.now() - started;
    await page.waitForSelector(".app-veil", { state: "hidden", timeout: 180000 });
    const loadMs = Date.now() - started;
    environment ??= {
      browser: browser.version(),
      ...(await page.evaluate(() => window.__perf.environment())),
    };
    if (/swiftshader|llvmpipe/i.test(environment.renderer)) throw new Error("software renderer");

    const pages = [];
    for (let n = 1; n <= PAGES; n++) {
      let turn = null;
      if (n > 1) {
        await page.evaluate(() => window.__perf.start());
        const at = Date.now();
        await page.locator(".reading-next").click();
        await page.waitForFunction(
          // Only the garden tales mark the page their canvas shows.
          (id) => (document.querySelector("canvas")?.dataset.page ?? id) === id,
          `p${String(n).padStart(2, "0")}`,
          { timeout: 120000 },
        );
        const shownMs = Date.now() - at;
        await page.waitForTimeout(1000);
        const first = await page.evaluate(() => window.__perf.stop());
        turn = {
          shownMs,
          worstFrameCpuMs: quantile(
            first.map((f) => f.cpu),
            1,
          ),
        };
        await page.waitForTimeout(WINDOW.from * 1000 - (Date.now() - at));
      } else {
        await page.waitForTimeout(WINDOW.from * 1000);
      }
      await page.evaluate(() => window.__perf.start());
      await page.waitForTimeout(WINDOW.seconds * 1000);
      const frames = await page.evaluate(() => window.__perf.stop());
      const memory = await page.evaluate(() => window.__perf.memory());
      const { metrics } = await cdp.send("Performance.getMetrics");
      const heap = metrics.find((m) => m.name === "JSHeapUsedSize")?.value ?? null;
      pages.push({
        page: n,
        turn,
        ...summarise(frames),
        memory: { ...memory, jsHeapMB: heap && Number((heap / 2 ** 20).toFixed(1)) },
      });
      const last = pages.at(-1);
      console.log(
        `${name} #${rep} p${n}: fps ${last.fps} cpu ${last.cpuMs.median} gpu ${last.gpuMs.median} ` +
          `calls ${last.withoutShadows.calls.scene} tris ${last.withoutShadows.triangles.scene}`,
      );
    }
    const canvas = await page.evaluate(() => {
      const c = document.querySelector("canvas");
      return { canvasWidth: c.width, cssWidth: c.clientWidth };
    });
    runs.push({ profile: name, rep, firstPictureMs, loadMs, ...canvas, errors, pages });
    await browser.close();
  }
}

writeFileSync(
  OUT,
  JSON.stringify(
    {
      schema: 1,
      tale: TALE,
      date: new Date().toISOString(),
      environment,
      conditions: {
        profiles: Object.fromEntries(NAMES.map((n) => [n, PROFILES[n]])),
        cpuThrottling: THROTTLE,
        multiDraw: MULTIDRAW,
        repetitions: REPS,
        window: WINDOW,
        cache: "cold (a new browser for every run)",
        server: "vite preview of a production build, on localhost",
      },
      unavailable: {
        androidDevice: "no device listed by `adb devices`",
        gpuMemory: "WebGL gives no way to read it; object counts are given instead",
      },
      runs,
    },
    null,
    1,
  ),
);
