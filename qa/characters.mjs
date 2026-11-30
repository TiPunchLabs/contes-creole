// Makes the pictures of Konpè Lapen and Konpè Zanba (qa/characters/pictures/) from their 3D
// models in the tree scene, through the QA viewer qa/characters/ (needs the `vite` dev server), on
// the GPU, in a headed Chrome. Transparent background; AVIF and WebP at three widths.
// It also writes qa/characters/site/character-pictures.ts (names and sizes).
// No page shows them since R4: they are kept out of the published site (see qa/characters/README.md).
// Usage: pnpm dev (in another shell), then
//        [SITE=http://localhost:5173/] [QA_CHANNEL=chrome] [KEEP=dir] node qa/characters.mjs
// Needs ImageMagick 7 (`magick`) with AVIF and WebP. Rerun after a change to the characters'
// models, materials or pose code (src/tree/scene/critters/), then rebuild.
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SITE = (process.env.SITE ?? "http://localhost:5173/").replace(/\/?$/, "/");
const OUT = new URL("./characters/pictures/", import.meta.url).pathname;
const GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"];
const env = {
  ...process.env,
  __EGL_VENDOR_LIBRARY_FILENAMES:
    process.env.QA_EGL_VENDOR ?? "/usr/share/glvnd/egl_vendor.d/10_nvidia.json",
};
/** The pictures: who, how he stands (see qa/characters/view.js), and the widths published. */
const WIDTHS = [240, 480, 720];
const POSES = [
  { name: "lapen-hello", who: "lapen", turn: 0.35, side: 0.3 },
  { name: "lapen-cheer", who: "lapen", turn: -0.3, side: -0.25, react: 0.5 },
  { name: "zanba-hello", who: "zanba", turn: -0.3, side: -0.42, rise: 0.12 },
  { name: "zanba-cheer", who: "zanba", turn: 0.4, side: 0.3, react: 0.5 },
];

const MANIFEST = new URL("./characters/site/character-pictures.ts", import.meta.url).pathname;
const sizes = {};
mkdirSync(OUT, { recursive: true });
const work = process.env.KEEP ?? mkdtempSync(join(tmpdir(), "characters-"));
mkdirSync(work, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL ?? "chrome",
  headless: false,
  args: GPU,
  env,
});
try {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 700 } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("pageerror:", e.message));
  await p.goto(`${SITE}qa/characters/index.html`, { waitUntil: "load" });
  await p.waitForFunction(() => window.__char, null, { timeout: 30000 });
  const renderer = await p.evaluate(() => window.__char.renderer());
  if (!/nvidia|amd|radeon|intel/i.test(renderer) || /swiftshader|llvmpipe/i.test(renderer))
    throw new Error(`not a GPU renderer: ${renderer}`);
  for (const { name, ...pose } of POSES) {
    const url = await p.evaluate((options) => window.__char.shot(options), pose);
    const raw = join(work, `${name}-raw.png`);
    const png = join(work, `${name}.png`);
    writeFileSync(raw, Buffer.from(url.split(",")[1], "base64"));
    // Cut to the character and his shadow, with a thin margin.
    execFileSync("magick", [raw, "-trim", "+repage", "-bordercolor", "none", "-border", "12", png]);
    const [w, h] = execFileSync("magick", ["identify", "-format", "%w %h", png])
      .toString()
      .split(" ")
      .map(Number);
    sizes[name] = { width: WIDTHS.at(-1), height: Math.round((h * WIDTHS.at(-1)) / w) };
    for (const width of WIDTHS) {
      const to = (format) => join(OUT, `${name}-${width}.${format}`);
      execFileSync("magick", [png, "-resize", `${width}x`, "-quality", "60", to("avif")]);
      execFileSync("magick", [png, "-resize", `${width}x`, "-quality", "82", to("webp")]);
    }
    console.log(JSON.stringify({ picture: name, renderer, png }));
  }
  writeFileSync(
    MANIFEST,
    `// Made by qa/characters.mjs: the pictures of qa/characters/pictures/ and their size at the largest width.\nexport const WIDTHS = ${JSON.stringify(WIDTHS)} as const;\n\nexport const PICTURES = ${JSON.stringify(sizes, null, 2)} as const;\n`,
  );
  execFileSync("pnpm", ["exec", "prettier", "--write", MANIFEST]);
} finally {
  await browser.close();
}
