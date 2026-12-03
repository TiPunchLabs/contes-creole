// Functional smoke (headless, GPU): the 3D pages still boot, the tale pages lead into the tree,
// the 404 page is styled. Usage: SITE=url OUT=dir node qa/out/smoke.mjs
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "qa/out/smoke";
mkdirSync(OUT, { recursive: true });
const GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"];
const env = { ...process.env, __EGL_VENDOR_LIBRARY_FILENAMES: "/usr/share/glvnd/egl_vendor.d/10_nvidia.json" };
const browser = await chromium.launch({ channel: process.env.QA_CHANNEL ?? "chrome", args: GPU, env });
let failed = 0;
const say = (ok, name, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name} — ${JSON.stringify(detail)}`);
};
/** Opens a path in a fresh desktop page; returns the page, its status and its errors. */
async function open(path) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  const res = await page.goto(SITE + path, { waitUntil: "load" });
  return { ctx, page, status: res.status(), errors };
}
try {
  {
    const { ctx, page, status, errors } = await open("arbre/");
    await page.waitForSelector(".loader", { state: "detached", timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const seen = await page.evaluate(() => ({
      canvases: document.querySelectorAll("canvas").length,
      loader: !!document.querySelector(".loader:not(.is-done)"),
      fallback: !!document.querySelector(".app-fallback"),
      renderer: (() => {
        const gl = document.createElement("canvas").getContext("webgl2");
        const ext = gl?.getExtension("WEBGL_debug_renderer_info");
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "?";
      })(),
    }));
    await page.screenshot({ path: `${OUT}/arbre.png` });
    say(status === 200 && seen.canvases > 0 && !seen.loader && !seen.fallback && !errors.length, "tree page boots", { status, ...seen, errors });
    await ctx.close();
  }
  for (const id of ["ti-kannot", "mila", "mila-calebassier"]) {
    const { ctx, page, status, errors } = await open(`contes/${id}/`);
    const h1 = await page.textContent("h1");
    await Promise.all([page.waitForURL(/\/arbre\/\?conte=/, { timeout: 20000 }), page.click('.tale-go a[lang="fr"]')]);
    await page.waitForTimeout(9000);
    const seen = await page.evaluate(() => ({
      url: location.pathname + location.search,
      canvases: document.querySelectorAll("canvas").length,
      fallback: !!document.querySelector(".app-fallback"),
      reading: document.querySelector(".reading-title")?.textContent ?? null,
      text: document.body.innerText.replace(/\s+/g, " ").slice(0, 120),
    }));
    await page.screenshot({ path: `${OUT}/read-${id}.png` });
    say(status === 200 && seen.canvases > 0 && !seen.fallback && !errors.length, `tale page ${id} leads into its book`, { status, h1, ...seen, errors });
    await ctx.close();
  }
  {
    const { ctx, page, status, errors } = await open("");
    await page.waitForSelector(".hero-stage-slot canvas", { timeout: 30000 }).catch(() => {});
    const canvases = await page.evaluate(() => document.querySelectorAll(".hero-stage-slot canvas").length);
    await page.screenshot({ path: `${OUT}/home.png` });
    say(status === 200 && canvases === 1 && !errors.length, "home: the live tree starts in the hero", { status, canvases, errors });
    await ctx.close();
  }
  {
    const { ctx, page, status, errors } = await open("nimporte/quoi/profond");
    const seen = await page.evaluate(() => ({
      h1: document.querySelector("h1")?.textContent,
      sheets: [...document.styleSheets].filter((s) => s.href).length,
      font: getComputedStyle(document.querySelector("h1")).fontFamily.split(",")[0],
      background: getComputedStyle(document.body).backgroundColor,
      robots: document.querySelector('meta[name="robots"]')?.content,
      icon: document.querySelector('link[rel="icon"]')?.href,
    }));
    await page.screenshot({ path: `${OUT}/404.png` });
    say(status === 404 && seen.h1 === "Page introuvable" && seen.sheets > 0 && /Bricolage/.test(seen.font) && seen.robots === "noindex" && !errors.length, "deep unknown path: 404 with the styled page", { status, ...seen, errors });
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
