// The site's pages and the way into a tale, on the built site. One line per check, exit 1 on a miss.
// Usage: [SITE=url] [OUT=dir] [ENGINE=chromium|firefox] [ONLY=pages,opening,fallbacks,links]
//        [QA_CHANNEL=chrome] node qa/site.mjs
//   pages      every page at 1440, 1024, 768, 390 and 320 px, then 200 % zoom, in the four languages:
//              no sideways scroll, one h1, headings in order, targets of 44 px, text contrast
//   opening    click, keyboard, double press, new tab, Escape, back, forward, reload
//   fallbacks  reduced motion, missing pictures, slow network, no WebGL, no script
//   links      the former addresses of the tales, unknown tales, every link of every page
import { chromium, firefox } from "@playwright/test";
import { bookClosed } from "./lib/tale.mjs";
import { mkdirSync, writeFileSync } from "node:fs";

const SITE = process.env.SITE ?? "http://localhost:4199/";
const OUT = (process.env.OUT ?? new URL("./out/site/", import.meta.url).pathname).replace(
  /\/?$/,
  "/",
);
const ENGINE = process.env.ENGINE ?? "chromium";
const ONLY = (process.env.ONLY ?? "pages,opening,fallbacks,links").split(",");
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (run, name, pass, detail = "") => {
  results.push({ run, name, pass: Boolean(pass), detail });
  console.log(`${pass ? "PASS" : "FAIL"} ${run} ${name}${detail ? ` (${detail})` : ""}`);
};
const at = (path) => new URL(path, SITE).href;
const ROUTES = [
  "/",
  "/contes/",
  "/proverbes/",
  "/en-classe/",
  "/contact/?objet=classe",
  "/contact/merci/",
  "/a-propos/",
  "/contes/mila/",
  "/contes/mila-nwel/",
  "/contes/marchande-vents/",
  "/rien",
];
const phone = (width, height) =>
  ENGINE === "firefox"
    ? { viewport: { width, height }, hasTouch: true }
    : { viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const SCREENS = {
  1440: { viewport: { width: 1440, height: 900 } },
  1024: { viewport: { width: 1024, height: 768 } },
  768: { viewport: { width: 768, height: 1024 } },
  390: phone(390, 844),
  320: phone(320, 568),
  // 200 % zoom of a 1280 px window: half its CSS pixels.
  "zoom-200": { viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 },
};

/** A page with its errors collected; QA visits stay out of the audience statistics. */
async function open(browser, context = {}, lang = "fr") {
  const ctx = await browser.newContext(context);
  await ctx.route(/umami\.is/, (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  await ctx.addInitScript((value) => {
    try {
      if (!localStorage.getItem("pyebwa:lang")) localStorage.setItem("pyebwa:lang", value);
    } catch {
      /* about:blank has no storage */
    }
  }, lang);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  return { ctx, p, errors };
}

/** What a page gets wrong, measured in the page. */
const audit = () => {
  const shown = (el) =>
    el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
  const rgb = (c) => (c.match(/[\d.]+/g) ?? []).map(Number);
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ground = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length === 3 || c[3] === 1) return c;
    }
    return [255, 255, 255];
  };
  const pale = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !shown(el) || el.closest(".volume, .sr-only, script, style"))
      continue;
    const cs = getComputedStyle(el);
    const [a, b] = [lum(rgb(cs.color)), lum(ground(el))].sort((x, y) => y - x);
    const big =
      parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && cs.fontWeight >= 600);
    const r = (a + 0.05) / (b + 0.05);
    if (r < (big ? 3 : 4.5)) pale.push(`${n.textContent.trim().slice(0, 24)} ${r.toFixed(2)}`);
  }
  const small = [...document.querySelectorAll("a, button, input, summary")]
    .filter((el) => shown(el) && !el.closest(".sr-only, .skip-link, p, dd, li:not([data-tale]) p"))
    // A choice is taken by its whole label.
    .map((el) => ({ el, r: (el.closest("label") ?? el).getBoundingClientRect() }))
    .filter(
      ({ el, r }) =>
        r.width > 2 &&
        r.bottom > 0 &&
        (r.height < 43.5 || r.width < 24) &&
        !el.matches(".skip, [href='#contenu']"),
    )
    .map(
      ({ el, r }) =>
        `${el.textContent.trim().slice(0, 20) || el.className} ${Math.round(r.width)}x${Math.round(r.height)}`,
    );
  const levels = [...document.querySelectorAll("h1,h2,h3,h4")]
    .filter(shown)
    .map((h) => Number(h.tagName[1]));
  const cut = [...document.querySelectorAll("h1,h2,h3,a,button,.volume-title,.album-title")]
    .filter(
      (el) =>
        shown(el) &&
        el.clientWidth > 2 &&
        el.scrollWidth > el.clientWidth + 2 &&
        getComputedStyle(el).display !== "inline",
    )
    .map((el) => el.textContent.trim().slice(0, 30));
  return {
    // Not innerWidth: a phone widens it to whatever overflows.
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    h1: levels.filter((l) => l === 1).length,
    jumps: levels.filter((l, i) => i && l - levels[i - 1] > 1).length,
    lang: document.documentElement.lang,
    pale,
    small,
    cut,
  };
};

async function pages(browser) {
  await Promise.all(
    Object.entries(SCREENS).map(async ([name, context]) => {
      for (const lang of ["fr", "gcf", "en", "es"]) {
        const { ctx, p, errors } = await open(browser, context, lang);
        for (const route of ROUTES) {
          await p.goto(at(route), { waitUntil: "load" });
          await p.waitForTimeout(150);
          const a = await p.evaluate(audit);
          const ok =
            a.sideways <= 0 &&
            a.h1 === 1 &&
            !a.jumps &&
            a.lang === lang &&
            !a.pale.length &&
            !a.small.length &&
            !a.cut.length;
          check(`pages-${name}-${lang}`, route, ok, ok ? "" : JSON.stringify(a));
        }
        const menu = p.locator(".menu-toggle, [aria-controls][aria-expanded]").first();
        await p.goto(at("/"));
        if (await menu.isVisible()) {
          await menu.focus();
          await p.keyboard.press("Enter");
          const opened = (await menu.getAttribute("aria-expanded")) === "true";
          await p.keyboard.press("Tab");
          await p.keyboard.press("Escape");
          const closed = (await menu.getAttribute("aria-expanded")) === "false";
          const back = await menu.evaluate((el) => el === document.activeElement);
          check(
            `pages-${name}-${lang}`,
            "menu-by-keyboard",
            opened && closed && back,
            `${opened} ${closed} ${back}`,
          );
        }
        check(`pages-${name}-${lang}`, "no-page-error", !errors.length, errors.join(" | "));
        await ctx.close();
      }
    }),
  );
}

/** A shared-reader tale among the three the home shows. */
const SHOWN = "mila-calebassier";
const book = (p, id = SHOWN) => p.locator(`[data-tale="${id}"] .album`);
const inTale = (p, id) =>
  p
    .waitForFunction((tale) => document.querySelector("#app")?.dataset.book === tale, id, {
      timeout: 40000,
    })
    .then(() => true)
    .catch(() => false);
const library = (p) =>
  p.evaluate(() => ({
    path: location.pathname,
    focus: document.activeElement?.closest("[data-tale]")?.dataset.tale ?? null,
    left: document.querySelectorAll(".livre-ouvert").length,
    hidden: [...document.querySelectorAll(".volume")].filter(
      (v) => getComputedStyle(v).visibility === "hidden",
    ).length,
  }));
const whole = (s) => s.left === 0 && s.hidden === 0;

async function opening(browser) {
  const run = "opening";
  const { ctx, p, errors } = await open(browser, SCREENS[1440]);
  await p.goto(at("/"));
  const entries = await p.evaluate(() => history.length);
  const t0 = Date.now();
  await book(p).dblclick();
  await p.waitForURL(/\/lire\//);
  check(
    run,
    "double-press-one-navigation",
    (await inTale(p, SHOWN)) && (await p.evaluate(() => history.length)) === entries + 1,
    `${Date.now() - t0} ms`,
  );
  await p.goBack();
  await p.waitForTimeout(300);
  await bookClosed(p);
  let s = await library(p);
  check(
    run,
    "browser-back-on-the-home-its-book-focused",
    s.path === "/" && s.focus === SHOWN && whole(s),
    JSON.stringify(s),
  );
  await p.goForward();
  check(run, "browser-forward-opens-the-tale", await inTale(p, SHOWN));
  await p.reload();
  check(run, "reload-keeps-the-tale", await inTale(p, SHOWN));

  await p.goto(at("/contes/"));
  await p.waitForLoadState("load");
  await book(p, "mila").focus();
  await p.keyboard.press("Enter");
  await p.waitForTimeout(250);
  const during = (await library(p)).left;
  check(run, "keyboard-opens-the-book", during === 1 && (await inTale(p, "mila")));
  await p.goto(at("/contes/"));
  await p.waitForLoadState("load");
  await book(p, "mila").click();
  await p.waitForTimeout(250);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(2200);
  s = await library(p);
  check(
    run,
    "escape-gives-the-book-back",
    s.path === "/contes/" && whole(s) && s.focus === "mila",
    JSON.stringify(s),
  );
  const [tab] = await Promise.all([
    ctx.waitForEvent("page"),
    book(p, "mila").click({ modifiers: ["ControlOrMeta"] }),
  ]);
  await tab.waitForURL(/\/lire\//);
  s = await library(p);
  check(run, "new-tab-leaves-the-page-alone", s.path === "/contes/" && whole(s), tab.url());
  await tab.close();
  await p.locator("input[type=search]").fill("kalbas");
  const shown = await p
    .locator("[data-tale]:visible")
    .evaluateAll((l) => l.map((e) => e.dataset.tale));
  check(run, "search-in-kreyol", shown.join() === "mila-calebassier", shown.join());

  // A tale's page: its openings behind their tabs, by click and by arrow; another tale opens from it.
  await p.goto(at("/contes/mila-nwel/"));
  const front = () =>
    p.evaluate(() => ({
      open: [...document.querySelectorAll(".tale-opening")]
        .filter((el) => el.getClientRects().length)
        .map((el) => el.lang)
        .join(),
      read: [...document.querySelectorAll(".tale-read")]
        .filter((el) => el.getClientRects().length)
        .map((el) => el.lang)
        .join(),
      focus: document.activeElement?.dataset.opening ?? null,
    }));
  const first = await front();
  await p.locator('[data-opening="gcf"]').click();
  const clicked = await front();
  await p.keyboard.press("ArrowRight");
  const arrowed = await front();
  check(
    run,
    "tale-page-tabs",
    [first, clicked, arrowed].every((state) => state.read === state.open) &&
      first.open === "fr" &&
      clicked.open === "gcf" &&
      clicked.focus === "gcf" &&
      arrowed.open === "fr" &&
      arrowed.focus === "fr",
    JSON.stringify([first, clicked, arrowed]),
  );
  await p.locator('.tale-others [data-tale="mila"] .album').click();
  check(run, "tale-page-opens-another-tale", await inTale(p, "mila"));
  check(run, "no-page-error", !errors.length, errors.join(" | "));
  await ctx.close();
}

async function fallbacks(browser) {
  const run = "fallbacks";
  await Promise.all([
    (async () => {
      const { ctx, p } = await open(browser, { ...SCREENS[1440], reducedMotion: "reduce" });
      await p.goto(at("/"));
      await p.waitForLoadState("load");
      await p.evaluate(() => {
        window.__books = 0;
        new MutationObserver(
          () => (window.__books += document.querySelectorAll(".livre-ouvert").length),
        ).observe(document.body, { childList: true });
      });
      const seen = p
        .evaluate(() => new Promise((r) => addEventListener("pagehide", () => r(window.__books))))
        .catch(() => 0);
      await book(p).click();
      check(run, "reduced-motion-goes-straight", (await inTale(p, SHOWN)) && !(await seen));
      await ctx.close();
    })(),
    (async () => {
      const { ctx, p, errors } = await open(browser, SCREENS[390]);
      await ctx.route(/\/(360|720|wide|tall)-[^/]*\.webp$/, (r) => r.abort());
      await p.goto(at("/"));
      await p.waitForTimeout(500);
      await p.screenshot({ path: `${OUT}missing-pictures.png` });
      const titles = await p.locator(".volume-title:visible").count();
      await book(p).tap();
      check(
        run,
        "missing-pictures-the-tale-opens",
        titles === 3 && (await inTale(p, SHOWN)) && !errors.length,
        `${titles} titles ${errors.join()}`,
      );
      await ctx.close();
    })(),
    (async () => {
      const { ctx, p } = await open(browser, SCREENS[390]);
      await p.goto(at("/"));
      await p.waitForLoadState("load");
      await ctx.route(/\.(js|css|woff2|webp|glb)$/, async (r) => {
        await new Promise((ok) => setTimeout(ok, 1500));
        await r.continue().catch(() => {});
      });
      await book(p, "mila-calebassier").tap();
      await p.waitForSelector(".app-veil.is-waiting", { timeout: 20000 });
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${OUT}slow-network.png` });
      const bar = p.locator(".app-loader-bar");
      const shown = await p.locator(".app-loader").evaluate((el) => getComputedStyle(el).opacity);
      const share = Number(await bar.getAttribute("aria-valuenow"));
      check(
        run,
        "slow-network-shows-a-percentage",
        shown === "1" && share < 100,
        `${share} %, opacity ${shown}`,
      );
      const opened = await inTale(p, "mila-calebassier");
      await p.locator(".app-loader").waitFor({ state: "hidden", timeout: 20000 });
      const end = await bar.getAttribute("aria-valuenow");
      check(run, "slow-network-waits-then-opens", opened && end === "100", `${end} %`);
      await ctx.close();
    })(),
    ...["ti-kannot", "mila", "mila-calebassier", "mila-nwel", "marchande-vents"].map(async (id) => {
      const { ctx, p } = await open(browser, SCREENS[390]);
      await ctx.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
          return /webgl/.test(kind) ? null : get.call(this, kind, ...rest);
        };
      });
      await p.goto(at(`/lire/?conte=${id}&lire=fr`));
      const opened = await inTale(p, id);
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `${OUT}no-webgl-${id}.png` });
      const next = p.locator(".reading-next:visible, .mila-next:visible");
      for (let i = 0; i < 11; i++) await next.click();
      const count = await p.locator(".reading-count:visible, .mila-count:visible").textContent();
      check(
        run,
        `no-webgl-${id}-read-to-the-end`,
        opened && count?.trim() === "12 / 12",
        count ?? "",
      );
      await ctx.close();
    }),
    (async () => {
      const { ctx, p } = await open(browser, { ...SCREENS[390], javaScriptEnabled: false });
      await p.goto(at("/"));
      const links = await p.locator("[data-tale] .album").count();
      await p.goto(at("/contes/mila/"));
      const openings = await p.locator(".tale-opening:visible").count();
      const reads = await p.locator(".tale-read:visible").count();
      check(
        run,
        "no-script-pages-stand",
        links === 3 && (await p.locator("h1").count()) === 1 && openings === 4 && reads === 4,
        `${openings} openings, ${reads} buttons`,
      );
      await ctx.close();
    })(),
  ]);
}

async function links(browser) {
  const run = "links";
  const { ctx, p } = await open(browser, SCREENS[1440], "gcf");
  const former = [
    ["?conte=ti-kannot&lire=fr", "/lire/?conte=ti-kannot&lire=fr"],
    ["?conte=mila&lire=fr", "/lire/?conte=mila&lire=fr"],
    ["?conte=mila-calebassier&lire=fr", "/lire/?conte=mila-calebassier&lire=fr"],
    [
      "?conte=mila-calebassier&lire=gcf&utm_source=x#a",
      "/lire/?conte=mila-calebassier&lire=gcf&utm_source=x#a",
    ],
    ["?conte=mila", "/lire/?conte=mila&lire=gcf"],
    ["", "/contes/"],
    ["?conte=nope&lire=fr", "/contes/"],
    ["?conte=zanba", "/contes/"],
  ];
  for (const [query, target] of former) {
    await p.goto(at("/arbre/" + query), { waitUntil: "commit" });
    const ok = await p
      .waitForFunction((t) => location.pathname + location.search + location.hash === t, target, {
        timeout: 20000,
      })
      .then(() => true)
      .catch(() => false);
    const id = /conte=([^&]*)/.exec(target)?.[1];
    const there = id ? await inTale(p, id) : true;
    check(run, `/arbre/${query}`, ok && there, p.url().replace(at("/"), "/"));
  }
  const seen = new Set();
  for (const route of ROUTES) {
    await p.goto(at(route));
    for (const href of await p.locator("a[href]").evaluateAll((l) => l.map((a) => a.href)))
      seen.add(href.split("#")[0]);
  }
  const mine = [...seen].filter((href) => href.startsWith(at("/")) && href !== at("/rien"));
  const dead = [];
  for (const href of mine) if (!(await ctx.request.get(href)).ok()) dead.push(href);
  check(
    run,
    "every-internal-link-answers",
    mine.length > 8 && !dead.length,
    `${mine.length} links; ${dead.join()}`,
  );
  await ctx.close();
}

const launch = {
  channel: ENGINE === "chromium" ? process.env.QA_CHANNEL || undefined : undefined,
  executablePath: process.env.QA_BROWSER || undefined,
  args:
    ENGINE === "chromium"
      ? ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"]
      : [],
};
const browser = await { chromium, firefox }[ENGINE].launch(launch);
console.log(ENGINE, browser.version());
const runs = { pages, opening, fallbacks, links };
await Promise.all(
  ONLY.map((name) =>
    runs[name](browser).catch((err) =>
      check(name, "run-completed", false, err.message.split("\n")[0]),
    ),
  ),
);
await browser.close();
writeFileSync(
  OUT + "results.json",
  JSON.stringify({ site: SITE, engine: ENGINE, results }, null, 2),
);
const failed = results.filter((r) => !r.pass).length;
console.log(`${results.length - failed}/${results.length} PASS`);
process.exit(failed ? 1 : 0);
