// The garden tales in the viewer (needs `vite` dev): Mila's face stays inside the frame, twice a
// second, on every page she plays in, on phones (upright and lying) and a tablet.
// Usage: [SITE=http://127.0.0.1:5199/] [BOOKS=mila-nwel] [SCREENS=393x780] [QA_CHANNEL=chrome] node qa/mila-framing.mjs
import { chromium } from "@playwright/test";

const SITE = (process.env.SITE ?? "http://127.0.0.1:5199/").replace(/\/?$/, "/");
const BOOKS = (process.env.BOOKS ?? "mila-nwel,mila-calebassier").split(",");
const SCREENS = (process.env.SCREENS ?? "393x780,360x640,780x360,820x1180").split(",");
/** Smallest distance of the middle of her face to an edge, in shares of the screen. */
const EDGE = 0.06;

const browser = await chromium.launch({
  args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"],
  channel: process.env.QA_CHANNEL || undefined,
});
let failures = 0;

/** Prints the instants at which Mila is out of the frame, for one tale on one screen. */
async function check(book, screen) {
  const [width, height] = screen.split("x").map(Number);
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${SITE}qa/calebassier/index.html?book=${book}`);
  await page.waitForFunction(() => window.__cal, null, { timeout: 60000 });
  const { seen, out } = await page.evaluate(async (edge) => {
    const api = await window.__cal.ready;
    const probe = api.probe ?? api;
    // The lens takes the shape of the screen on the first frames.
    for (let i = 0; i < 5; i++) await new Promise((next) => requestAnimationFrame(next));
    const out = [];
    let seen = 0;
    for (let n = 0; n < 12; n++) {
      probe.trace(n, 0);
      const { seconds } = probe.info();
      for (let t = 0; t <= seconds; t += 0.5) {
        probe.trace(n, t);
        const face = probe.info().subjects.milaFace;
        if (!face) continue;
        seen++;
        const inside =
          face.front && face.x > edge && face.x < 1 - edge && face.y > edge && face.y < 1 - edge;
        if (!inside) out.push(`p${n + 1} ${t}s x ${face.x.toFixed(2)} y ${face.y.toFixed(2)}`);
      }
    }
    return { seen, out };
  }, EDGE);
  const ok = seen > 0 && !out.length;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${book} ${screen} (${seen} instants) ${out.join(" | ")}`);
  await page.close();
}

try {
  await Promise.all(BOOKS.flatMap((book) => SCREENS.map((screen) => check(book, screen))));
} finally {
  await browser.close();
}
process.exitCode = failures ? 1 : 0;
