// Screenshots of any page on the GPU (headless): one PNG per viewport.
// Usage: URL=http://localhost:4199/arbre/ OUT=dir NAME=arbre [VPS=desktop,mobile] [WAIT=ms] [FULL=1]
//        [SITE_LANG=gcf] node qa/shot.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const URL_ = process.env.URL ?? "http://localhost:4199/";
const OUT = (process.env.OUT ?? new URL("./out/shot/", import.meta.url).pathname).replace(
  /\/?$/,
  "/",
);
const NAME = process.env.NAME ?? "page";
const WAIT = Number(process.env.WAIT ?? 800);
mkdirSync(OUT, { recursive: true });
const GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"];
const env = {
  ...process.env,
  __EGL_VENDOR_LIBRARY_FILENAMES:
    process.env.QA_EGL_VENDOR ?? "/usr/share/glvnd/egl_vendor.d/10_nvidia.json",
};
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  },
};

const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL ?? "chrome",
  args: GPU,
  env,
});
try {
  for (const vp of (process.env.VPS ?? "desktop,mobile").split(",")) {
    const ctx = await browser.newContext(VIEWPORTS[vp]);
    if (process.env.SITE_LANG)
      await ctx.addInitScript(
        (lang) => localStorage.setItem("pyebwa:lang", lang),
        process.env.SITE_LANG,
      );
    const p = await ctx.newPage();
    p.on("pageerror", (e) => console.log("pageerror:", e.message));
    await p.goto(URL_, { waitUntil: "networkidle" });
    if (await p.locator(".loader").count())
      await p.waitForSelector(".loader", { state: "detached", timeout: 20000 });
    await p.waitForTimeout(WAIT);
    await p.screenshot({ path: `${OUT}${NAME}-${vp}.png`, fullPage: Boolean(process.env.FULL) });
    console.log(`${OUT}${NAME}-${vp}.png`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
