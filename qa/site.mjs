// Site pages around the tree (home, sections, the tree page's bar), on the GPU: what loads on the
// home, routes on direct access and browser back, the global language, the hero's depth effect,
// keyboard path, touch targets, the mobile menu, links into the tree and the release on leaving.
// Usage: [SITE=url] [OUT=dir] [QA_CHANNEL=chrome] node qa/site.mjs   (SITE: site root, `pnpm preview`)
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = (process.env.OUT ?? new URL("./out/site/", import.meta.url).pathname).replace(
  /\/?$/,
  "/",
);
mkdirSync(OUT, { recursive: true });
const GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"];
const GPU_ENV = {
  ...process.env,
  __EGL_VENDOR_LIBRARY_FILENAMES:
    process.env.QA_EGL_VENDOR ?? "/usr/share/glvnd/egl_vendor.d/10_nvidia.json",
};
const DESKTOP = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 };
const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const PAGES = ["", "contes/", "lexique/", "a-propos/"];
const results = { site: SITE, renderer: "", checks: [], notes: {} };

/** Records one check; `pass` false fails the run. */
function check(name, pass, detail = "") {
  results.checks.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

/** A fresh page with its console and page errors collected. */
async function open(browser, options, path, extra = {}) {
  const ctx = await browser.newContext({ ...options, ...extra });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  // A failed request is reported with its URL (below); its console line names no resource.
  p.on(
    "console",
    (m) =>
      m.type() === "error" &&
      !m.text().startsWith("Failed to load resource") &&
      errors.push("console: " + m.text()),
  );
  // The site ships no favicon: the browser's own request for it is not the page's.
  p.on(
    "response",
    (r) =>
      r.status() >= 400 &&
      !r.url().endsWith("/favicon.ico") &&
      errors.push(`${r.status()} ${r.url()}`),
  );
  const requests = [];
  p.on("request", (r) => requests.push(r.url()));
  if (path !== null) await p.goto(SITE + path, { waitUntil: "networkidle" });
  return { ctx, p, errors, requests };
}

/** Waits until the tree page's loader has gone and the scene has drawn. */
async function treeReady(p) {
  await p.waitForSelector(".loader", { state: "detached", timeout: 30000 });
  await p.waitForTimeout(800);
}

const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL ?? "chrome",
  args: GPU,
  env: GPU_ENV,
});
try {
  // AC1 — the home loads neither Three.js nor any model or texture.
  {
    const { ctx, p, errors, requests } = await open(browser, DESKTOP, "");
    await p.mouse.move(700, 400);
    await p.waitForTimeout(500);
    const own = requests.filter((u) => u.startsWith(SITE)).map((u) => u.slice(SITE.length - 1));
    const scripts = own.filter((u) => u.endsWith(".js"));
    let three = [];
    for (const u of scripts) {
      const body = await (await ctx.request.get(SITE + u.slice(1))).text();
      if (/WebGLRenderer|THREE\.|three\.module/.test(body)) three.push(u);
    }
    const heavy = own.filter((u) => /\.(glb|gltf|ktx2|hdr|webp|png|jpe?g|bin)(\?|$)/.test(u));
    results.notes.homeRequests = own;
    check("home: no Three.js script", three.length === 0, three.join(", "));
    check("home: no model, texture or image request", heavy.length === 0, heavy.join(", "));
    check("home: no canvas", (await p.locator("canvas").count()) === 0);
    check("home: no console error", errors.length === 0, errors.join(" | "));
    const fonts = await p.evaluate(() => [
      ...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family)),
    ]);
    check("home: at most two font families loaded", fonts.length <= 2, fonts.join(", "));
    await ctx.close();
  }

  // AC3 — direct access and reload of every route, without and with the closing slash; back.
  {
    const { ctx, p } = await open(browser, DESKTOP, null);
    for (const path of ["arbre", "contes", "lexique", "a-propos", "contes-des-classes"]) {
      for (const url of [path, `${path}/`]) {
        const response = await p.goto(SITE + url);
        const first = await p.locator("h1").first().textContent();
        await p.reload();
        const again = await p.locator("h1").first().textContent();
        check(
          `route /${url}: direct access and reload`,
          response?.status() === 200 &&
            first === again &&
            new URL(p.url()).pathname === `/${path}/`,
          `${response?.status()} ${new URL(p.url()).pathname} h1="${first?.trim()}"`,
        );
      }
    }
    await p.goto(SITE);
    await p.click('.hero-cta a[href="/contes/"]');
    await p.waitForURL("**/contes/");
    await p.click(".library-stroll");
    await p.waitForURL("**/arbre/");
    await treeReady(p);
    await p.goBack();
    check("back from the tree returns to the library", new URL(p.url()).pathname === "/contes/");
    await p.goBack();
    check("back from the library returns to the home", new URL(p.url()).pathname === "/");
    await ctx.close();
  }

  // AC6 — the language is global, stored, and on <html lang>.
  {
    const { ctx, p } = await open(browser, DESKTOP, "");
    check("language: French by default", (await p.getAttribute("html", "lang")) === "fr");
    await p.click('.site-nav [data-lang="gcf"]');
    const stored = await p.evaluate(() => localStorage.getItem("pyebwa:lang"));
    check("language: stored", stored === "gcf", stored);
    check("language: <html lang=gcf>", (await p.getAttribute("html", "lang")) === "gcf");
    check(
      "language: home labels in Kréyòl",
      (await p.locator(".hero-cta a").first().textContent())?.includes("Dékouvè"),
    );
    for (const path of ["contes/", "lexique/", "a-propos/"]) {
      await p.goto(SITE + path);
      const pressed = await p.getAttribute('.site-nav [data-lang="gcf"]', "aria-pressed");
      check(
        `language: kept on /${path}`,
        (await p.getAttribute("html", "lang")) === "gcf" && pressed === "true",
      );
    }
    await p.goto(SITE + "arbre/");
    await treeReady(p);
    check(
      "language: kept on the tree page, bar in Kréyòl",
      (await p.getAttribute("html", "lang")) === "gcf" &&
        (await p.locator(".tree-bar-home").textContent())?.trim() === "Lakèy",
    );
    await p.click('.tree-bar [data-lang="fr"]');
    check(
      "language: changed from the tree page's bar",
      (await p.getAttribute("html", "lang")) === "fr" &&
        (await p.locator(".tree-bar-home").textContent())?.trim() === "Accueil",
    );
    // Back to a page left in another language: it follows the choice, restored from the cache or not.
    await p.addInitScript(() =>
      addEventListener("pageshow", (e) => e.persisted && sessionStorage.setItem("qa:bfcache", "1")),
    );
    await p.goto(SITE);
    await p.click('.site-menu a[href="/contes/"]');
    await p.waitForURL("**/contes/");
    await p.click('.site-nav [data-lang="gcf"]');
    await p.goBack();
    await p.waitForTimeout(300);
    results.notes.backFromCache =
      (await p.evaluate(() => sessionStorage.getItem("qa:bfcache"))) === "1";
    check(
      "language: Back to the home after choosing Kréyòl on the library shows it in Kréyòl",
      new URL(p.url()).pathname === "/" &&
        (await p.getAttribute("html", "lang")) === "gcf" &&
        (await p.locator(".hero-cta a").first().textContent())?.includes("Dékouvè") &&
        (await p.getAttribute('.site-nav [data-lang="gcf"]', "aria-pressed")) === "true",
      `restored from the back/forward cache: ${results.notes.backFromCache}`,
    );
    await p.click('.site-nav [data-lang="fr"]');
    await p.goto(SITE);
    check("language: back in French on the home", (await p.getAttribute("html", "lang")) === "fr");
    await ctx.close();
  }

  // AC7 — the depth effect: on with a mouse, off under reduced motion and on touch screens.
  {
    const moved = async (p) => {
      await p.mouse.move(1300, 700);
      await p.waitForTimeout(900);
      return p.evaluate(() =>
        [...document.querySelectorAll(".hero-layer")].map((l) => getComputedStyle(l).transform),
      );
    };
    const mouse = await open(browser, DESKTOP, "");
    const on = await moved(mouse.p);
    check(
      "depth effect: planes slide under the mouse",
      on.every((t) => t !== "none"),
      on[4],
    );
    await mouse.ctx.close();
    const calm = await open(browser, DESKTOP, "", { reducedMotion: "reduce" });
    const off = await moved(calm.p);
    check(
      "depth effect: off under prefers-reduced-motion",
      off.every((t) => t === "none"),
    );
    await calm.ctx.close();
    const touch = await open(browser, { ...DESKTOP, hasTouch: true, isMobile: true }, "");
    const still = await moved(touch.p);
    check(
      "depth effect: off on a touch screen",
      still.every((t) => t === "none"),
    );
    await touch.ctx.close();
  }

  // AC9 — keyboard path, visible focus, touch targets, mobile menu.
  for (const path of PAGES) {
    const { ctx, p } = await open(browser, DESKTOP, path);
    const expected = await p.evaluate(
      () =>
        [...document.querySelectorAll("a[href], button, input")].filter(
          (el) => el.getClientRects().length > 0 || el.classList.contains("site-skip"),
        ).length,
    );
    const seen = [];
    let unseen = 0;
    for (let i = 0; i < expected; i += 1) {
      await p.keyboard.press("Tab");
      const info = await p.evaluate(() => {
        const el = document.activeElement;
        const style = getComputedStyle(el);
        return {
          name: (el.getAttribute("aria-label") || el.textContent || el.id).trim().slice(0, 40),
          ring: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
          body: el === document.body,
        };
      });
      if (info.body) break;
      seen.push(info.name);
      if (!info.ring) unseen += 1;
    }
    results.notes[`keyboard /${path}`] = seen;
    check(
      `keyboard /${path}: every control is reached by Tab, in order`,
      seen.length === expected,
      `${seen.length}/${expected}`,
    );
    check(`keyboard /${path}: each focused control shows an outline`, unseen === 0, unseen);
    await ctx.close();

    const phone = await open(browser, PHONE, path);
    const small = await phone.p.evaluate(() =>
      [...document.querySelectorAll("a[href], button, input")]
        .filter((el) => el.getClientRects().length > 0)
        .map((el) => ({ r: el.getBoundingClientRect(), t: el.textContent.trim().slice(0, 30) }))
        .filter(({ r }) => r.height < 44)
        .map(({ r, t }) => `${t} ${Math.round(r.height)}px`),
    );
    check(
      `phone /${path}: touch targets at least 44 px high`,
      small.length === 0,
      small.join(", "),
    );
    const overflow = await phone.p.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    check(`phone /${path}: no horizontal scroll`, !overflow);
    await phone.ctx.close();
  }
  {
    const { ctx, p } = await open(browser, PHONE, "");
    const toggle = p.locator(".site-menu-toggle");
    const box = await toggle.boundingBox();
    check("phone menu: 48 px round button", box?.width === 48 && box?.height === 48);
    check(
      "phone menu: closed, labelled 'Ouvrir le menu'",
      (await toggle.getAttribute("aria-expanded")) === "false" &&
        (await toggle.getAttribute("aria-label")) === "Ouvrir le menu" &&
        !(await p.locator("#site-menu").isVisible()),
    );
    await toggle.tap();
    check(
      "phone menu: open, labelled 'Fermer le menu', four sections and the language",
      (await toggle.getAttribute("aria-expanded")) === "true" &&
        (await toggle.getAttribute("aria-label")) === "Fermer le menu" &&
        (await p.locator("#site-menu > a").count()) === 4 &&
        (await p.locator("#site-menu .site-lang").isVisible()),
    );
    await p.screenshot({ path: `${OUT}home-phone-menu.png` });
    await p.keyboard.press("Escape");
    check("phone menu: Escape closes it", (await toggle.getAttribute("aria-expanded")) === "false");
    await ctx.close();
  }

  // Library: search and reading language.
  {
    const { ctx, p } = await open(browser, DESKTOP, "contes/");
    await p.fill("#recherche-conte", "mila");
    check(
      "library: search keeps the two Mila tales",
      (await p.locator(".tale-card:visible").count()) === 2,
    );
    await p.fill("#recherche-conte", "zzz");
    check("library: says when nothing matches", await p.locator(".library-empty").isVisible());
    await p.fill("#recherche-conte", "");
    await p.click('[data-reading="gcf"]');
    const read = p.locator(".tale-read").first();
    check(
      "library: Kréyòl reading language relabels and retargets the button",
      (await read.textContent()) === "Li kont-la" &&
        (await read.getAttribute("href")) === "/arbre/?conte=ti-kannot&lire=gcf",
    );
    await ctx.close();
  }

  // AC2 — the tree page: bar, tale links, reading link, way back, release on leaving.
  {
    const { ctx, p, errors } = await open(browser, DESKTOP, "arbre/?lite=0");
    await treeReady(p);
    results.renderer = await p.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      const ext = gl?.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
    });
    check(
      "tree: GPU renderer (not SwiftShader)",
      !/swiftshader|llvmpipe/i.test(results.renderer),
      results.renderer,
    );
    check(
      "tree: title block, shelf and scene as before",
      (await p.locator(".tree-intro-title").textContent()) === "Pyébwa a Konesans" &&
        (await p.locator(".tree-shelf-book").count()) === 4 &&
        (await p.locator(".app-tree canvas").count()) === 1,
    );
    check(
      "tree: bar leads home and to the list",
      (await p.getAttribute(".tree-bar-home", "href")) === "/" &&
        (await p.getAttribute(".tree-bar-links a:nth-child(2)", "href")) === "/contes/",
    );
    // A press on the scene under the bar's empty middle still reaches the tree (pointer passes).
    const through = await p.evaluate(
      () => document.elementFromPoint(720, 38)?.closest(".tree-bar") === null,
    );
    check("tree: the bar lets the scene take the pointer between its controls", through);
    await p.screenshot({ path: `${OUT}arbre-desktop.png` });
    // The wheel climbs the tree even with the pointer resting on the bar, then comes back down.
    await p.hover(".tree-bar-home");
    for (let i = 0; i < 6; i += 1) await p.mouse.wheel(0, 300);
    await p.waitForTimeout(1500);
    const climbed = await p.evaluate(() =>
      Number(document.querySelector(".tree-intro").style.opacity),
    );
    check("tree: the wheel climbs with the pointer over the bar", climbed < 0.5, climbed);
    for (let i = 0; i < 12; i += 1) await p.mouse.wheel(0, -300);
    await p.waitForTimeout(1500);
    // Shelf: first press brings the camera, second opens the tale; Escape comes back.
    const shelf = p.locator(".tree-shelf-book").nth(1);
    await shelf.click();
    await p.waitForTimeout(2500);
    check(
      "tree: a shelf press brings the camera to the tale",
      await shelf.evaluate((b) => b.classList.contains("is-near")),
    );
    await shelf.click();
    await p.waitForSelector(".app[data-book='mila']", { timeout: 30000 });
    await p.waitForTimeout(2500);
    check(
      "tree: second press dives into the tale; the bar steps aside",
      !(await p.locator(".tree-bar").isVisible()),
    );
    await p.keyboard.press("Escape");
    await p.waitForSelector(".app:not([data-book])", { timeout: 15000 });
    await p.waitForTimeout(2000);
    check("tree: back on the tree, bar shown again", await p.locator(".tree-bar").isVisible());
    check("tree: no console error", errors.length === 0, errors.join(" | "));
    // Leaving: the render loop stops and the WebGL context is released.
    const released = await p.evaluate(async () => {
      const canvas = document.querySelector(".app-tree canvas");
      const gl = canvas.getContext("webgl2");
      let frames = 0;
      const real = window.requestAnimationFrame;
      window.dispatchEvent(new PageTransitionEvent("pagehide"));
      window.requestAnimationFrame = (cb) => {
        frames += 1;
        return real(cb);
      };
      await new Promise((r) => setTimeout(r, 600));
      window.requestAnimationFrame = real;
      return { lost: gl.isContextLost(), attached: canvas.isConnected, frames };
    });
    check(
      "tree: leaving stops the loop and releases WebGL",
      released.lost && !released.attached && released.frames === 0,
      JSON.stringify(released),
    );
    await ctx.close();
  }
  {
    const { ctx, p } = await open(browser, DESKTOP, "arbre/?conte=mila-calebassier");
    await treeReady(p);
    await p.waitForTimeout(600);
    check(
      "deep link: /arbre/?conte=<id> rests on that tale's card",
      await p
        .locator(".tree-shelf-book")
        .nth(2)
        .evaluate((b) => b.classList.contains("is-near")),
    );
    await p.screenshot({ path: `${OUT}arbre-conte.png` });
    await ctx.close();
  }
  {
    const { ctx, p } = await open(browser, DESKTOP, "contes/");
    await p.click('[data-reading="fr"]');
    await p.locator(".tale-read").first().click();
    await p.waitForSelector(".app[data-book='ti-kannot']", { timeout: 40000 });
    await p.waitForTimeout(2500);
    const pressed = await p.getAttribute('.reading-langs [data-lang="fr"]', "aria-pressed");
    check(
      "reading link: 'Lire le conte' opens the tale in the chosen language",
      pressed === "true",
    );
    check(
      "reading link: the request leaves the URL",
      p.url().endsWith("/arbre/?conte=ti-kannot"),
      p.url(),
    );
    await p.screenshot({ path: `${OUT}lire-ti-kannot-fr.png` });
    await ctx.close();
  }
  {
    const { ctx, p } = await open(browser, PHONE, "arbre/");
    await treeReady(p);
    const bar = await p.locator(".tree-bar").boundingBox();
    const intro = await p.locator(".tree-intro-kicker").boundingBox();
    check(
      "tree on a phone: the title block starts under the bar",
      intro.y >= bar.y + bar.height - 12,
      `${Math.round(intro.y)} vs ${Math.round(bar.height)}`,
    );
    await p.screenshot({ path: `${OUT}arbre-phone.png` });
    await ctx.close();
  }
  // The classes page still works and comes back to the tree's invitation.
  {
    const { ctx, p } = await open(browser, DESKTOP, "contes-des-classes/");
    await p.locator(".cc-back").first().click();
    await p.waitForURL("**/arbre/");
    await treeReady(p);
    check(
      "classes page: its way back opens the tree on the invitation",
      await p
        .locator(".tree-shelf-book")
        .nth(3)
        .evaluate((b) => b.classList.contains("is-near")),
    );
    await ctx.close();
  }
} finally {
  await browser.close();
}
writeFileSync(`${OUT}results.json`, JSON.stringify(results, null, 2));
const failed = results.checks.filter((c) => !c.pass);
console.log(`${results.checks.length - failed.length}/${results.checks.length} checks passed`);
process.exit(failed.length ? 1 : 0);
