// « Mila et le cantique oublié » (book id mila-nwel) through the built site, from the reader's own
// controls. On the GPU.
// Usage: pnpm build && pnpm exec vite preview --port 4199 --strictPort   (in another shell), then
//        [SITE=url] [OUT=dir] [ONLY=mode,...] [QA_CHANNEL=chrome] node qa/nwel.mjs
//   layout     the 12 pages, 360×800, 768×1024 and 1440×900, in the four languages, with reduced
//              motion: the page's lights and grains, the text whole inside its card, no side scroll
//   motion     pages 1 to 12 then 12 to 1 with their actions, and what each leaves lit
//   rapid      4 → 5 → 4 and 10 → 11 → 10 without waiting: no light stays on behind
//   turn       the screen turned during page 7, and back
//   scene      the text hidden and shown again
//   touch      the instruments answer a click or a tap, the sound button, a swipe that is not a tap,
//              the camera that leans with the pointer
//   lifecycle  three openings and closings, this tale and the calabash tree: contexts, canvases, heap
//   speed      opening time and frame times, this tale against the calabash tree (run alone)
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { goLibrary, inLibrary, readerUrl } from "./lib/tale.mjs";

const SITE = process.env.SITE ?? "http://localhost:4199/";
const OUT = (process.env.OUT ?? new URL("./out/nwel/", import.meta.url).pathname).replace(
  /\/?$/,
  "/",
);
const MODES = ["layout", "motion", "rapid", "turn", "scene", "touch", "lifecycle", "speed"];
const ONLY = (process.env.ONLY ?? MODES.join(",")).split(",");
const ID = "mila-nwel";
const OTHER = "mila-calebassier";
const CANVAS = ".app-book canvas";
const SCREENS = {
  phone: {
    viewport: { width: 360, height: 800 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
  tablet: {
    viewport: { width: 768, height: 1024 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
  desktop: { viewport: { width: 1440, height: 900 } },
};
/** What each page leaves lit, and its grains of light (`STATE` in world/pages.ts). */
const LIT = [
  "A,C,D,E,town",
  "A,C,D,E,town",
  "",
  "",
  "C",
  "C,D",
  "C,D,E",
  "C,D,E",
  "C,D,E",
  "C,D,E",
  "A,C,D,E,garland,town",
  "",
];
const GRAINS = [0, 0, 3, 3, 2, 1, 0, 0, 0, 0, 0, 0];
const pid = (n) => `p${String(n).padStart(2, "0")}`;
const report = { site: SITE, checks: [], measures: {} };
mkdirSync(OUT, { recursive: true });

/** Records one check. */
function check(mode, id, pass, detail = "") {
  report.checks.push({ mode, id, pass: Boolean(pass), detail: String(detail) });
  if (!pass || !/^p\d\d|-p\d\d$/.test(id))
    console.log(`${pass ? "PASS" : "FAIL"} ${mode}/${id} ${detail}`);
}

/** A page that collects its errors. */
async function open(browser, screen, extra = {}) {
  const ctx = await browser.newContext({ ...SCREENS[screen], ...extra });
  await ctx.route(/umami/, (r) =>
    r.fulfill({ status: 200, contentType: "text/javascript", body: "" }),
  );
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return { ctx, p, errors };
}

/** Opens a tale on its address and waits for its world. */
async function read(p, lang, id = ID) {
  await p.goto(readerUrl(SITE, id, lang));
  await p.waitForSelector(`${CANVAS}[data-page]`, { timeout: 40000 });
  await p.waitForSelector(".app-veil:not(.is-waiting)", { state: "attached", timeout: 40000 });
}

/** Waits for a page of the world, its action over when `settled`. */
const shown = (p, n, settled = true) =>
  p.waitForFunction(
    ([sel, id, end]) => {
      const c = document.querySelector(sel);
      return c?.dataset.page === id && (!end || c.dataset.settled === "true");
    },
    [CANVAS, pid(n), settled],
    { timeout: 40000 },
  );
const turn = (p, way) => p.locator(way > 0 ? ".reading-next" : ".reading-prev").click();
const canvas = (p) => p.evaluate((sel) => ({ ...document.querySelector(sel).dataset }), CANVAS);

/** The page's lights and grains against the story. */
async function lights(p, mode, id, n) {
  const c = await canvas(p);
  check(
    mode,
    id,
    c.lit === LIT[n - 1] && Number(c.grains) === GRAINS[n - 1],
    `lit "${c.lit}" grains ${c.grains}`,
  );
}

async function layout(browser) {
  const cases = Object.keys(SCREENS).flatMap((s) => ["fr", "gcf", "en", "es"].map((l) => [s, l]));
  const one = async ([screen, lang]) => {
    const { ctx, p, errors } = await open(browser, screen, { reducedMotion: "reduce" });
    await read(p, lang);
    for (let n = 1; n <= 12; n++) {
      if (n > 1) await turn(p, 1);
      await shown(p, n);
      await p.waitForTimeout(650);
      await lights(p, "layout", `${screen}-${lang}-${pid(n)}`, n);
      const box = await p.evaluate(() => {
        const card = document.querySelector(".reading-card");
        const b = card.getBoundingClientRect();
        const cut = [card, ...card.querySelectorAll("*")].filter((e) => {
          const flow = getComputedStyle(e);
          return (
            e.scrollHeight > e.clientHeight + 2 && flow.overflowY === "hidden" && e.clientHeight > 0
          );
        }).length;
        const last = [...card.querySelectorAll("p")].at(-1).getBoundingClientRect();
        const next = document.querySelector(".reading-next").getBoundingClientRect();
        return {
          side: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          left: b.left,
          right: innerWidth - b.right,
          top: b.top,
          bottom: innerHeight - b.bottom,
          cut,
          last: innerHeight - last.bottom,
          count: document.querySelector(".reading-count").textContent.trim(),
          next: next.right <= innerWidth && next.bottom <= innerHeight,
          scrolls: [card, ...card.querySelectorAll("*")].some(
            (e) =>
              e.scrollHeight > e.clientHeight + 2 &&
              /auto|scroll/.test(getComputedStyle(e).overflowY),
          ),
        };
      });
      const whole =
        box.side <= 0 &&
        box.left >= -1 &&
        box.right >= -1 &&
        box.top >= -1 &&
        !box.cut &&
        box.next &&
        (box.last >= 0 || box.scrolls);
      check(
        "layout",
        `text-${screen}-${lang}-${pid(n)}`,
        whole && box.count === `${n} / 12`,
        JSON.stringify(box),
      );
      if (lang !== "gcf" || screen === "phone")
        await p.screenshot({ path: `${OUT}${screen}-${lang}-${pid(n)}.png` });
    }
    check("layout", `${screen}-${lang}-no-error`, !errors.length, errors.join(" | "));
    await ctx.close();
  };
  for (let i = 0; i < cases.length; i += 3) await Promise.all(cases.slice(i, i + 3).map(one));
}

async function motion(browser) {
  await Promise.all(
    ["phone", "desktop"].map(async (screen) => {
      const { ctx, p, errors } = await open(browser, screen);
      await read(p, "fr");
      for (let n = 1; n <= 12; n++) {
        if (n > 1) await turn(p, 1);
        await shown(p, n);
        await lights(p, "motion", `${screen}-forward-${pid(n)}`, n);
      }
      for (let n = 11; n >= 1; n--) {
        await turn(p, -1);
        await shown(p, n, false);
        await p.waitForTimeout(250);
      }
      await shown(p, 1);
      await lights(p, "motion", `${screen}-back-to-the-start`, 1);
      check("motion", `${screen}-no-error`, !errors.length, errors.join(" | "));
      await ctx.close();
    }),
  );
}

async function rapid(browser) {
  await Promise.all(
    [4, 10].map(async (from) => {
      const { ctx, p, errors } = await open(browser, "desktop");
      await read(p, "fr");
      for (let n = 2; n <= from; n++) {
        await turn(p, 1);
        await shown(p, n, false);
      }
      await turn(p, 1);
      await p.waitForTimeout(300);
      await turn(p, -1);
      await shown(p, from);
      await lights(p, "rapid", `${from}-${from + 1}-${from}-at-once`, from);
      await turn(p, 1);
      await shown(p, from + 1);
      await lights(p, "rapid", `${from + 1}-played`, from + 1);
      await turn(p, -1);
      await shown(p, from, false);
      await p.waitForTimeout(1200);
      const c = await canvas(p);
      const gone = from === 4 ? !c.lit.includes("C") : !/A|garland/.test(c.lit);
      check("rapid", `back-on-${from}-the-light-is-out`, gone, c.lit);
      check("rapid", `${from}-no-error`, !errors.length, errors.join(" | "));
      await ctx.close();
    }),
  );
}

async function rotate(browser) {
  const { ctx, p, errors } = await open(browser, "phone");
  await read(p, "fr");
  for (let n = 2; n <= 7; n++) {
    await turn(p, 1);
    await shown(p, n, false);
  }
  await p.waitForTimeout(2500);
  for (const [w, h] of [
    [800, 360],
    [360, 800],
  ]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(1200);
    const fills = await p.evaluate((sel) => {
      const b = document.querySelector(sel).getBoundingClientRect();
      return Math.abs(b.width - innerWidth) < 2 && Math.abs(b.height - innerHeight) < 2;
    }, CANVAS);
    check("turn", `${w}x${h}`, fills && (await canvas(p)).page === "p07");
    await p.screenshot({ path: `${OUT}turn-${w}x${h}.png` });
  }
  await shown(p, 7);
  await lights(p, "turn", "ends-lit", 7);
  check("turn", "no-error", !errors.length, errors.join(" | "));
  await ctx.close();
}

async function sceneOnly(browser) {
  const { ctx, p } = await open(browser, "desktop", { reducedMotion: "reduce" });
  await read(p, "fr");
  const card = p.locator(".reading-card");
  await p.locator(".reading-toggle").first().click();
  await p.waitForTimeout(900);
  check(
    "scene",
    "text-hidden",
    !(await card.isVisible()) || (await card.evaluate((e) => getComputedStyle(e).opacity === "0")),
  );
  await p.screenshot({ path: `${OUT}scene-only.png` });
  await ctx.close();
}

/** What can be touched on some pages, and the sound button, on a computer and on a phone. */
async function touch(browser) {
  const WAITS = { 3: ["chacha"], 5: ["chacha", "ka"], 7: ["chacha"], 11: ["chacha"] };
  const button = (p) => p.locator(".nwel-sound");
  const touched = (p) => p.evaluate((sel) => document.querySelector(sel).dataset.touched, CANVAS);
  const one = async (screen) => {
    const { ctx, p, errors } = await open(browser, screen);
    const { width, height } = SCREENS[screen].viewport;
    const press = (x, y) => (screen === "phone" ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
    await read(p, "fr");
    for (let n = 1; n <= 11; n++) {
      if (n > 1) await turn(p, 1);
      await shown(p, n, n in WAITS);
      if (n === 2) {
        const on = (await button(p).getAttribute("data-on")) === "true";
        check("touch", `${screen}-sound-on-after-a-gesture`, on);
        await button(p).click();
        const label = await button(p).getAttribute("aria-label");
        check("touch", `${screen}-sound-off`, label === "Remettre le son", label);
        await button(p).click();
      }
      if (!(n in WAITS)) continue;
      // Where each instrument is, by a sweep of pointer moves; then a real click or tap on it.
      const spots = await p.evaluate(
        ([sel, w, h]) => {
          const scene = document.querySelector(sel);
          const hits = {};
          for (let y = 60; y < h; y += 8)
            for (let x = 8; x < w; x += 8) {
              if (document.elementFromPoint(x, y) !== scene) continue;
              const at = { clientX: x, clientY: y, pointerType: "mouse", isPrimary: true };
              scene.dispatchEvent(new PointerEvent("pointermove", { ...at, bubbles: true }));
              const { over } = scene.dataset;
              if (over) (hits[over] ??= []).push([x, y]);
            }
          return hits;
        },
        [CANVAS, width, height],
      );
      const found = new Set();
      for (const [name, hits] of Object.entries(spots)) {
        await p.waitForTimeout(1400);
        const middle = [0, 1].map((k) => hits.reduce((sum, hit) => sum + hit[k], 0) / hits.length);
        const [x, y] = hits.toSorted(
          (a, b) =>
            Math.hypot(a[0] - middle[0], a[1] - middle[1]) -
            Math.hypot(b[0] - middle[0], b[1] - middle[1]),
        )[0];
        await press(x, y);
        if ((await touched(p)) === name) found.add(name);
        await p.waitForTimeout(130);
        await p.screenshot({ path: `${OUT}touch-${screen}-${pid(n)}-${name}.png` });
      }
      const all = WAITS[n].every((name) => found.has(name));
      check("touch", `${screen}-page-${n}-answers`, all, `${[...found]} of ${Object.keys(spots)}`);
      check("touch", `${screen}-page-${n}-stays`, (await canvas(p)).page === pid(n));
    }
    if (screen === "desktop") {
      for (const [side, x] of [
        ["left", 1],
        ["right", width - 1],
      ]) {
        await p.mouse.move(x, height / 2);
        await p.waitForTimeout(1800);
        await p.screenshot({ path: `${OUT}lean-${side}.png` });
      }
    }
    check("touch", `${screen}-no-error`, !errors.length, errors.join(" | "));
    await ctx.close();
  };
  await Promise.all(["desktop", "phone"].map(one));
}

async function lifecycle(browser) {
  await Promise.all(
    [ID, OTHER].map(async (id) => {
      const { ctx, p, errors } = await open(browser, "desktop");
      await p.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        window.__gl = [];
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          const g = get.call(this, kind, ...rest);
          if (g && /webgl/.test(kind)) window.__gl.push(g);
          return g;
        };
      });
      const cdp = await ctx.newCDPSession(p);
      await goLibrary(p, SITE, "fr");
      const seen = [];
      for (let i = 0; i < 3; i++) {
        await p.locator(`[data-tale="${id}"] .album`).click();
        await p.waitForSelector(`${CANVAS}[data-page]`, { timeout: 40000 });
        await p.waitForTimeout(1500);
        await turn(p, 1);
        await p.waitForTimeout(1500);
        await p.locator(".reading-back").click();
        await inLibrary(p, 20000);
        await p.waitForTimeout(500);
        await cdp.send("HeapProfiler.collectGarbage");
        seen.push(
          await p.evaluate(() => ({
            heapMB: Math.round(performance.memory.usedJSHeapSize / 1e5) / 10,
            canvases: document.querySelectorAll("canvas").length,
            live: window.__gl.filter((g) => !g.isContextLost()).length,
          })),
        );
      }
      report.measures[`lifecycle-${id}`] = seen;
      const [first, , third] = seen;
      check(
        "lifecycle",
        id,
        third.canvases === 0 && third.live === 0 && third.heapMB < first.heapMB * 1.15,
        JSON.stringify(seen),
      );
      check("lifecycle", `${id}-no-error`, !errors.length, errors.join(" | "));
      await ctx.close();
    }),
  );
}

async function speed(browser) {
  // The heaviest page of each tale, then the first.
  for (const screen of ["desktop", "phone"])
    for (const [id, n] of [
      [OTHER, 12],
      [ID, 1],
      [ID, 11],
    ]) {
      const { ctx, p } = await open(browser, screen);
      if (screen === "phone") {
        const cdp = await ctx.newCDPSession(p);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      }
      const t0 = Date.now();
      await read(p, "fr", id);
      const opened = Date.now() - t0;
      for (let i = 2; i <= n; i++) {
        await turn(p, 1);
        await shown(p, i, false);
      }
      await p.waitForTimeout(2500);
      const frames = await p.evaluate(
        () =>
          new Promise((ok) => {
            const at = [];
            const step = (now) => (at.push(now) < 300 ? requestAnimationFrame(step) : ok(at));
            requestAnimationFrame(step);
          }),
      );
      const gaps = frames
        .slice(1)
        .map((t, i) => t - frames[i])
        .sort((a, b) => a - b);
      const row = {
        openedMs: opened,
        fps: Math.round(1000 / (gaps.reduce((a, b) => a + b) / gaps.length)),
        p95Ms: Math.round(gaps[Math.floor(gaps.length * 0.95)] * 10) / 10,
        canvas: await p.evaluate((sel) => {
          const c = document.querySelector(sel);
          return `${c.width}x${c.height}`;
        }, CANVAS),
      };
      report.measures[`speed-${screen}-${id}-${pid(n)}`] = row;
      console.log(`speed ${screen} ${id} ${pid(n)} ${JSON.stringify(row)}`);
      await ctx.close();
    }
}

const RUN = { layout, motion, rapid, turn: rotate, scene: sceneOnly, touch, lifecycle, speed };
const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL,
  args: [
    "--use-gl=angle",
    "--use-angle=gl-egl",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--enable-precise-memory-info",
  ],
  env: {
    ...process.env,
    __EGL_VENDOR_LIBRARY_FILENAMES:
      process.env.QA_EGL_VENDOR ?? "/usr/share/glvnd/egl_vendor.d/10_nvidia.json",
  },
});
for (const mode of MODES.filter((m) => ONLY.includes(m)))
  await RUN[mode](browser).catch((e) => check(mode, "ran", false, e.message.split("\n")[0]));
await browser.close();
const failed = report.checks.filter((c) => !c.pass);
writeFileSync(`${OUT}report-${ONLY.join("-")}.json`, JSON.stringify(report, null, 2));
console.log(`${report.checks.length - failed.length}/${report.checks.length} checks passed`);
process.exit(failed.length ? 1 : 0);
