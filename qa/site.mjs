// Site pages around the tree (home, sections, the tree page's bar), on the GPU: what loads on the
// home, routes on direct access and browser back, the global language, keyboard path, touch
// targets, the mobile menu, links into the tree and the release on leaving.
// The home after the owner's mockup (R4): its blocks in order, the framed scene (a still picture
// first, the live tree asked for after `load` only, matching the still, grown to full screen in
// place and back; the tale cards of the library tile grow it too), accent contrast.
// Section pages in the same family, with Konpè Lapen and Konpè Zanba as guides and no picture of
// the tree. The tree: no intro block, no invitation, the endless turn on every width (wheel, drag,
// keys, touch). The classes' page at /en-classe/, its first address redirected; no dead link.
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
const TABLET = {
  viewport: { width: 768, height: 1024 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const PAGES = ["", "contes/", "lexique/", "en-classe/", "a-propos/"];

/** Which card of the shelf the tree's view rests on (-1: the opening view), and how many there are. */
const ring = (p) =>
  p.evaluate(() => {
    const books = [...document.querySelectorAll(".tree-shelf-book")];
    return {
      near: books.findIndex((b) => b.classList.contains("is-near")),
      count: books.length,
      bar: document.querySelectorAll(".tree-climb, .tree-climb-thumb").length,
    };
  });

/** Drawn decor in a page's head: every visible SVG larger than an icon (the mockup's arrow aside), every element of the old hero. */
const decor = (p) =>
  p.evaluate(() => {
    const big = [...document.querySelectorAll(".hero svg:not(.hero-arrow), .page-head svg")].filter(
      (svg) => {
        const box = svg.getBoundingClientRect();
        return box.width > 48 && box.height > 48 && getComputedStyle(svg).display !== "none";
      },
    ).length;
    const old = document.querySelectorAll(
      ".hero-art, .hero-layer, .hero-front, .hero-tree-art, .section-sky, .soil-edge, .soil-roots",
    ).length;
    return big + old;
  });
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
  // for only after `load` and an idle moment; on a phone only when the visitor opens it (R5.3),
  // never under reduced motion.
  {
    /** Own requests of a page, and which of its scripts hold Three.js. */
    const loaded = async (ctx, requests) => {
      const own = requests.filter((u) => u.startsWith(SITE)).map((u) => u.slice(SITE.length - 1));
      const three = [];
      for (const u of own.filter((x) => x.endsWith(".js"))) {
        const body = await (await ctx.request.get(SITE + u.slice(1))).text();
        if (/WebGLRenderer/.test(body)) three.push(u);
      }
      // The hero's still pictures of the scene, the footer's mark and the pictures of the two characters are the
      // page's own pictures, not models.
      const heavy = own.filter(
        (u) =>
          /\.(glb|gltf|ktx2|hdr|webp|avif|png|jpe?g|bin)(\?|$)/.test(u) &&
          !u.startsWith("/hero/") &&
          !u.startsWith("/brand/") &&
          !u.startsWith("/characters/"),
      );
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
        "home: no model or texture requested by the time of `load`",
        atLoad.heavy.length === 0,
        atLoad.heavy.join(", "),
      );
      const still = await p.evaluate(() => {
        const img = document.querySelector(".hero-still");
        return { src: new URL(img.currentSrc).pathname, drawn: img.complete && img.naturalWidth };
      });
      check(
        "home (desktop): the hero's picture is the wide still of the scene, loaded by `load`",
        /^\/hero\/tree-wide-\d+\.(avif|webp)$/.test(still.src) && still.drawn > 0,
        JSON.stringify(still),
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
        `home (${name}): no Three.js, no model, no canvas at rest — the still picture stays`,
        three.length === 0 &&
          heavy.length === 0 &&
          (await p.locator("canvas").count()) === 0 &&
          (await p.locator(".hero-stage").count()) === (name === "phone" ? 1 : 0) &&
          (await p.locator(".hero-still").isVisible()),
        [...three, ...heavy].join(", "),
      );
      const src = await p.evaluate(
        () => new URL(document.querySelector(".hero-still").currentSrc).pathname,
      );
      check(
        `home (${name}): the ${name === "phone" ? "square" : "wide"} still`,
        src.startsWith(name === "phone" ? "/hero/tree-tall-" : "/hero/tree-wide-"),
        src,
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
      "hero: the live tree sits in the hero's frame, over the still, inert, without HUD or bar",
      s.inSlot &&
        !s.full &&
        s.inert &&
        !s.hud &&
        s.bar === 0 &&
        s.canvases === 1 &&
        (await p.locator(".hero-frame .hero-still").count()) === 1 &&
        (await p.locator(".hero-stage").evaluate((g) => getComputedStyle(g).opacity)) === "1",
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
        // The tree takes its usual input there: one turn of the wheel, one tale further.
        await p.mouse.move(700, 450);
        await p.mouse.wheel(0, 300);
        await p.waitForTimeout(1800);
        const turned = await ring(p);
        check(
          "full screen: the wheel turns the tree to its first tale",
          turned.near === 0,
          JSON.stringify(turned),
        );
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
    // A tale link of the footer leaves the home as « Explorer l'arbre en 3D » does: the same scene
    // grows in place, the address names the tale, the tree turns to its card; back shrinks. (The
    // tale cards of the library tile open the tale itself: R5.10, further down.)
    let at;
    await p.click('.site-footer a[href="/arbre/?conte=mila"]');
    await p.waitForTimeout(2600);
    s = await state();
    at = await ring(p);
    check(
      "footer tale link: the hero scene fills the screen in place, at /arbre/?conte=mila, on that tale",
      s.path === "/arbre/" &&
        (await p.evaluate(() => location.search)) === "?conte=mila" &&
        s.mark &&
        s.full &&
        s.fills &&
        s.bar === 1 &&
        s.canvases === 1 &&
        at.near === 1,
      `${JSON.stringify(s)} ${JSON.stringify(at)}`,
    );
    await p.goBack();
    await p.waitForTimeout(1600);
    s = await state();
    check(
      "footer tale link: back at / with the scene in the hero again",
      s.path === "/" && s.mark && !s.full && s.inSlot,
      JSON.stringify(s),
    );
    await p.click('.site-footer a[href="/arbre/?conte=mila-calebassier"]');
    await p.waitForTimeout(2600);
    s = await state();
    at = await ring(p);
    check(
      "footer tale link: the same growth, on that tale",
      s.full && s.mark && at.near === 2,
      JSON.stringify(at),
    );
    await p.goBack();
    await p.waitForTimeout(1600);
    // Turning to cards draws them for the first time: the count is taken here, and again below.
    const after = await memory();
    for (const way of [
      '.site-footer a[href="/arbre/?conte=mila"]',
      '.site-footer a[href="/arbre/?conte=mila-calebassier"]',
    ]) {
      await p.click(way);
      await p.waitForTimeout(2600);
      await p.goBack();
      await p.waitForTimeout(1600);
    }
    const again = await memory();
    check(
      "tale links: one WebGL context, not lost, holding no more after two more trips to tales",
      again.length === 1 &&
        !again[0].lost &&
        again[0].tex <= after[0].tex &&
        again[0].buf <= after[0].buf,
      `${JSON.stringify(after)} then ${JSON.stringify(again)}`,
    );
    await p.click(".hero-cta a >> nth=0");
    await p.waitForTimeout(1900);
    await p.goBack();
    await p.waitForTimeout(1600);
    await p.goForward();
    await p.waitForTimeout(1500);
    s = await state();
    check("forward grows the scene again", s.path === "/arbre/" && s.full && s.mark);
    // A tale opens from there as on the tree page; going back with it open gives the home afresh.
    await p.locator(".tree-shelf-book").nth(0).focus();
    await p.waitForTimeout(1500);
    await p.keyboard.press("Enter");
    await p.waitForSelector(".app[data-book='ti-kannot']", { timeout: 40000 });
    await p.waitForTimeout(2500);
    check("full screen: a tale opens from the tales' list, by keyboard", true);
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

  // R5 — the whole framed scene opens the tree like its button (AC29); on a phone the still
  // picture grows into the live tree in place, and the scene stays alive on return (AC30).
  {
    /** Counts the WebGL contexts made and the textures each still holds. */
    const countGl = () => {
      window.__gl = [];
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        const gl = real.call(this, type, ...rest);
        if (gl && /webgl/.test(type) && !window.__gl.some((entry) => entry.gl === gl)) {
          const entry = { gl, textures: 0 };
          window.__gl.push(entry);
          const create = gl.createTexture.bind(gl);
          const remove = gl.deleteTexture.bind(gl);
          gl.createTexture = () => ((entry.textures += 1), create());
          gl.deleteTexture = (item) => (item && (entry.textures -= 1), remove(item));
        }
        return gl;
      };
    };
    const state = (p) =>
      p.evaluate(() => {
        const stage = document.querySelector(".hero-stage");
        const box = stage?.getBoundingClientRect();
        return {
          path: location.pathname,
          mark: window.__mark === 1,
          full: stage?.classList.contains("is-full") ?? false,
          inSlot: stage?.parentElement?.classList.contains("hero-stage-slot") ?? false,
          fills: Boolean(
            box &&
            box.left === 0 &&
            box.top === 0 &&
            Math.round(box.width) === window.innerWidth &&
            Math.round(box.height) === window.innerHeight,
          ),
          bar: document.querySelectorAll(".tree-bar").length,
          canvases: document.querySelectorAll("canvas").length,
          contexts: (window.__gl ?? []).map((e) => ({
            lost: e.gl.isContextLost(),
            tex: e.textures,
          })),
          focus: document.activeElement?.className ?? "",
        };
      });
    const frame = (p) => p.locator(".hero-scene").boundingBox();

    // Desktop: a click anywhere on the frame, not a drag, not the keyboard's path.
    {
      const { ctx, p, errors } = await open(browser, DESKTOP, null);
      await p.addInitScript(countGl);
      await p.goto(SITE, { waitUntil: "load" });
      await p.waitForSelector(".hero-stage.is-ready", { timeout: 30000 });
      await p.evaluate(() => (window.__mark = 1));
      const box = await frame(p);
      const control = await p.evaluate(() => {
        const scene = document.querySelector(".hero-scene");
        return {
          cursor: getComputedStyle(scene).cursor,
          own: scene.matches("a, button, [role], [tabindex]"),
          // The live scene in the frame is inert: its own interface is out of reach there.
          inside: [...scene.querySelectorAll("a, button, [role], [tabindex]")].filter(
            (el) => !el.closest("[inert]"),
          ).length,
          ways: [...document.querySelectorAll(".hero-view a, .hero-view button")]
            .filter((el) => !el.closest("[inert]"))
            .map((el) => el.textContent.trim()),
        };
      });
      check(
        "frame (1440): a pointer target, no added control — the labelled button stays the only one",
        control.cursor === "pointer" &&
          !control.own &&
          control.inside === 0 &&
          control.ways.length === 1,
        JSON.stringify(control),
      );
      await p.mouse.move(box.x + 200, box.y + 200);
      await p.mouse.down();
      await p.mouse.move(box.x + 420, box.y + 260, { steps: 8 });
      await p.mouse.up();
      await p.waitForTimeout(600);
      let s = await state(p);
      check(
        "frame (1440): a drag over the scene does not open the tree",
        s.path === "/" && !s.full,
      );
      await p.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.4);
      await p.waitForTimeout(1800);
      s = await state(p);
      check(
        "frame (1440): a click anywhere on the scene grows it to the tree, in place, as the button does",
        s.path === "/arbre/" && s.mark && s.full && s.fills && s.bar === 1 && s.canvases === 1,
        JSON.stringify(s),
      );
      await p.goBack();
      await p.waitForTimeout(1600);
      await p.keyboard.press("Enter");
      await p.waitForTimeout(1800);
      s = await state(p);
      check(
        "frame (1440): back gives the focus to the button, and Enter on it opens the tree again",
        s.path === "/arbre/" && s.full && s.mark,
        JSON.stringify(s),
      );
      check("frame (1440): no console error", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }

    // Phone, touch: the still at rest; a swipe scrolls, a tap grows the picture into the live tree.
    {
      const { ctx, p, errors } = await open(browser, PHONE, null);
      await p.addInitScript(countGl);
      await p.goto(SITE, { waitUntil: "networkidle" });
      await p.waitForTimeout(1200);
      await p.evaluate(() => (window.__mark = 1));
      const client = await ctx.newCDPSession(p);
      /** A finger swiping up over the framed scene. */
      const swipe = async () => {
        const box = await frame(p);
        const x = box.x + box.width / 2;
        const from = box.y + box.height * 0.7;
        const point = (y) => [{ x, y, id: 1 }];
        await client.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: point(from),
        });
        for (let i = 1; i <= 8; i += 1)
          await client.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: point(from - i * 25),
          });
        await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        // The fling ends before the page is put back: a tap during it would only stop it.
        await p.waitForTimeout(1500);
        const y = await p.evaluate(() => window.scrollY);
        await p.evaluate(() => window.scrollTo(0, 0));
        await p.waitForTimeout(500);
        return y;
      };
      let s = await state(p);
      check(
        "phone: at rest the still picture, no canvas, no WebGL context",
        s.canvases === 0 && s.contexts.length === 0 && s.inSlot,
        JSON.stringify(s),
      );
      let scrolled = await swipe();
      s = await state(p);
      check(
        "phone: a swipe over the still scene scrolls the page and does not open the tree",
        scrolled > 100 && s.path === "/" && !s.full,
        `scrolled ${scrolled} px`,
      );
      let box = await frame(p);
      const started = Date.now();
      await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 3);
      for (const at of [150, 400, 650, 900]) {
        await p.waitForTimeout(Math.max(0, at - (Date.now() - started)));
        await p.screenshot({ path: `${OUT}r5-phone-open-${String(at).padStart(4, "0")}ms.png` });
      }
      s = await state(p);
      check(
        "phone: a tap on the scene grows the still picture to the window in place, at /arbre/",
        s.path === "/arbre/" && s.mark && s.full && s.fills,
        JSON.stringify(s),
      );
      await p.waitForSelector(".hero-stage .tree-bar", { timeout: 30000 });
      results.notes.phoneTreeAfterTap = Date.now() - started;
      await p.waitForTimeout(900);
      await p.screenshot({ path: `${OUT}r5-phone-open-live.png` });
      s = await state(p);
      results.phoneRenderer = await p.evaluate(() => {
        const gl = window.__gl[0].gl;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
      });
      check(
        "phone: the live tree takes the picture's place, with its bar, focus on « Accueil »; GPU renderer",
        s.canvases === 1 &&
          s.bar === 1 &&
          s.mark &&
          s.focus.includes("tree-bar-home") &&
          !/swiftshader|llvmpipe/i.test(results.phoneRenderer),
        `${JSON.stringify(s)} ${results.phoneRenderer}`,
      );
      const turned = await ring(p);
      check("phone: the tree's own interface is there (shelf of tales)", turned.count > 0);
      const held = [];
      for (let trip = 1; trip <= 3; trip += 1) {
        if (trip > 1) {
          box = await frame(p);
          // Once by the frame, once by the button.
          if (trip === 2) await p.touchscreen.tap(box.x + 60, box.y + 60);
          else await p.locator(".hero-cta a").tap();
          await p.waitForTimeout(1900);
          s = await state(p);
          check(
            `phone, round trip ${trip}: the live scene grows in place (${trip === 2 ? "frame" : "button"})`,
            s.path === "/arbre/" && s.mark && s.full && s.fills && s.bar === 1 && s.canvases === 1,
            JSON.stringify(s),
          );
        }
        const left = Date.now();
        if (trip === 2) await p.locator(".tree-bar-home").tap();
        else await p.goBack();
        if (trip === 1)
          for (const at of [150, 450, 750]) {
            await p.waitForTimeout(Math.max(0, at - (Date.now() - left)));
            await p.screenshot({
              path: `${OUT}r5-phone-close-${String(at).padStart(4, "0")}ms.png`,
            });
          }
        await p.waitForTimeout(1600);
        s = await state(p);
        const alive = await p.evaluate(async () => {
          const stage = document.querySelector(".hero-stage");
          const canvas = stage.querySelector("canvas");
          const a = canvas.toDataURL("image/jpeg", 0.3);
          await new Promise((r) => setTimeout(r, 1200));
          return {
            moves: a !== canvas.toDataURL("image/jpeg", 0.3),
            shown: getComputedStyle(stage).opacity === "1",
            inert: stage.inert,
          };
        });
        check(
          `phone, round trip ${trip}: back at / with the scene alive in the frame, inert`,
          s.path === "/" &&
            s.mark &&
            !s.full &&
            s.inSlot &&
            s.bar === 0 &&
            alive.moves &&
            alive.shown &&
            alive.inert,
          `${JSON.stringify(s)} ${JSON.stringify(alive)}`,
        );
        held.push(s.contexts);
      }
      await p.screenshot({ path: `${OUT}r5-phone-back-live.png` });
      results.notes.phoneWebgl = held;
      check(
        "phone, after 3 round trips: one WebGL context, not lost, holding no more than after the first",
        held.every((m) => m.length === 1 && !m[0].lost) && held[2][0].tex <= held[0][0].tex,
        JSON.stringify(held),
      );
      scrolled = await swipe();
      s = await state(p);
      check(
        "phone: a swipe over the live scene still scrolls the page and does not open the tree",
        scrolled > 100 && s.path === "/" && !s.full,
        `scrolled ${scrolled} px`,
      );
      check("phone: no console error", errors.length === 0, errors.join(" | "));
      await ctx.close();
    }

    // Reduced motion: the still picture, and the frame leads to the tree page itself.
    for (const [name, options] of [
      ["1440", DESKTOP],
      ["390", PHONE],
    ]) {
      const { ctx, p } = await open(browser, options, "", { reducedMotion: "reduce" });
      await p.waitForTimeout(1500);
      await p.evaluate(() => (window.__mark = 1));
      const before = await state(p);
      await p.screenshot({ path: `${OUT}r5-reduced-${name}.png` });
      const box = await frame(p);
      if (options.hasTouch) await p.touchscreen.tap(box.x + 80, box.y + 80);
      else await p.mouse.click(box.x + 80, box.y + 80);
      await p.waitForURL("**/arbre/");
      await treeReady(p);
      check(
        `reduced motion (${name}): the still picture, no scene; the frame leads to the tree page, loaded as a page`,
        before.canvases === 0 &&
          !before.inSlot &&
          (await p.locator("#app.app").count()) === 1 &&
          !(await p.evaluate(() => window.__mark === 1)),
        JSON.stringify(before),
      );
      await ctx.close();
    }
  }

  // AC31 — the footer credits TiPunchLabs: its mark and its name, one link to its site.
  for (const [name, options] of [
    ["1440", DESKTOP],
    ["390", PHONE],
  ]) {
    const { ctx, p, errors } = await open(browser, options, "en-classe/");
    const link = p.locator(".footer-credit a");
    await link.scrollIntoViewIfNeeded();
    await p.waitForTimeout(600);
    const seen = await p.evaluate(async () => {
      const links = [...document.querySelectorAll(".footer-credit a")];
      const mark = links[0].querySelector("img");
      const box = mark.getBoundingClientRect();
      const brand = document.querySelector(".site-footer .site-brand").getBoundingClientRect();
      await mark.decode().catch(() => {});
      return {
        links: links.length,
        href: links[0].href,
        rel: links[0].rel,
        name: links[0].textContent.trim(),
        alt: mark.getAttribute("alt"),
        // Nothing else in the credit (R5.7), no signature line on any page (R5.8).
        alone: links[0].parentElement.textContent.trim() === links[0].textContent.trim(),
        signs: document.querySelectorAll(".classes-sign").length,
        drawn: mark.naturalWidth,
        src: new URL(mark.currentSrc).pathname,
        size: [Math.round(box.width), Math.round(box.height)],
        attrs: [mark.getAttribute("width"), mark.getAttribute("height")],
        height: Math.round(links[0].getBoundingClientRect().height),
        underBrand: box.top >= brand.bottom - 1,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    check(
      `footer credit (${name}): one link to TiPunchLabs' site, named, its mark inside as decoration`,
      seen.links === 1 &&
        seen.href === "https://xgueret.tipunchlabs.fr/" &&
        seen.rel === "noopener" &&
        /^tipunchlabs/.test(seen.name) &&
        seen.alone &&
        seen.signs === 0 &&
        seen.alt === "",
      JSON.stringify(seen),
    );
    check(
      `footer credit (${name}): the mark is drawn at its declared size, under the brand line, a 44 px target`,
      seen.drawn > 0 &&
        seen.size[0] === 40 &&
        seen.size[1] === 32 &&
        seen.attrs.join("x") === "40x32" &&
        seen.src ===
          (options.deviceScaleFactor > 1
            ? "/brand/tipunchlabs-80.webp"
            : "/brand/tipunchlabs-40.webp") &&
        seen.height >= 44 &&
        seen.underBrand &&
        !seen.overflow,
      JSON.stringify(seen),
    );
    await link.focus();
    const ring = await link.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        visible: el.matches(":focus-visible"),
        style: style.outlineStyle,
        width: style.outlineWidth,
      };
    });
    check(
      `footer credit (${name}): a visible focus outline`,
      ring.visible && ring.style !== "none" && parseFloat(ring.width) >= 2,
      JSON.stringify(ring),
    );
    await p.locator(".site-footer").screenshot({ path: `${OUT}footer-${name}.png` });
    check(`footer credit (${name}): no console error`, errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // AC3 — direct access and reload of every route, without and with the closing slash; back.
  {
    const { ctx, p } = await open(browser, DESKTOP, null);
    for (const path of ["arbre", "contes", "lexique", "en-classe", "a-propos"]) {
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
    await p.click(".tile-library h2 a");
    await p.waitForURL("**/contes/");
    await p.click("main .band a");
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
    for (const path of ["contes/", "lexique/", "en-classe/", "a-propos/"]) {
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

  // AC16 — no drawn decor at any moment of the home's loading, on a desktop and on a phone; the
  // still picture and the live scene that replaces it are the same picture.
  for (const [name, options] of [
    ["desktop", DESKTOP],
    ["phone", PHONE],
  ]) {
    const { ctx, p } = await open(browser, options, null);
    const started = Date.now();
    await p.goto(SITE, { waitUntil: "commit" });
    const seen = [];
    for (const at of [0, 500, 2000, 5000]) {
      await p.waitForTimeout(Math.max(0, at - (Date.now() - started)));
      await p.screenshot({ path: `${OUT}home-${name}-${at}ms.png` });
      seen.push(await p.evaluate(() => (document.querySelector(".hero") ? 1 : 0)));
      seen.push(await decor(p));
    }
    check(
      `home (${name}): no drawn decor at 0, 0.5, 2 and 5 s`,
      seen.filter((_, i) => i % 2 === 1).every((n) => n === 0) && seen[6] === 1,
      seen.join(","),
    );
    if (name === "desktop") {
      // Side by side: the still alone, then the live scene alone, in the same frame.
      await p.waitForSelector(".hero-stage.is-ready", { timeout: 30000 });
      const frame = p.locator(".hero-frame");
      await p.addStyleTag({
        content: ".hero-cta { visibility: hidden !important; }",
      });
      await p.evaluate(() => (document.querySelector(".hero-stage").style.visibility = "hidden"));
      await frame.screenshot({ path: `${OUT}match-still.png` });
      await p.evaluate(() => {
        document.querySelector(".hero-stage").style.visibility = "";
        document.querySelector(".hero-still").style.visibility = "hidden";
      });
      await frame.screenshot({ path: `${OUT}match-live.png` });
      const boxes = await p.evaluate(() => {
        const box = (el) => {
          const b = el.getBoundingClientRect();
          return [b.left, b.top, b.width, b.height].map(Math.round).join(" ");
        };
        return [
          box(document.querySelector(".hero-still")),
          box(document.querySelector(".hero-stage canvas")),
        ];
      });
      check(
        "hero: the still and the live canvas have the same box",
        boxes[0] === boxes[1],
        boxes.join(" | "),
      );
    }
    await ctx.close();
  }
  // AC22 — the home is the mockup, block by block: order, side-by-side pairs on a wide window,
  // one clean column on a tablet and a phone.
  for (const [name, options] of [
    ["desktop", DESKTOP],
    ["tablet", { viewport: { width: 768, height: 1024 }, hasTouch: true }],
    ["phone", PHONE],
  ]) {
    const { ctx, p, errors } = await open(browser, options, "");
    await p.evaluate(() => document.fonts.ready);
    const seen = await p.evaluate(() => {
      const box = (selector) => {
        const b = document.querySelector(selector).getBoundingClientRect();
        return { x: b.left, y: b.top + window.scrollY, r: b.right, b: b.bottom + window.scrollY };
      };
      const order = [
        ".site-nav",
        ".hero h1",
        ".hero-scene",
        ".tiles",
        "main .band",
        ".site-footer",
      ];
      const tops = order.map((selector) => box(selector).y);
      const h1 = document.querySelector(".hero h1");
      return {
        ordered: tops.every((y, i) => i === 0 || y > tops[i - 1]),
        nav: [...document.querySelectorAll(".site-links a")].map((a) => a.textContent),
        brand: document.querySelector(".site-nav .site-brand").textContent,
        h1: h1.textContent,
        font: getComputedStyle(h1).fontFamily.split(",")[0].replaceAll('"', ""),
        loaded: [...document.fonts].some(
          (f) => f.family.includes("Bricolage") && f.status === "loaded",
        ),
        glossBeside: box(".hero-gloss").x > box(".hero h1").x + 200,
        glossBelow: box(".hero-gloss").y > box(".hero h1").y + 60,
        lexiconBeside: box(".tile-lexicon").x > box(".tile-library").x + 200,
        lexiconBelow: box(".tile-lexicon").y >= box(".tile-library").b,
        ctaOnEdge:
          box(".hero-cta").y < box(".hero-scene").b && box(".hero-cta").b > box(".hero-scene").b,
        ratio: (() => {
          const b = document.querySelector(".hero-scene").getBoundingClientRect();
          return Math.round((b.width / b.height) * 100) / 100;
        })(),
        tales: [...document.querySelectorAll(".tile-library .stack-card .stack-title")].map(
          (t) => t.textContent,
        ),
        tiles: [...document.querySelectorAll(".tile h2")].map((h) => h.textContent),
        band: document.querySelector("main .band h2").textContent,
        bandWay: document.querySelector("main .band a").getAttribute("href"),
        characters: document.querySelectorAll("picture.character").length,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    check(
      `home (${name}): the mockup's blocks in its order — nav, motto, framed scene, tiles, classes' band, footer`,
      seen.ordered &&
        seen.nav.join() === "Bibliothèque,Lexique,En classe" &&
        seen.brand === "Pyébwa a Konesans" &&
        seen.h1 === "Chak fèy sé on kont." &&
        seen.tiles.join() === "Bibliothèque,Lexique et proverbes" &&
        seen.tales.length === 3 &&
        seen.band.includes("votre classe") &&
        seen.bandWay === "/en-classe/",
      JSON.stringify(seen),
    );
    check(
      `home (${name}): the display face is loaded and sets the motto`,
      seen.font === "Bricolage Grotesque Variable" && seen.loaded,
      seen.font,
    );
    check(
      `home (${name}): the way into the tree sits on the frame's lower edge`,
      seen.ctaOnEdge,
      String(seen.ratio),
    );
    if (name === "desktop")
      check(
        "home (desktop): the French line beside the motto, the lexicon beside the library, a wide frame",
        seen.glossBeside && seen.lexiconBeside && seen.ratio > 2 && seen.ratio < 2.4,
        String(seen.ratio),
      );
    else
      check(
        `home (${name}): one column — the lexicon under the library, a square frame, no horizontal scroll`,
        seen.lexiconBelow && Math.abs(seen.ratio - 1) < 0.05 && !seen.overflow,
        String(seen.ratio),
      );
    if (name === "phone") check("home (phone): the French line under the motto", seen.glossBelow);
    check(`home (${name}): no console error`, errors.length === 0, errors.join(" | "));
    await p.screenshot({ path: `${OUT}r4-home-${name}.png`, fullPage: true });
    await ctx.close();
  }

  // AC24 — each section page follows its mockup block by block, in the home's family: display
  // heading on two lines with its accent, tiles, line drawings; no picture of the tree, no character.
  const BLOCKS = {
    "contes/": [
      ".page-head h1",
      ".page-head .search",
      ".tale-feature .book",
      ".tale-row",
      ".tale-row + .tale-row",
    ],
    "lexique/": [
      ".page-head h1",
      ".page-head .search",
      ".tabs",
      ".word.is-feature",
      ".word:not(.is-feature)",
      ".lexicon-all",
    ],
    "en-classe/": [".page-head h1", ".notebook", ".classes-propose"],
    "a-propos/": [".page-head h1", ".about-tile", ".contribute h2", ".contribute-cards"],
  };
  for (const [path, blocks] of Object.entries(BLOCKS)) {
    for (const [name, options] of [
      ["desktop", DESKTOP],
      ["tablet", TABLET],
      ["phone", PHONE],
    ]) {
      const { ctx, p, errors, requests } = await open(browser, options, path);
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(400);
      const seen = await p.evaluate((selectors) => {
        const tops = selectors.map((selector) => {
          const el = document.querySelector(selector);
          return el ? Math.round(el.getBoundingClientRect().top + scrollY) : null;
        });
        const h1 = document.querySelector(".page-head h1");
        const accent = h1.querySelector(".accent");
        const drawings = [...document.querySelectorAll("main svg.drawing, .page-head svg.drawing")];
        return {
          tops,
          font: getComputedStyle(h1).fontFamily.split(",")[0].replaceAll('"', ""),
          accent: getComputedStyle(accent).color,
          twoLines: accent.getBoundingClientRect().top > h1.getBoundingClientRect().top + 20,
          drawn: drawings.filter((d) => d.getBoundingClientRect().width > 30).length,
          hidden: drawings.every((d) => d.getAttribute("aria-hidden") === "true"),
          // The footer's TiPunchLabs mark is the one picture of these pages.
          characters: document.querySelectorAll("picture.character, img:not(.footer-credit img)")
            .length,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      }, blocks);
      check(
        `/${path} (${name}): the mockup's blocks, each present, in its order`,
        seen.tops.every((top, i) => top !== null && (i === 0 || top >= seen.tops[i - 1])),
        JSON.stringify(seen.tops),
      );
      check(
        `/${path} (${name}): the home's family — display heading, its end in the accent colour on a second line`,
        seen.font === "Bricolage Grotesque Variable" &&
          seen.accent === "rgb(192, 15, 56)" &&
          seen.twoLines,
        JSON.stringify(seen),
      );
      check(
        `/${path} (${name}): line drawings drawn as decoration; no picture of the tree, no character, no canvas, no Three.js`,
        (path === "lexique/" || seen.drawn > 0) &&
          seen.hidden &&
          seen.characters === 0 &&
          (await p.locator("canvas").count()) === 0 &&
          !requests.some((u) => /\/hero\/|\/characters\/|dispose-|three/.test(u)),
        `${seen.drawn} drawings`,
      );
      check(`/${path} (${name}): no horizontal scroll`, !seen.overflow);
      check(`/${path} (${name}): no console error`, errors.length === 0, errors.join(" | "));
      await p.screenshot({ path: `${OUT}r4-${path.replace("/", "")}-${name}.png`, fullPage: true });
      await ctx.close();
    }
  }
  {
    // Side by side on a wide window, one column on a phone.
    const wide = await open(browser, DESKTOP, "en-classe/");
    const narrow = await open(browser, PHONE, "en-classe/");
    const pages = (p) =>
      p.evaluate(() =>
        [...document.querySelectorAll(".notebook-page")].map((el) => {
          const b = el.getBoundingClientRect();
          return [Math.round(b.left), Math.round(b.top)];
        }),
      );
    const [a, b] = [await pages(wide.p), await pages(narrow.p)];
    check(
      "/en-classe/: the notebook lies open on a wide window, its pages one under the other on a phone",
      a[1][0] > a[0][0] + 200 && a[1][1] === a[0][1] && b[1][1] > b[0][1] + 100,
      JSON.stringify([a, b]),
    );
    const steps = await wide.p.locator(".notebook-steps li").allTextContents();
    const propose = wide.p.locator(".classes-propose");
    check(
      "/en-classe/: three checked steps, and the button to the owner's contact form in a new tab",
      steps.join("|") === "Imaginer le conte|Préparer le projet|Partager votre proposition" &&
        (await propose.getAttribute("href")) === "https://xgueret.tipunchlabs.fr/#tp-contact" &&
        (await propose.getAttribute("target")) === "_blank",
      steps.join("|"),
    );
    await wide.ctx.close();
    await narrow.ctx.close();
  }
  {
    // The lexicon by keyboard: the search as one types, the tabs with the arrow keys.
    const { ctx, p, errors } = await open(browser, DESKTOP, "lexique/");
    const shown = () =>
      p.evaluate(() =>
        [...document.querySelectorAll("#panneau-mots .word")]
          .filter((w) => !w.hidden)
          .map((w) => `${w.dataset.word}${w.classList.contains("is-feature") ? "*" : ""}`)
          .join(","),
      );
    check(
      "lexicon: the mockup's words, the first put forward",
      (await shown()) === "fèy*,kont,pyébwa",
      await shown(),
    );
    await p.focus("#recherche-mot");
    await p.keyboard.type("arbre");
    check(
      "lexicon: typing filters the words, the first answer put forward",
      (await shown()) === "pyébwa*",
      await shown(),
    );
    await p.keyboard.press("Control+A");
    await p.keyboard.type("zzz");
    check("lexicon: says when no word matches", await p.locator(".lexicon-empty").isVisible());
    await p.keyboard.press("Tab");
    const onTab = await p.evaluate(() => document.activeElement.getAttribute("data-tab"));
    await p.keyboard.press("ArrowRight");
    const proverbs = await p.evaluate(() => ({
      focus: document.activeElement.getAttribute("data-tab"),
      selected: document.querySelector('[data-tab="proverbes"]').getAttribute("aria-selected"),
      words: document.querySelector("#panneau-mots").hidden,
      text: [...document.querySelectorAll("#panneau-proverbes .proverb dt")]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => el.textContent)
        .join(" | "),
      lines: [...document.querySelectorAll('#panneau-proverbes .proverb dd [lang="fr"]')].map(
        (el) => el.textContent,
      ),
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      ring: getComputedStyle(document.activeElement).outlineStyle !== "none",
    }));
    check(
      "lexicon: Tab reaches the tabs, the right arrow opens « Proverbes » and its three proverbs, each with its literal line and its moral",
      onTab === "mots" &&
        proverbs.focus === "proverbes" &&
        proverbs.selected === "true" &&
        proverbs.words &&
        proverbs.text === "Se an lanmen ka lave lot | Kabrit aw ka fè bèf | Lanmou a pa zaboka" &&
        proverbs.lines.join(" | ") ===
          "c'est une main qui lave l'autre | Il faut savoir s'aider les uns les autres ! | ton cabri fait des bœufs | les choses avancent ! | l'amour n'est pas un avocat | le vrai amour ne meurt pas" &&
        !proverbs.overflow &&
        proverbs.ring,
      JSON.stringify(proverbs),
    );
    await p.screenshot({ path: `${OUT}r4-lexique-proverbes.png` });
    await p.keyboard.press("ArrowLeft");
    check(
      "lexicon: the left arrow comes back to « Mots », the search kept",
      (await p.evaluate(() => document.activeElement.getAttribute("data-tab"))) === "mots" &&
        (await p.inputValue("#recherche-mot")) === "zzz",
    );
    await p.focus("[data-all]");
    await p.keyboard.press("Enter");
    check(
      "lexicon: « Voir tous les mots » clears the search and shows every word",
      (await shown()) === "fèy*,kont,pyébwa" && (await p.inputValue("#recherche-mot")) === "",
      await shown(),
    );
    check("lexicon: no console error", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // AC25 — the accent colour keeps AA contrast wherever it carries text.
  {
    const { ctx, p } = await open(browser, DESKTOP, "");
    const ratios = await p.evaluate(() => {
      const lum = (rgb) => {
        const [r, g, b] = rgb
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map((v) => {
            const c = Number(v) / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a, b) => {
        const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
        return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
      };
      const color = (selector, prop = "color") =>
        getComputedStyle(document.querySelector(selector))[prop];
      return {
        "accent on paper": ratio(color(".hero h1 .accent"), color("body", "backgroundColor")),
        "accent on the nav": ratio(
          color(".site-brand .accent"),
          color(".site-nav", "backgroundColor"),
        ),
        "accent on peach": ratio(color(".band .accent"), color(".band", "backgroundColor")),
        "ink on paper": ratio(color(".hero h1"), color("body", "backgroundColor")),
        "ink on blue": ratio(
          color(".tile-lexicon h2 a"),
          color(".tile-lexicon", "backgroundColor"),
        ),
        "footer accent on navy": ratio(
          color(".site-footer .accent"),
          color(".site-footer", "backgroundColor"),
        ),
      };
    });
    results.notes.contrast = ratios;
    check(
      "contrast: the accent and the ink reach 4.5:1 on every ground they are set on",
      Object.values(ratios).every((r) => r >= 4.5),
      JSON.stringify(ratios),
    );
    await ctx.close();
  }

  // AC9 — keyboard path, visible focus, touch targets, mobile menu.
  for (const path of PAGES) {
    const { ctx, p } = await open(browser, DESKTOP, path);
    const expected = await p.evaluate(
      () =>
        [...document.querySelectorAll("a[href], button, input")].filter(
          (el) =>
            // A tab that is not the chosen one is reached with the arrow keys, not with Tab.
            el.getAttribute("tabindex") !== "-1" &&
            (el.getClientRects().length > 0 || el.classList.contains("site-skip")),
        ).length,
    );
    const seen = [];
    let unseen = 0;
    for (let i = 0; i < expected; i += 1) {
      await p.keyboard.press("Tab");
      const info = await p.evaluate(() => {
        const el = document.activeElement;
        // A search field shows its focus on the sticker that holds it.
        const style = getComputedStyle(el.closest(".search") ?? el);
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
    check("phone menu: 48 px button", box?.width === 48 && box?.height === 48);
    check(
      "phone menu: closed, labelled 'Ouvrir le menu'",
      (await toggle.getAttribute("aria-expanded")) === "false" &&
        (await toggle.getAttribute("aria-label")) === "Ouvrir le menu" &&
        !(await p.locator("#site-menu").isVisible()),
    );
    await toggle.tap();
    check(
      "phone menu: open, labelled 'Fermer le menu', the three sections of the mockup and the language",
      (await toggle.getAttribute("aria-expanded")) === "true" &&
        (await toggle.getAttribute("aria-label")) === "Fermer le menu" &&
        (await p.locator("#site-menu .site-links a").count()) === 3 &&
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
      (await p.locator("[data-tale]:visible").count()) === 2,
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
    // AC14 — no intro block, no invitation: the heading is kept for screen readers only.
    check(
      "tree: no intro block; heading read but not shown; three tales in the list, no invitation",
      (await p.locator("[class*=tree-intro]").count()) === 0 &&
        (await p.locator("h1.tree-sr").textContent()) === "Pyébwa a Konesans" &&
        (await p.locator(".tree-shelf-book").count()) === 3 &&
        (await p.locator(".is-invitation, .tree-book-invite").count()) === 0 &&
        !(await p.locator(".tree-overlay").textContent()).includes("prochain conte") &&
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
    // The wheel turns the tree even with the pointer resting on the bar, then comes back.
    await p.hover(".tree-bar-home");
    await p.mouse.wheel(0, 300);
    await p.waitForTimeout(1800);
    const turned = await ring(p);
    check(
      "tree: the wheel turns the tree with the pointer over the bar",
      turned.near === 0,
      JSON.stringify(turned),
    );
    await p.mouse.wheel(0, -300);
    await p.waitForTimeout(1800);
    // The tales' list (not shown): focus brings the camera, Enter opens the tale; Escape comes back.
    const shelf = p.locator(".tree-shelf-book").nth(1);
    await shelf.focus();
    await p.waitForTimeout(2500);
    check(
      "tree: focusing a tale of the list brings the camera to it",
      await shelf.evaluate((b) => b.classList.contains("is-near")),
    );
    await p.keyboard.press("Enter");
    await p.waitForSelector(".app[data-book='mila']", { timeout: 30000 });
    await p.waitForTimeout(2500);
    check(
      "tree: Enter dives into the tale; the bar steps aside",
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
    const { ctx, p } = await open(browser, DESKTOP, "arbre/?conte=invitation");
    await treeReady(p);
    const at = await ring(p);
    check(
      "old deep link ?conte=invitation: the tree opens on its opening view",
      at.near === -1,
      JSON.stringify(at),
    );
    await ctx.close();
  }

  // AC32 — no bar of tales in the 3D view; every tale still reached by keyboard and read aloud.
  for (const [name, options] of [
    ["390", PHONE],
    ["768", TABLET],
    ["1440", DESKTOP],
  ]) {
    const { ctx, p, errors } = await open(browser, options, "arbre/");
    await treeReady(p);
    const seen = await p.evaluate(() => {
      const list = document.querySelector(".tree-shelf");
      const box = list.getBoundingClientRect();
      const style = getComputedStyle(list);
      const low = document.elementFromPoint(innerWidth / 2, innerHeight - 50);
      return {
        largest: Math.max(box.width, box.height),
        clipped: style.clipPath,
        overflow: style.overflow,
        low: low?.tagName,
        entries: [...list.querySelectorAll("button")].map((b) => b.textContent),
        label: list.getAttribute("aria-label"),
      };
    });
    check(
      `tree ${name}: no bar of tales — the list is not shown, the scene shows through to the foot`,
      seen.largest <= 1 &&
        seen.clipped !== "none" &&
        seen.overflow === "hidden" &&
        seen.low === "CANVAS",
      JSON.stringify(seen),
    );
    check(
      `tree ${name}: the three tales stay a named list for screen readers`,
      seen.entries.length === 3 &&
        seen.entries.every((text) => text.endsWith("— Antré adan kont-la")) &&
        seen.label === "Les contes de l'arbre",
      seen.entries.join(" | "),
    );
    await p.screenshot({ path: `${OUT}r5-tree-no-shelf-${name}.png` });
    if (name === "1440") {
      // The keyboard alone: Tab reaches each tale, the tree turns to it, Enter opens its book.
      const path = [];
      for (let tale = 0; tale < 3; tale += 1) {
        let found = false;
        for (let press = 0; press < 12 && !found; press += 1) {
          await p.keyboard.press("Tab");
          found = await p.evaluate(
            (i) => document.activeElement === document.querySelectorAll(".tree-shelf-book")[i],
            tale,
          );
        }
        await p.waitForTimeout(2300);
        const at = await ring(p);
        if (tale === 1) await p.screenshot({ path: `${OUT}r5-tree-keyboard-tale-2.png` });
        await p.keyboard.press("Enter");
        const id = await p
          .waitForSelector(".app[data-book]", { timeout: 40000 })
          .then((el) => el.getAttribute("data-book"))
          .catch(() => null);
        await p.waitForTimeout(2500);
        await p.keyboard.press("Escape");
        await p.waitForSelector(".app:not([data-book])", { timeout: 15000 });
        await p.waitForTimeout(2000);
        path.push({ tale, found, near: at.near, opened: id });
      }
      results.notes.keyboardPath = path;
      check(
        "tree 1440: by keyboard alone, Tab reaches each tale, the tree turns to it, Enter opens its book",
        path.every((step) => step.found && step.near === step.tale && step.opened) &&
          new Set(path.map((step) => step.opened)).size === 3,
        JSON.stringify(path),
      );
    } else {
      await p.locator(".tree-shelf-book").nth(1).focus();
      await p.waitForTimeout(2300);
      check(
        `tree ${name}: a focused entry of the list turns the tree to its tale`,
        (await ring(p)).near === 1,
      );
    }
    check(`tree ${name}: no console error`, errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // AC33 — from the home's tile and from /contes/, one click on a tale grows the scene from the
  // clicked tile or cover to the window, in place, and the tree opens that tale's book; back
  // returns to the page the click came from.
  for (const [name, options] of [
    ["1440", DESKTOP],
    ["390", PHONE],
  ]) {
    const TALE_IDS = ["ti-kannot", "mila", "mila-calebassier"];
    const press = (p, locator) => (options.hasTouch ? locator.tap() : locator.click());
    const countGl = () => {
      window.__made = [];
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        const gl = real.call(this, type, ...rest);
        if (gl && /webgl/.test(type) && !window.__made.includes(gl)) window.__made.push(gl);
        return gl;
      };
    };
    const where = (p) =>
      p.evaluate(() => {
        const stage = document.querySelector(".hero-stage");
        const box = stage?.getBoundingClientRect();
        return {
          url: location.pathname + location.search,
          mark: window.__mark === 1,
          book: document.querySelector(".app")?.dataset.book ?? null,
          near: [...document.querySelectorAll(".tree-shelf-book")].findIndex((b) =>
            b.classList.contains("is-near"),
          ),
          fills: Boolean(box && box.left === 0 && Math.round(box.width) === innerWidth),
          made: (window.__made ?? []).length,
          lost: (window.__made ?? []).filter((gl) => gl.isContextLost()).length,
          y: Math.round(scrollY),
        };
      });
    for (const [origin, path, ways] of [
      ["home tile", "", TALE_IDS.map((_, i) => `.tile-library .stack-card >> nth=${i}`)],
      [
        "/contes/",
        "contes/",
        [
          ".tale-feature a.tale-read",
          ".tale-row a.tale-read >> nth=0",
          ".tale-row a.tale-read >> nth=1",
        ],
      ],
    ]) {
      const slug = origin === "/contes/" ? "contes" : "home";
      for (const [i, id] of TALE_IDS.entries()) {
        const { ctx, p, errors } = await open(browser, options, null);
        await p.addInitScript(countGl);
        await p.goto(SITE + path, { waitUntil: "networkidle" });
        if (slug === "home" && !options.hasTouch)
          await p.waitForSelector(".hero-stage.is-ready", { timeout: 30000 });
        await p.evaluate(() => (window.__mark = 1));
        const way = p.locator(ways[i]);
        await way.scrollIntoViewIfNeeded();
        await p.waitForTimeout(700);
        const from = await way.evaluate((el) => {
          const tale = el.closest("[data-tale]");
          const box = (tale?.querySelector(".book") ?? tale ?? el).getBoundingClientRect();
          return { w: Math.round(box.width) };
        });
        const started = Date.now();
        await press(p, way);
        const sizes = [];
        for (const at of [100, 300, 500, 720, 1100]) {
          await p.waitForTimeout(Math.max(0, at - (Date.now() - started)));
          if (i === 0)
            await p.screenshot({
              path: `${OUT}r5-open-${slug}-${name}-${String(at).padStart(4, "0")}ms.png`,
            });
          sizes.push(
            await p.evaluate(() =>
              Math.round(document.querySelector(".hero-stage").getBoundingClientRect().width),
            ),
          );
        }
        await p.waitForSelector(`.app[data-book='${id}']`, { timeout: 40000 }).catch(() => {});
        const opened = Date.now() - started;
        await p.waitForTimeout(2200);
        if (i === 0) await p.screenshot({ path: `${OUT}r5-open-${slug}-${name}-book.png` });
        const s = await where(p);
        check(
          `${origin} (${name}), tale ${i + 1}: one click grows the scene from its ${slug === "home" ? "tile" : i === 0 ? "cover" : "tile"} to the window, in place, and opens the book`,
          s.url === `/arbre/?conte=${id}` &&
            s.mark &&
            s.book === id &&
            s.fills &&
            // The tree's context and the book's own.
            s.made <= 2 &&
            s.lost === 0 &&
            sizes[0] < options.viewport.width &&
            sizes.every((w, k) => k === 0 || w >= sizes[k - 1]) &&
            sizes[4] === options.viewport.width,
          `${JSON.stringify(s)} widths ${from.w} → ${sizes.join(", ")}; book after ${opened} ms`,
        );
        await p.goBack();
        await p.waitForLoadState("load");
        await p.waitForTimeout(900);
        const back = await where(p);
        check(
          `${origin} (${name}), tale ${i + 1}: back returns to ${origin === "/contes/" ? "/contes/" : "the home"}, where the click was`,
          back.url === `/${path}` && Math.abs(back.y - s.y) <= 40,
          `${JSON.stringify(back)} (left at ${s.y})`,
        );
        check(
          `${origin} (${name}), tale ${i + 1}: no console error`,
          errors.length === 0,
          errors.join(" | "),
        );
        await ctx.close();
      }
    }
    // The cover itself and « Dans l'arbre », then the trip without a reload: the book closed,
    // back shrinks the scene into the cover; a second tale reuses the one WebGL context.
    {
      const { ctx, p, errors } = await open(browser, options, null);
      await p.addInitScript(countGl);
      await p.goto(`${SITE}contes/`, { waitUntil: "networkidle" });
      await p.evaluate(() => (window.__mark = 1));
      const cover = p.locator(".tale-feature .book");
      await cover.scrollIntoViewIfNeeded();
      await p.waitForTimeout(500);
      const box = await cover.boundingBox();
      if (options.hasTouch) await p.touchscreen.tap(box.x + 30, box.y + box.height - 30);
      else await p.mouse.click(box.x + 30, box.y + box.height - 30);
      await p.waitForSelector(".app[data-book='ti-kannot']", { timeout: 40000 }).catch(() => {});
      await p.waitForTimeout(2500);
      let s = await where(p);
      check(
        `/contes/ (${name}): a press on the cover itself opens the tale the same way`,
        s.book === "ti-kannot" && s.mark && s.fills,
        JSON.stringify(s),
      );
      // The book closed (Escape), the tree is back; Back then shrinks into the cover.
      await p.keyboard.press("Escape");
      await p.waitForSelector(".app:not([data-book])", { timeout: 15000 });
      await p.waitForTimeout(2200);
      const left = Date.now();
      await p.goBack();
      for (const at of [250, 500, 800]) {
        await p.waitForTimeout(Math.max(0, at - (Date.now() - left)));
        await p.screenshot({
          path: `${OUT}r5-close-contes-${name}-${String(at).padStart(4, "0")}ms.png`,
        });
      }
      await p.waitForTimeout(900);
      s = await where(p);
      const hidden = await p.evaluate(() => !document.querySelector(".hero-stage"));
      check(
        `/contes/ (${name}): with the book closed, back shrinks the scene into the cover — same page, not reloaded`,
        s.url === "/contes/" &&
          s.mark &&
          hidden &&
          !(await p.evaluate(() => document.querySelector("#page").inert)),
        JSON.stringify(s),
      );
      await press(p, p.locator(".tale-tree").nth(1));
      await p.waitForTimeout(3200);
      s = await where(p);
      check(
        `/contes/ (${name}): « Dans l'arbre » grows the same way and rests on that tale's card; one WebGL context alive, the book's released`,
        s.url === "/arbre/?conte=mila" &&
          s.mark &&
          s.fills &&
          s.book === null &&
          s.near === 1 &&
          s.made - s.lost === 1,
        JSON.stringify(s),
      );
      const released = await p.evaluate(async () => {
        window.dispatchEvent(new PageTransitionEvent("pagehide"));
        await new Promise((r) => setTimeout(r, 400));
        return window.__made.every((gl) => gl.isContextLost());
      });
      check(`/contes/ (${name}): leaving releases the WebGL context`, released);
      check(`/contes/ (${name}): no console error`, errors.length === 0, errors.join(" | "));
      await ctx.close();
    }
  }

  // AC17 — the endless turn round the tree, one landmark per gesture, on every width.
  for (const [name, options, touch] of [
    ["390 (touch)", PHONE, true],
    ["768 (touch)", TABLET, true],
    ["1024", { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 }, false],
    ["1440", DESKTOP, false],
  ]) {
    const { ctx, p, errors } = await open(browser, options, "arbre/");
    await treeReady(p);
    const { width, height } = options.viewport;
    const mid = { x: Math.round(width / 2), y: Math.round(height * 0.45) };
    /** The near cards met by repeating one gesture `times` times. */
    const walk = async (gesture, times) => {
      const met = [];
      for (let i = 0; i < times; i += 1) {
        await gesture();
        await p.waitForTimeout(1700);
        met.push((await ring(p)).near);
      }
      return met.join(",");
    };
    const start = await ring(p);
    check(
      `ring ${name}: opens on the opening view, three tales, no climb bar`,
      start.near === -1 && start.count === 3 && start.bar === 0,
      JSON.stringify(start),
    );
    if (touch) {
      const client = await ctx.newCDPSession(p);
      /** One finger across the scene; the scene follows it: to the right brings the next landmark. */
      const swipe = (dx) => async () => {
        const from = { x: mid.x - dx / 2, y: mid.y };
        const point = (x) => [{ x, y: from.y, id: 1 }];
        await client.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: point(from.x),
        });
        for (let i = 1; i <= 6; i += 1)
          await client.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: point(from.x + (dx * i) / 6),
          });
        await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };
      const there = await walk(swipe(Math.round(width * 0.5)), 5);
      check(
        `ring ${name}: touch swipes go round without end, one landmark each`,
        there === "0,1,2,-1,0",
        there,
      );
      const back = await walk(swipe(-Math.round(width * 0.5)), 2);
      check(`ring ${name}: a swipe the other way comes back`, back === "-1,2", back);
    } else {
      await p.mouse.move(mid.x, mid.y);
      const wheeled = await walk(() => p.mouse.wheel(0, 300), 5);
      check(
        `ring ${name}: the wheel goes round without end, one landmark per turn`,
        wheeled === "0,1,2,-1,0",
        wheeled,
      );
      const wheeledBack = await walk(() => p.mouse.wheel(0, -300), 2);
      check(
        `ring ${name}: the wheel the other way comes back`,
        wheeledBack === "-1,2",
        wheeledBack,
      );
      // A long glide (a trackpad) is still one landmark.
      const glide = await walk(async () => {
        for (let i = 0; i < 12; i += 1) {
          await p.mouse.wheel(0, 60);
          await p.waitForTimeout(16);
        }
      }, 1);
      check(`ring ${name}: a long wheel gesture is one landmark`, glide === "-1", glide);
      const keyed = await walk(() => p.keyboard.press("ArrowRight"), 5);
      check(`ring ${name}: the arrow keys go round without end`, keyed === "0,1,2,-1,0", keyed);
      const keyedBack = await walk(() => p.keyboard.press("ArrowLeft"), 2);
      check(`ring ${name}: the other arrow comes back`, keyedBack === "-1,2", keyedBack);
      /** A mouse drag across the scene, clear of the cards. */
      const drag = (dx) => async () => {
        const y = Math.round(height * 0.12);
        await p.mouse.move(mid.x - dx / 2, y);
        await p.mouse.down();
        await p.mouse.move(mid.x + dx / 2, y, { steps: 8 });
        await p.mouse.up();
      };
      const dragged = await walk(drag(Math.round(width * 0.4)), 2);
      check(
        `ring ${name}: a mouse drag turns the tree, one landmark each`,
        dragged === "-1,0",
        dragged,
      );
      const draggedBack = await walk(drag(-Math.round(width * 0.4)), 4);
      check(
        `ring ${name}: dragging the other way goes round without end`,
        draggedBack === "-1,2,1,0",
        draggedBack,
      );
    }
    // The tales' list (read, not shown) and the keyboard path still lead to a tale.
    const slot = touch ? 0 : 2;
    await p.locator(".tree-shelf-book").nth(slot).focus();
    await p.waitForTimeout(2200);
    check(
      `ring ${name}: a focused entry of the tales' list brings the camera to its tale`,
      (await ring(p)).near === slot,
    );
    if (!touch) {
      await p.keyboard.press("Tab");
      const focusable = await p.evaluate(() => {
        const card = document.querySelector("button.tree-book");
        card.focus();
        return (
          document.activeElement === card &&
          !card.hidden &&
          card.textContent.includes("Antré adan kont-la")
        );
      });
      check(`ring ${name}: the near card is a focusable, named entry point`, focusable);
    }
    await p.screenshot({ path: `${OUT}ring-${width}.png` });
    check(`ring ${name}: no console error`, errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // AC15/A1 — the classes' invitation is the page /en-classe/; its first address leads there.
  {
    const { ctx, p } = await open(browser, DESKTOP, null);
    for (const old of ["contes-des-classes/", "contes-des-classes"]) {
      const first = await ctx.request.get(SITE + old, { maxRedirects: 0 });
      check(
        `old /${old}: 301 to /en-classe/`,
        first.status() === 301 && first.headers().location === "/en-classe/",
        `${first.status()} ${first.headers().location}`,
      );
    }
    await p.goto(SITE + "contes-des-classes/");
    await p.waitForTimeout(400);
    const landed = await p.evaluate(() => ({
      url: location.pathname,
      h1: document.querySelector("h1").textContent,
      current: document.querySelector('.site-links [aria-current="page"]')?.textContent,
    }));
    check(
      "old classes address: lands on the classes' page, marked in the menu",
      landed.url === "/en-classe/" &&
        landed.h1.includes("votre classe") &&
        landed.current === "En classe",
      JSON.stringify(landed),
    );
    await p.click('.classes-go a[href="#proposer"]');
    await p.waitForTimeout(600);
    check(
      "classes page: its button jumps to « Présenter votre projet »",
      await p.evaluate(
        () => Math.abs(document.querySelector("#proposer").getBoundingClientRect().top) < 60,
      ),
    );
    await p.goto(SITE + "a-propos/");
    await p.click('.contribute a[href="/en-classe/"]');
    await p.waitForURL("**/en-classe/");
    check("about page: its classes link leads to the classes' page", true);
    await p.goto(SITE);
    await p.click("main .band a");
    await p.waitForURL("**/en-classe/");
    check("home: the band's « En classe » leads to the classes' page", true);
    await ctx.close();
  }

  // AC14 — no dead link: every address a page links to answers, and every anchor exists.
  {
    const { ctx, p } = await open(browser, DESKTOP, null);
    const dead = [];
    let count = 0;
    for (const path of PAGES) {
      await p.goto(SITE + path, { waitUntil: "load" });
      const hrefs = await p.evaluate(() =>
        [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.href))].filter((h) =>
          h.startsWith(location.origin),
        ),
      );
      for (const href of hrefs) {
        count += 1;
        const url = new URL(href);
        const response = await ctx.request.get(url.origin + url.pathname + url.search, {
          maxRedirects: 0,
        });
        if (response.status() !== 200) dead.push(`${path || "/"} → ${href} (${response.status()})`);
        else if (url.hash) {
          const body = await response.text();
          const id = url.hash.slice(1);
          // The home's sections are rendered by its script: look for the id in the page it serves.
          const onPage =
            url.pathname === new URL(SITE + path).pathname
              ? await p.evaluate((x) => Boolean(document.getElementById(x)), id)
              : body.includes(`id="${id}"`) || url.pathname === "/";
          if (!onPage) dead.push(`${path || "/"} → ${href} (no #${id})`);
        }
        if (href.includes("contes-des-classes") || href.includes("conte=invitation"))
          dead.push(`${path || "/"} → ${href} (old address)`);
      }
    }
    check(
      `links: ${count} internal links, none dead, none to an old address`,
      dead.length === 0,
      dead.join(" ; "),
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
