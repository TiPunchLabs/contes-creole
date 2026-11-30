// Motion of the site pages (R4.5, R4.6), on the GPU, at 1440, 1024, 768 and 390: text rising in on
// a page's first display, blocks revealed as they enter the window, the change of page (view
// transition, the navigation bar in place), and « Explorer l'arbre en 3D » growing the framed
// scene to the window and back, in place at every width: the live scene with a mouse and a wide
// window, the still picture growing into the tree on a touch screen (R5, opened by a tap on the
// frame). Reduced motion: nothing hidden, no transition between the site's pages, a plain
// cross-fade into the tree page. Layout shift measured on every page.
// Each context is recorded (WebM) and timed frames are kept, as evidence.
// Usage: [SITE=url] [OUT=dir] [QA_CHANNEL=chrome] [HEADED=1] node qa/motion.mjs
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = (process.env.OUT ?? new URL("./out/motion/", import.meta.url).pathname).replace(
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
const touch = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const SIZES = [
  ["1440", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
  ["1024", { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 1 }],
  ["768", { viewport: { width: 768, height: 1024 }, ...touch }],
  ["390", { viewport: { width: 390, height: 844 }, ...touch }],
];
const PAGES = ["", "contes/", "lexique/", "en-classe/", "a-propos/"];
const results = { site: SITE, checks: [], notes: {} };

function check(name, pass, detail = "") {
  results.checks.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
}

/** Records, in every page of the context, how it was revealed and how much its layout shifted. */
const PROBE = () => {
  window.__reveal = null;
  window.__cls = 0;
  window.addEventListener("pagereveal", (event) => {
    const names = () =>
      document
        .getAnimations()
        .map((a) => a.effect?.pseudoElement ?? "")
        .filter((name) => name.startsWith("::view-transition"));
    window.__reveal = {
      transition: Boolean(event.viewTransition),
      filled: (document.querySelector("#page")?.childElementCount ?? 0) > 0,
      parts: [],
    };
    if (event.viewTransition)
      void event.viewTransition.ready.then(() => (window.__reveal.parts = [...new Set(names())]));
  });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value;
  }).observe({ type: "layout-shift", buffered: true });
};

/** Timed frames of the window, from now. */
async function frames(p, name, times) {
  const started = Date.now();
  for (const at of times) {
    await p.waitForTimeout(Math.max(0, at - (Date.now() - started)));
    await p.screenshot({
      path: `${OUT}${name}-${String(at).padStart(4, "0")}ms.jpg`,
      type: "jpeg",
      quality: 72,
    });
  }
}

const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL ?? "chrome",
  headless: process.env.HEADED !== "1",
  args: GPU,
  env: GPU_ENV,
});
try {
  for (const [name, options] of SIZES) {
    const keep = name === "1440" || name === "390";
    const ctx = await browser.newContext({
      ...options,
      ...(keep ? { recordVideo: { dir: `${OUT}video-${name}/`, size: options.viewport } } : {}),
    });
    await ctx.addInitScript(PROBE);
    const p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));

    // Text rising in on the first display.
    await p.goto(SITE, { waitUntil: "commit" });
    await p.waitForSelector(".hero h1");
    const entering = await p.evaluate(() => {
      const of = (selector) =>
        document
          .querySelector(selector)
          .getAnimations()
          .map((a) => a.animationName);
      return {
        enter: document.querySelector("#page").hasAttribute("data-enter"),
        h1: of(".hero h1"),
        accent: of(".hero h1 .accent"),
        gloss: of(".hero-gloss"),
        view: of(".hero-view"),
      };
    });
    check(
      `${name}: on the first display the motto, its accent, the French line and the scene rise in, one after the other`,
      entering.enter &&
        entering.h1.includes("rise") &&
        entering.accent.includes("rise") &&
        entering.gloss.includes("rise") &&
        entering.view.includes("slide-up"),
      JSON.stringify(entering),
    );
    if (keep) await frames(p, `enter-${name}`, [0, 120, 260, 420, 700]);
    await p.waitForLoadState("load");
    await p.waitForTimeout(900);

    // Blocks revealed as they enter the window.
    const reveal = () =>
      p.evaluate(() =>
        [...document.querySelectorAll("main [data-reveal]")].map((el) => ({
          shown: el.hasAttribute("data-revealed"),
          opacity: Number(getComputedStyle(el).opacity),
          below: el.getBoundingClientRect().top > innerHeight,
        })),
      );
    const before = await reveal();
    const waiting = before.filter((b) => b.below);
    check(
      `${name}: blocks below the window wait, unseen`,
      waiting.length > 0 && waiting.every((b) => !b.shown && b.opacity === 0),
      `${waiting.length} of ${before.length}`,
    );
    const height = await p.evaluate(() => document.documentElement.scrollHeight);
    let shot = 0;
    for (let y = 0; y < height; y += 260) {
      await p.mouse.wheel(0, 260);
      await p.waitForTimeout(170);
      if (keep && shot < 9)
        await p.screenshot({
          path: `${OUT}scroll-${name}-${String(shot++).padStart(2, "0")}.jpg`,
          type: "jpeg",
          quality: 72,
        });
    }
    await p.waitForTimeout(900);
    const after = await reveal();
    check(
      `${name}: every block has risen in once the page is scrolled through`,
      after.every((b) => b.shown && b.opacity === 1),
      `${after.filter((b) => b.shown).length} of ${after.length}`,
    );
    check(
      `${name}: scrolling is the browser's own (the page reaches its foot)`,
      await p.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2),
    );

    // A change of language draws the page again: nothing replays, nothing hides.
    await p.evaluate(() => window.scrollTo(0, 0));
    if (await p.locator(".site-menu-toggle").isVisible()) await p.click(".site-menu-toggle");
    await p.click('.site-nav [data-lang="gcf"]');
    const again = await p.evaluate(() => ({
      enter: document.querySelector("#page").hasAttribute("data-enter"),
      hidden: [...document.querySelectorAll("[data-reveal]")].filter(
        (el) => !el.hasAttribute("data-revealed"),
      ).length,
    }));
    check(
      `${name}: drawn again for another language, the page shows everything at once`,
      !again.enter && again.hidden === 0,
      JSON.stringify(again),
    );
    await p.click('.site-nav [data-lang="fr"]');
    if (await p.locator("#site-menu[data-open]").count()) await p.keyboard.press("Escape");

    // Change of page: the old one lifts away, the new one rises in, the bar stays.
    const go = async (href) => {
      if (await p.locator(".site-menu-toggle").isVisible()) await p.click(".site-menu-toggle");
      const shots = keep
        ? frames(p, `page-${name}${href.replaceAll("/", "-")}`, [60, 160, 300])
        : 0;
      await Promise.all([p.waitForURL(`**${href}`), p.click(`.site-links a[href="${href}"]`)]);
      await shots;
      await p.waitForTimeout(500);
      return p.evaluate(() => window.__reveal);
    };
    for (const href of ["/contes/", "/lexique/", "/en-classe/"]) {
      const seen = await go(href);
      check(
        `${name}: to ${href} — a view transition over a page already drawn, the navigation bar as its own part`,
        seen?.transition &&
          seen.filled &&
          seen.parts.some((part) => part.includes("(site-nav)")) &&
          seen.parts.some((part) => part.includes("(root)")),
        JSON.stringify(seen),
      );
    }
    await p.goto(SITE + "a-propos/");
    await p.waitForTimeout(300);
    await Promise.all([p.waitForURL(SITE), p.click(".site-nav .site-brand")]);
    await p.waitForTimeout(500);
    const home = await p.evaluate(() => window.__reveal);
    check(
      `${name}: back to the home — a view transition over a page already drawn`,
      home?.transition && home.filled,
      JSON.stringify(home),
    );

    // « Explorer l'arbre en 3D »: the framed scene grows to the window, and comes back.
    await p.waitForLoadState("load");
    const live = await p
      .waitForSelector(".hero-stage.is-ready canvas", { timeout: 9000 })
      .then(() => true)
      .catch(() => false);
    // Not alive at rest but its stage in the frame: the tree starts when asked for (touch).
    const asked = !live && (await p.locator(".hero-stage-slot .hero-stage").count()) === 1;
    results.notes[`${name} hero`] = live
      ? "live at rest"
      : asked
        ? "still, live when opened"
        : "still";
    if (live || asked) {
      /** Follows the stage frame by frame for `ms`: its box, its clip, its interface. */
      const follow = (ms) =>
        p.evaluate(
          (span) =>
            new Promise((resolve) => {
              const stage = document.querySelector(".hero-stage");
              const seen = [];
              const started = performance.now();
              const tick = () => {
                const box = stage.getBoundingClientRect();
                const ui = stage.querySelector(".tree-bar");
                const overlay = stage.querySelector(".tree-overlay");
                seen.push({
                  t: Math.round(performance.now() - started),
                  w: Math.round(box.width),
                  h: Math.round(box.height),
                  clip: getComputedStyle(stage).clipPath,
                  ui: ui ? Number(getComputedStyle(ui).opacity) : -1,
                  hud:
                    overlay && getComputedStyle(overlay).display !== "none"
                      ? Number(getComputedStyle(overlay).opacity)
                      : -1,
                  dark: document.documentElement.classList.contains("tree-page"),
                  canvas: stage.querySelector("canvas")?.width ?? 0,
                });
                if (performance.now() - started < span) requestAnimationFrame(tick);
                else resolve(seen);
              };
              requestAnimationFrame(tick);
            }),
          ms,
        );
      const clipOf = (text) => (/inset\(([^)]*)\)/.exec(text)?.[1] ?? "").split(" ").slice(0, 4);
      const start = await p.evaluate(() => {
        const frame = document.querySelector(".hero-scene").getBoundingClientRect();
        return { w: Math.round(frame.width), h: Math.round(frame.height) };
      });
      const growing = follow(asked ? 5000 : 1300);
      const shots = keep
        ? frames(
            p,
            `explore-open-${name}`,
            asked
              ? [0, 100, 200, 300, 400, 500, 600, 700, 900, 1200, 1600, 2000, 2600, 3400]
              : [0, 100, 200, 300, 400, 500, 600, 700, 900, 1200],
          )
        : 0;
      // On a touch screen the way in is a tap on the framed scene itself (R5.1).
      if (asked) await p.locator(".hero-scene").tap({ position: { x: 90, y: 90 } });
      else await p.click(".hero-cta a");
      const all = await growing;
      await shots;
      if (asked) {
        const woke = all.find((f) => f.canvas > 0);
        results.notes[`${name} tree drawn after the tap`] = `${woke?.t ?? "never"} ms`;
        check(
          `${name}: opening — the tree starts only once the picture fills the window, and comes alive there`,
          woke && woke.w === options.viewport.width && all[all.length - 1].canvas > 0,
          `first canvas at ${woke?.t} ms, stage ${woke?.w} px wide`,
        );
      }
      // The frames from the click on: the stage out of the frame, clipped to the frame's window.
      const grown = all.slice(all.findIndex((f) => f.clip !== "none"));
      const moving = grown.filter((f) => f.w < options.viewport.width);
      const widths = grown.map((f) => f.w);
      check(
        `${name}: opening — the scene grows without a step back, from the frame's own window to the whole one`,
        widths.every((w, i) => i === 0 || w >= widths[i - 1] - 1) &&
          widths[widths.length - 1] === options.viewport.width &&
          // The frame's window: cut into the scene on a wide frame, its rounded corners on a square one.
          (parseFloat(clipOf(grown[0].clip)[0]) > 0 || /round [1-9]/.test(grown[0].clip)) &&
          grown[grown.length - 1].clip === "none",
        `${widths[0]} → ${widths[widths.length - 1]} px in ${moving.length} frames; first clip ${clipOf(grown[0].clip).join(" ")} (frame ${start.w}×${start.h})`,
      );
      const steps = widths.slice(1).map((w, i) => w - widths[i]);
      check(
        `${name}: opening — no jump: the largest step between two frames stays small`,
        Math.max(...steps) < options.viewport.width * 0.08,
        `largest step ${Math.max(...steps)} px`,
      );
      check(
        `${name}: opening — the tree's interface is unseen while the scene grows, then fades in; the page behind stays the home until it is covered`,
        moving.length > 10 &&
          moving.every((f) => f.ui <= 0 && f.hud <= 0 && !f.dark) &&
          grown[grown.length - 1].ui === 1 &&
          grown[grown.length - 1].hud === 1 &&
          grown[grown.length - 1].dark,
        JSON.stringify(grown.filter((_, i) => i % 10 === 0).map((f) => [f.t, f.w, f.ui, f.hud])),
      );
      await p.waitForSelector(".hero-stage .tree-bar", { timeout: 20000 });
      await p.waitForTimeout(600);
      const shrinking = follow(1500);
      const back = keep
        ? frames(p, `explore-close-${name}`, [0, 100, 200, 300, 400, 500, 600, 700, 900, 1200])
        : 0;
      await p.goBack();
      const shrunk = await shrinking;
      await back;
      const sizes = shrunk.map((f) => f.w);
      const firstMove = shrunk.findIndex((f) => f.w < options.viewport.width);
      check(
        `${name}: closing — the interface fades out first, then the scene shrinks without a step back into the frame's window`,
        firstMove > 2 &&
          shrunk[firstMove - 1].ui < 0.2 &&
          sizes.every((w, i) => i === 0 || w <= sizes[i - 1] + 1) &&
          (await p.evaluate(
            () =>
              document.querySelector(".hero-stage").parentElement.className === "hero-stage-slot",
          )),
        `${sizes[0]} → ${sizes[sizes.length - 1]} px; shrink starts at ${shrunk[firstMove]?.t} ms`,
      );
      const last = shrunk.filter((f) => f.clip !== "none").pop();
      const frame = await p.evaluate(() => {
        const scene = document.querySelector(".hero-scene");
        const edge = parseFloat(getComputedStyle(scene).borderTopWidth);
        const outer = scene.getBoundingClientRect();
        const slot = document.querySelector(".hero-stage-slot").getBoundingClientRect();
        return Math.round(outer.top + edge - slot.top);
      });
      check(
        `${name}: closing — it lands on the frame's own window: no snap at the end`,
        last && Math.abs(parseFloat(clipOf(last.clip)[0]) - frame) <= 2,
        `clip top ${clipOf(last?.clip ?? "")[0]} for a frame window at ${frame}px`,
      );
    } else {
      const shots = keep
        ? frames(p, `explore-open-${name}`, [60, 160, 260, 360, 460, 600, 900])
        : 0;
      await Promise.all([p.waitForURL("**/arbre/"), p.click(".hero-cta a")]);
      await shots;
      const opened = await p.evaluate(() => window.__reveal);
      check(
        `${name}: opening — a change of page where the framed picture grows to the window (a part named « scene »)`,
        opened?.transition && opened.parts.some((part) => part.includes("group(scene)")),
        JSON.stringify(opened),
      );
      await p.waitForSelector(".loader", { state: "detached", timeout: 30000 });
      await p.waitForTimeout(500);
      const back = keep
        ? frames(p, `explore-close-${name}`, [60, 160, 260, 360, 460, 600, 900])
        : 0;
      await Promise.all([p.waitForURL(SITE), p.click(".tree-bar-home")]);
      await back;
      await p.waitForTimeout(400);
      const closed = await p.evaluate(() => window.__reveal);
      check(
        `${name}: closing — the tree's picture shrinks back into the frame (a part named « scene »), over a home already drawn`,
        closed?.transition &&
          closed.filled &&
          closed.parts.some((part) => part.includes("group(scene)")),
        JSON.stringify(closed),
      );
    }

    // Layout shift, page by page, through the entrance and a scroll to the foot.
    const shifts = {};
    for (const path of PAGES) {
      await p.goto(SITE + path, { waitUntil: "load" });
      await p.waitForTimeout(700);
      const high = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < high; y += 500) {
        await p.mouse.wheel(0, 500);
        await p.waitForTimeout(90);
      }
      await p.waitForTimeout(500);
      shifts[`/${path}`] = Math.round((await p.evaluate(() => window.__cls)) * 1000) / 1000;
    }
    results.notes[`${name} layout shift`] = shifts;
    check(
      `${name}: no layout shift from the motion on any page (CLS below 0.02)`,
      Object.values(shifts).every((value) => value < 0.02),
      JSON.stringify(shifts),
    );
    check(`${name}: no page error`, errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // Reduced motion: nothing hidden, nothing rising, no transition between pages.
  for (const [name, options] of [SIZES[0], SIZES[3]]) {
    const ctx = await browser.newContext({ ...options, reducedMotion: "reduce" });
    await ctx.addInitScript(PROBE);
    const p = await ctx.newPage();
    await p.goto(SITE, { waitUntil: "load" });
    const still = await p.evaluate(() => ({
      hidden: [...document.querySelectorAll("[data-reveal]")].filter(
        (el) => getComputedStyle(el).opacity !== "1" || getComputedStyle(el).translate !== "none",
      ).length,
      running: document.getAnimations().length,
    }));
    await p.screenshot({ path: `${OUT}reduced-${name}.jpg`, type: "jpeg", quality: 72 });
    // Into the tree by the framed picture: a change of page, a plain cross-fade, nothing growing.
    const tree = await p.evaluate(() => ({
      stage: document.querySelectorAll(".hero-stage, canvas").length,
    }));
    const way = p.locator(".hero-scene");
    await Promise.all([
      p.waitForURL("**/arbre/"),
      options.hasTouch ? way.tap({ position: { x: 90, y: 90 } }) : way.click(),
    ]);
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${OUT}reduced-open-${name}.jpg`, type: "jpeg", quality: 72 });
    const opened = await p.evaluate(() => window.__reveal);
    check(
      `${name}, reduced motion: the still picture stays, the frame leads to the tree page by a plain cross-fade`,
      tree.stage === 0 &&
        opened?.transition &&
        opened.parts.length > 0 &&
        opened.parts.every((part) => part.includes("(root)")),
      `${JSON.stringify(tree)} ${JSON.stringify(opened)}`,
    );
    await p.goto(SITE, { waitUntil: "load" });
    if (await p.locator(".site-menu-toggle").isVisible()) await p.click(".site-menu-toggle");
    await Promise.all([p.waitForURL("**/contes/"), p.click('.site-links a[href="/contes/"]')]);
    await p.waitForTimeout(300);
    const seen = await p.evaluate(() => window.__reveal);
    check(
      `${name}, reduced motion: every block shown at once, no animation, no transition between pages`,
      still.hidden === 0 && still.running === 0 && seen && !seen.transition,
      `${JSON.stringify(still)} ${JSON.stringify(seen)}`,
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
