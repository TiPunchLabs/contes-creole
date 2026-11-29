// Renders the home page's still pictures (public/hero/) from the real tree scene, on the GPU, in a
// headed Chrome: the quiet show's first picture, as the hero's live stage draws it.
// Usage: pnpm build && pnpm exec vite preview --port 4199 --strictPort   (in another shell), then
//        [SITE=url] [QA_CHANNEL=chrome] node qa/hero-still.mjs
// Needs ImageMagick 7 (`magick`) with AVIF and WebP. Rerun after any change to the tree scene, its
// cards or the show's framing (`showCam`), then rebuild.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = new URL("../public/hero/", import.meta.url).pathname;
const GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"];
const env = {
  ...process.env,
  __EGL_VENDOR_LIBRARY_FILENAMES:
    process.env.QA_EGL_VENDOR ?? "/usr/share/glvnd/egl_vendor.d/10_nvidia.json",
};
/** One still per stage: the window that gives the stage its box, and the widths published. */
const STILLS = [
  { name: "tree-wide", viewport: { width: 1920, height: 1080 }, widths: [960, 1440, 1920] },
  { name: "tree-tall", viewport: { width: 1200, height: 1500 }, widths: [480, 800, 1200] },
];
/** Everything of the page that lies over the stage, and the picture under it. */
const BARE = `html { scrollbar-width: none !important; } .hero-top, .hero-cta, .hero-shelf { visibility: hidden !important; }
  .hero-scene::after { display: none !important; } .hero-still { opacity: 0 !important; }`;

mkdirSync(OUT, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "hero-still-"));
const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL ?? "chrome",
  headless: false,
  args: GPU,
  env,
});
try {
  for (const still of STILLS) {
    const ctx = await browser.newContext({ viewport: still.viewport, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => console.log("pageerror:", e.message));
    await p.goto(SITE, { waitUntil: "load" });
    await p.waitForSelector(".hero-stage.is-ready canvas", { timeout: 30000 });
    const renderer = await p.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
    });
    if (!/nvidia|amd|radeon|intel/i.test(renderer) || /swiftshader|llvmpipe/i.test(renderer))
      throw new Error(`not a GPU renderer: ${renderer}`);
    await p.addStyleTag({ content: BARE });
    // Without the scrollbar the stage takes its final box; the show still holds its first picture
    // (1.6 s from its reveal): time for a few frames at that size.
    await p.evaluate(() => window.dispatchEvent(new Event("resize")));
    await p.waitForTimeout(700);
    const png = join(work, `${still.name}.png`);
    const frame = p.locator(".hero-frame");
    const box = await frame.boundingBox();
    await frame.screenshot({ path: png });
    for (const width of still.widths) {
      const to = (format) => join(OUT, `${still.name}-${width}.${format}`);
      execFileSync("magick", [png, "-resize", `${width}x`, "-quality", "52", to("avif")]);
      execFileSync("magick", [png, "-resize", `${width}x`, "-quality", "80", to("webp")]);
    }
    console.log(
      JSON.stringify({ still: still.name, renderer, stage: [box.width, box.height], png }),
    );
    await ctx.close();
  }
} finally {
  await browser.close();
}
