// Renders each tale's first scene without its text or controls, for a landscape and a portrait
// window: the page its book opens on (`opening` in book.ts), then what the reader shows until the
// world is drawn. On the GPU, from the real worlds.
// Usage: pnpm build && pnpm exec vite preview --port 4199 --strictPort   (in another shell), then
//        [SITE=url] [ONLY=id,id] [QA_CHANNEL=chrome] node qa/openings.mjs
// Needs ImageMagick 7 (`magick`) with WebP. Rerun after a change to a tale's first page, then rebuild.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const TALES = (
  process.env.ONLY ?? "ti-kannot,mila,mila-calebassier,mila-nwel,marchande-vents"
).split(",");
const SHAPES = {
  wide: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, quality: 78 },
  tall: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, quality: 70 },
};
/** Everything that is not the scene. */
const HIDE = `.reading, .tk-sound, .nwel-sound, .vents-mist, .mila-story, .mila-ui, .mila-back, .mila-loader, .app-bubble, .app-veil {
  visibility: hidden !important; opacity: 0 !important; }
  .app-book { transform: none !important; }`;
/** Time the first page takes to settle: camera at rest, textures in. */
const SETTLE_MS = 9000;
/** Tales whose first page moves on from its first moment: the picture is that moment. */
const FROM_START = { "mila-calebassier": 350, "mila-nwel": 350, "marchande-vents": 1150 };

const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL,
  args: ["--use-gl=angle", "--use-angle=gl-egl", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const out = mkdtempSync(join(tmpdir(), "openings-"));

/** One tale in one shape: open it, wait for its world, take the picture. */
async function still(tale, shape) {
  const { viewport, deviceScaleFactor, quality } = SHAPES[shape];
  const page = await browser.newPage({ viewport, deviceScaleFactor });
  await page.route(/umami/, (route) => route.abort());
  await page.goto(`${SITE}lire/?conte=${tale}&lire=fr`);
  await page.waitForSelector(".app[data-book] .app-book canvas");
  await page.addStyleTag({ content: HIDE });
  await page.waitForSelector(".app-veil:not(.is-waiting)", { state: "attached", timeout: 60000 });
  await page.waitForTimeout(FROM_START[tale] ?? SETTLE_MS);
  const png = join(out, `${tale}-${shape}.png`);
  await page.screenshot({ path: png });
  await page.close();
  const folder = new URL(`../src/books/${tale}/opening/`, import.meta.url).pathname;
  mkdirSync(folder, { recursive: true });
  execFileSync("magick", [png, "-strip", "-quality", String(quality), `${folder}${shape}.webp`]);
  console.log(`${tale}/opening/${shape}.webp`);
}

// One at a time: a scene built beside another starts late, and its picture with it.
for (const tale of TALES) for (const shape of Object.keys(SHAPES)) await still(tale, shape);
await browser.close();
