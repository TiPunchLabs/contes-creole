// Site pages around the tree (home, sections, the tree page's bar), on the GPU: what loads on the
// home, routes on direct access and browser back, the global language, the hero's depth effect,
// keyboard path, touch targets, the mobile menu, links into the tree and the release on leaving.
// The home's live tree: asked for after `load` only, grown to full screen in place and back.
// Usage: [SITE=url] [OUT=dir] [QA_CHANNEL=chrome] [HEADED=1] node qa/site.mjs
//        (SITE: site root, `pnpm preview`; HEADED=1 shows the browser window)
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
  headless: process.env.HEADED !== "1",
  args: GPU,
  env: GPU_ENV,
});
try {
  // AC1' — the home's first paint needs neither Three.js nor any model: the real tree is asked
  // for only after `load` and an idle moment, and never on a phone or under reduced motion.
  {
    /** Own requests of a page, and which of its scripts hold Three.js. */
    const loaded = async (ctx, requests) => {
      const own = requests.filter((u) => u.startsWith(SITE)).map((u) => u.slice(SITE.length - 1));
      const three = [];
      for (const u of own.filter((x) => x.endsWith(".js"))) {
        const body = await (await ctx.request.get(SITE + u.slice(1))).text();
        if (/WebGLRenderer/.test(body)) three.push(u);
      }
      const heavy = own.filter((u) => /\.(glb|gltf|ktx2|hdr|webp|png|jpe?g|bin)(\?|$)/.test(u));
      return { own, three, heavy };
    };
    {
      const { ctx, p, errors, requests } = await open(browser, DESKTOP, null);
      await p.addInitScript(() => {
        window.__lcp = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.__lcp = entry.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      await p.goto(SITE, { waitUntil: "load" });
      const html = await (await ctx.request.get(SITE)).text();
      const atLoad = await loaded(ctx, [...requests]);
      check("home: no Three.js script requested by the time of `load`", atLoad.three.length === 0);
      check(
        "home: no model, texture or image requested by the time of `load`",
        atLoad.heavy.length === 0,
        atLoad.heavy.join(", "),
      );
      await p.waitForSelector(".hero-stage.is-ready", { timeout: 30000 });
      const after = await loaded(ctx, requests);
      const timing = await p.evaluate((three) => {
        const nav = performance.getEntriesByType("navigation")[0];
        const starts = performance
          .getEntriesByType("resource")
          .filter((r) => three.some((u) => r.name.endsWith(u)))
          .map((r) => r.startTime);
        return { loadEnd: nav.loadEventEnd, lcp: window.__lcp, first3d: Math.min(...starts) };
      }, after.three);
      results.notes.homeTiming = timing;
      results.notes.homeRequestsAtLoad = atLoad.own;
      check("home (desktop): the 3D chunk comes afterwards", after.three.length > 0);
      check(
        "home (desktop): the 3D chunk is requested after `load` and after the largest paint",
        timing.first3d >= timing.loadEnd && timing.first3d > timing.lcp && timing.lcp > 0,
        JSON.stringify(timing),
      );
      check(
        "home: its HTML names no Three.js chunk (no script, no preload)",
        after.three.every((u) => !html.includes(u.slice(1))),
      );
      check("home: no console error", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }
    for (const [name, options, extra] of [
      ["phone", PHONE, {}],
      ["reduced motion", DESKTOP, { reducedMotion: "reduce" }],
    ]) {
      const { ctx, p, requests } = await open(browser, options, "", extra);
      await p.waitForTimeout(2500);
      const { three, heavy } = await loaded(ctx, requests);
      check(
        `home (${name}): no Three.js, no model, no canvas — the drawn tree stays`,
        three.length === 0 &&
          heavy.length === 0 &&
          (await p.locator("canvas").count()) === 0 &&
          (await p.locator(".hero.is-live").count()) === 0 &&
          (await p.locator(".hero-tree-art").isVisible()),
        [...three, ...heavy].join(", "),
      );
      if (name === "phone") {
        const fonts = await p.evaluate(() => [
          ...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family)),
        ]);
        check(
          "home (phone): at most two font families loaded",
          fonts.length <= 2,
          fonts.join(", "),
        );
      }
      await ctx.close();
    }
  }

  // AC13 — the hero's live tree grows to full screen in place, and comes back, without a leak.
  {
    const { ctx, p, errors } = await open(browser, DESKTOP, null);
    await p.addInitScript(() => {
      // Counts the WebGL contexts made and what each still holds (as renderer.info.memory would).
      window.__gl = [];
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        const gl = real.call(this, type, ...rest);
        if (gl && /webgl/.test(type) && !window.__gl.some((entry) => entry.gl === gl)) {
          const entry = { gl, textures: 0, buffers: 0 };
          window.__gl.push(entry);
          for (const [kind, key] of [
            ["Texture", "textures"],
            ["Buffer", "buffers"],
          ]) {
            const create = gl[`create${kind}`].bind(gl);
            const remove = gl[`delete${kind}`].bind(gl);
            gl[`create${kind}`] = () => ((entry[key] += 1), create());
            gl[`delete${kind}`] = (item) => (item && (entry[key] -= 1), remove(item));
          }
        }
        return gl;
      };
    });
    const state = () =>
      p.evaluate(() => {
        const stage = document.querySelector(".hero-stage");
        const box = stage.getBoundingClientRect();
        return {
          path: location.pathname,
          mark: window.__mark === 1,
          full: stage.classList.contains("is-full"),
          inSlot: stage.parentElement?.classList.contains("hero-stage-slot") ?? false,
          fills:
            box.left === 0 &&
            box.top === 0 &&
            Math.round(box.width) === window.innerWidth &&
            Math.round(box.height) === window.innerHeight,
          inert: stage.inert,
          pageInert: document.querySelector("#page").inert,
          bar: document.querySelectorAll(".tree-bar").length,
          hud: getComputedStyle(document.querySelector(".tree-overlay")).display !== "none",
          locked: document.documentElement.classList.contains("tree-page"),
          title: document.title,
          canvases: document.querySelectorAll("canvas").length,
        };
      });
    const memory = () =>
      p.evaluate(() =>
        window.__gl.map((e) => ({ lost: e.gl.isContextLost(), tex: e.textures, buf: e.buffers })),
      );
    await p.goto(SITE, { waitUntil: "load" });
    await p.waitForSelector(".hero-stage.is-ready", { timeout: 30000 });
    await p.evaluate(() => (window.__mark = 1));
    await p.waitForTimeout(2500);
    results.heroRenderer = await p.evaluate(() => {
      const gl = window.__gl[0].gl;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
    });
    check(
      "hero: GPU renderer (not SwiftShader)",
      !/swiftshader|llvmpipe/i.test(results.heroRenderer),
      results.heroRenderer,
    );
    let s = await state();
    check(
      "hero: the live tree sits in the hero, inert, without HUD or bar; the drawn tree has faded",
      s.inSlot &&
        !s.full &&
        s.inert &&
        !s.hud &&
        s.bar === 0 &&
        s.canvases === 1 &&
        (await p.locator(".hero.is-live").count()) === 1 &&
        (await p.locator(".hero-tree-art").evaluate((g) => getComputedStyle(g).opacity)) === "0",
      JSON.stringify(s),
    );
    await p.screenshot({ path: `${OUT}hero-live.png` });
    // No scroll capture: the wheel and the keys over the scene still scroll the page.
    const turning = await p.evaluate(async () => {
      const canvas = document.querySelector(".hero-stage canvas");
      const shot = () => canvas.toDataURL("image/jpeg", 0.3);
      const a = shot();
      await new Promise((r) => setTimeout(r, 1500));
      return a !== shot();
    });
    check("hero: the scene moves on its own", turning);
    await p.mouse.move(1100, 420);
    await p.mouse.wheel(0, 400);
    await p.waitForTimeout(400);
    const wheeled = await p.evaluate(() => window.scrollY);
    await p.keyboard.press("ArrowDown");
    await p.waitForTimeout(400);
    const keyed = await p.evaluate(() => window.scrollY);
    check(
      "hero: wheel and arrow keys over the scene scroll the page",
      wheeled > 300 && keyed > wheeled,
      `${wheeled} then ${keyed}`,
    );
    const asleep = await p.evaluate(async () => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      await new Promise((r) => setTimeout(r, 500));
      const canvas = document.querySelector(".hero-stage canvas");
      const a = canvas.toDataURL("image/jpeg", 0.3);
      await new Promise((r) => setTimeout(r, 1200));
      const still = a === canvas.toDataURL("image/jpeg", 0.3);
      window.scrollTo(0, 0);
      return still;
    });
    check("hero: out of sight, the scene is not drawn", asleep);
    // The language switch renders the page again: the same scene stays in the hero.
    await p.click('.site-nav [data-lang="gcf"]');
    await p.click('.site-nav [data-lang="fr"]');
    s = await state();
    check("hero: the scene survives a change of language", s.inSlot && s.canvases === 1);
    await p.waitForTimeout(800);
    const held = [];
    for (let trip = 1; trip <= 3; trip += 1) {
      await p.click(".hero-cta a >> nth=0");
      await p.waitForTimeout(350);
      if (trip === 1) await p.screenshot({ path: `${OUT}hero-growing.png` });
      await p.waitForTimeout(1500);
      s = await state();
      check(
        `round trip ${trip}: the hero scene fills the screen in place, at /arbre/, with HUD and bar`,
        s.path === "/arbre/" &&
          s.mark &&
          s.full &&
          s.fills &&
          !s.inert &&
          s.pageInert &&
          s.hud &&
          s.bar === 1 &&
          s.locked &&
          s.canvases === 1 &&
          s.title.startsWith("L'arbre des contes"),
        JSON.stringify(s),
      );
      if (trip === 1) {
        await p.screenshot({ path: `${OUT}hero-full.png` });
        // The tree takes its usual input there: the wheel climbs it.
        await p.mouse.move(700, 450);
        for (let i = 0; i < 6; i += 1) await p.mouse.wheel(0, 300);
        await p.waitForTimeout(1500);
        const climbed = await p.evaluate(() =>
          Number(document.querySelector(".tree-intro").style.opacity),
        );
        check("full screen: the wheel climbs the tree", climbed < 0.5, climbed);
      }
      if (trip === 2) await p.click(".tree-bar-home");
      else await p.goBack();
      await p.waitForTimeout(1600);
      s = await state();
      check(
        `round trip ${trip}: back at / with the scene in the hero again (${trip === 2 ? "Accueil" : "browser back"})`,
        s.path === "/" &&
          s.mark &&
          !s.full &&
          s.inSlot &&
          s.inert &&
          !s.pageInert &&
          !s.hud &&
          s.bar === 0 &&
          !s.locked &&
          s.canvases === 1 &&
          s.title.startsWith("Pyébwa a Konesans"),
        JSON.stringify(s),
      );
      held.push(await memory());
    }
    await p.screenshot({ path: `${OUT}hero-back.png` });
    // The first trip draws parts of the tree for the first time (the climb, the HUD's cards):
    // what the context holds is compared from then on.
    results.notes.webgl = held;
    const [first, , last] = held;
    check(
      "after 3 round trips: one WebGL context, not lost, holding no more than after the first",
      held.every((m) => m.length === 1 && !m[0].lost) &&
        last[0].tex <= first[0].tex &&
        last[0].buf <= first[0].buf,
      JSON.stringify(held),
    );
    await p.goForward();
    await p.waitForTimeout(1500);
    s = await state();
    check("forward grows the scene again", s.path === "/arbre/" && s.full && s.mark);
    // A tale opens from there as on the tree page; going back with it open gives the home afresh.
    const shelf = p.locator(".tree-shelf-book").nth(0);
    await shelf.click();
    await p.waitForTimeout(1500);
    await shelf.click();
    await p.waitForSelector(".app[data-book='ti-kannot']", { timeout: 40000 });
    await p.waitForTimeout(2500);
    check("full screen: a tale opens from the shelf", true);
    await p.goBack();
    await p.waitForSelector(".hero", { timeout: 15000 });
    await p.waitForTimeout(800);
    check(
      "back with a tale open: the home page, loaded afresh",
      new URL(p.url()).pathname === "/" && !(await p.evaluate(() => window.__mark === 1)),
    );
    // Reloading at the tree's address gives the tree page itself.
    await p.waitForSelector(".hero-stage.is-ready", { timeout: 30000 });
    await p.click(".hero-cta a >> nth=0");
    await p.waitForTimeout(1200);
    await p.reload();
    await treeReady(p);
    check(
      "reload at /arbre/ after growing: the tree page itself",
      (await p.locator("#app.app").count()) === 1 && (await p.locator(".hero").count()) === 0,
    );
    await p.goto(SITE, { waitUntil: "load" });
    await p.waitForSelector(".hero-stage.is-ready", { timeout: 30000 });
    const released = await p.evaluate(async () => {
      const canvas = document.querySelector(".hero-stage canvas");
      const gl = window.__gl[0].gl;
      window.dispatchEvent(new PageTransitionEvent("pagehide"));
      await new Promise((r) => setTimeout(r, 400));
      return { lost: gl.isContextLost(), attached: canvas.isConnected };
    });
    check(
      "leaving the home releases the scene",
      released.lost && !released.attached,
      JSON.stringify(released),
    );
    check("hero: no console error", errors.length === 0, errors.join(" | "));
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
