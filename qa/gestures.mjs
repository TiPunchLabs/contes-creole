// The garden tales: looks for jolts in everybody's gestures. Every page is played at 60
// pictures a second without drawing it; a hand, elbow, head or hip whose speed changes too much from
// one picture to the next is reported (needs `vite` dev). A drum stroke or a rattle is quick on
// purpose: LIMIT is above them.
// Usage: [SITE=http://127.0.0.1:5199/] [BOOK=mila-nwel] [PAGES=1,2] [LIMIT=0.9] [QA_CHANNEL=chrome] node qa/gestures.mjs
import { chromium } from "@playwright/test";

const SITE = (process.env.SITE ?? "http://127.0.0.1:5199/").replace(/\/?$/, "/");
const LIMIT = Number(process.env.LIMIT ?? 0.9);
const BOOK = process.env.BOOK ?? "mila-nwel";
const PAGES = (process.env.PAGES ?? "1,2,3,4,5,6,7,8,9,10,11,12").split(",").map(Number);
const browser = await chromium.launch({
  args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"],
  channel: process.env.QA_CHANNEL || undefined,
});
let jolts = 0;
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 300 } });
  await page.goto(`${SITE}qa/calebassier/index.html?book=${BOOK}`);
  await page.waitForFunction(() => window.__cal, null, { timeout: 30000 });
  await page.evaluate(() => window.__cal.ready.then((api) => void (window.__api = api)));
  for (const n of PAGES) {
    const found = await page.evaluate(
      ([index, limit]) => {
        const api = window.__api;
        api.seek(index, 0);
        const { seconds } = api.info();
        const worst = new Map();
        const past = [];
        for (let i = 0; i <= seconds * 60; i++) {
          past.push(api.trace(index, i / 60));
          if (past.length > 3) past.shift();
          if (past.length < 3) continue;
          for (const [name, parts] of Object.entries(past[2]))
            for (const [part, c] of Object.entries(parts)) {
              const [a, b] = [past[0][name]?.[part], past[1][name]?.[part]];
              if (!a || !b) continue;
              // Change of speed between two pictures, metres a second.
              const jolt = 60 * Math.hypot(...c.map((v, k) => v - 2 * b[k] + a[k]));
              const key = `${name} ${part}`;
              if (jolt > limit && jolt > (worst.get(key)?.[0] ?? 0))
                worst.set(key, [Number(jolt.toFixed(2)), Number((i / 60).toFixed(2))]);
            }
        }
        return [...worst].sort((x, y) => y[1][0] - x[1][0]);
      },
      [n - 1, LIMIT],
    );
    jolts += found.length;
    console.log(
      `p${String(n).padStart(2, "0")}`,
      found.map(([key, [jolt, t]]) => `${key} ${jolt} m/s at ${t}s`).join(" | ") || "ok",
    );
  }
} finally {
  await browser.close();
}
process.exitCode = jolts ? 1 : 0;
