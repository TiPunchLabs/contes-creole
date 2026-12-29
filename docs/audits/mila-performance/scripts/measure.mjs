// Cost of each page of « Mila et le lambi », measured from outside the app with the WebGL wrappers
// written for « La marchande mystérieuse ».
// Usage: SITE=http://localhost:4197/ OUT=file.json [PROFILES=phone,desktop] [REPS=1] [THROTTLE=4]
//        node docs/audits/mila-performance/scripts/measure.mjs
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { instrument } from "../../marchande-vents-performance/scripts/instrument.js";
import { PROFILES, CHROME_ARGS } from "../../marchande-vents-performance/scripts/profiles.mjs";

const SITE = (process.env.SITE ?? "http://localhost:4197/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "measures.json";
const NAMES = (process.env.PROFILES ?? "phone,desktop").split(",");
const REPS = Number(process.env.REPS ?? 1);
const THROTTLE = Number(process.env.THROTTLE ?? 1);
const PAGES = Number(process.env.PAGES ?? 12);

const median = (v) =>
  v.length ? Number([...v].sort((a, b) => a - b)[v.length >> 1].toFixed(2)) : null;
const sum = (o) => o.scene + o.shadow + o.post;

const runs = [];
let environment = null;
for (let rep = 1; rep <= REPS; rep++) {
  for (const name of NAMES) {
    const browser = await chromium.launch({ channel: "chrome", args: CHROME_ARGS });
    const page = await (await browser.newContext(PROFILES[name])).newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.addInitScript(instrument, { virtual: false });
    if (THROTTLE > 1) {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
    }
    await page.goto(`${SITE}lire/?conte=mila&lire=fr`);
    await page.waitForSelector(".mila-loader.is-gone", { state: "attached", timeout: 180000 });
    environment ??= await page.evaluate(() => window.__perf.environment());
    if (/swiftshader|llvmpipe/i.test(environment.renderer)) throw new Error("software renderer");

    const pages = [];
    for (let n = 1; n <= PAGES; n++) {
      if (n > 1) await page.locator(".mila-next").click();
      await page.waitForTimeout(12000);
      await page.evaluate(() => window.__perf.start());
      await page.waitForTimeout(3000);
      const frames = await page.evaluate(() => window.__perf.stop());
      const span = frames.at(-1).at - frames[0].at;
      const row = {
        page: n,
        quality: await page.evaluate(() => document.querySelector("canvas").dataset.quality),
        fps: Number((((frames.length - 1) * 1000) / span).toFixed(1)),
        cpuMs: median(frames.map((f) => f.cpu)),
        gpuMs: median(frames.map((f) => f.gpu).filter((v) => v !== null)),
        calls: median(frames.map((f) => sum(f.calls))),
        triangles: median(frames.map((f) => sum(f.tris))),
        memory: await page.evaluate(() => window.__perf.memory()),
      };
      pages.push(row);
      console.log(
        `${name} #${rep} p${n}: q${row.quality} fps ${row.fps} cpu ${row.cpuMs} gpu ${row.gpuMs} ` +
          `calls ${row.calls} tris ${row.triangles}`,
      );
    }
    runs.push({ profile: name, rep, errors, pages });
    await browser.close();
  }
}
writeFileSync(
  OUT,
  JSON.stringify(
    {
      schema: 1,
      tale: "mila",
      date: new Date().toISOString(),
      environment,
      conditions: {
        cpuThrottling: THROTTLE,
        repetitions: REPS,
        settleSeconds: 12,
        sampleSeconds: 3,
        server: "vite preview of a production build, on localhost",
      },
      unavailable: { androidDevice: "none: « phone » is an emulation on the desktop GPU" },
      runs,
    },
    null,
    1,
  ),
);
