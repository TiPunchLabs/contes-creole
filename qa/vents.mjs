// « La marchande mystérieuse » read through the app, on the GPU: every page in the four languages on
// three screens (nothing cut, no console error), keyboard, buttons, touch, replay, hidden text,
// motion, and what is left after going back to the library.
// Usage: pnpm build && pnpm exec vite preview --port 4199 --strictPort   (in another shell), then
//        [SITE=url] [OUT=folder] [QA_CHANNEL=chrome] node qa/vents.mjs
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SITE = (process.env.SITE ?? "http://localhost:4199/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? "qa/out/vents";
mkdirSync(OUT, { recursive: true });
const TALE = "marchande-vents";
const SCREENS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: {
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
  landscape: {
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
  small: {
    viewport: { width: 320, height: 568 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  },
};
const browser = await chromium.launch({
  channel: process.env.QA_CHANNEL || undefined,
  args: ["--use-gl=angle", "--use-angle=gl-egl", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass: Boolean(pass), detail: String(detail) });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail === "" ? "" : ` — ${detail}`}`);
};
const id = (n) => `p${String(n).padStart(2, "0")}`;

async function open(screen, lang, motion = "reduce") {
  const context = await browser.newContext({ ...SCREENS[screen], reducedMotion: motion });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(m.text()));
  await page.goto(`${SITE}lire/?conte=${TALE}&lire=${lang}`);
  await page.waitForSelector("canvas[data-page]", { timeout: 60000 });
  await page.waitForSelector(".app-veil", { state: "hidden", timeout: 60000 });
  return { context, page, errors };
}
const settled = (page, n) =>
  page.waitForFunction(
    (pid) => {
      const c = document.querySelector("canvas[data-page]");
      return c?.dataset.page === pid && c.dataset.settled === "true";
    },
    id(n),
    { timeout: 60000 },
  );
const cardState = (page) =>
  page.evaluate(() => {
    const card = document.querySelector(".reading-card");
    const box = card.getBoundingClientRect();
    return {
      over: card.scrollHeight - card.clientHeight,
      wide: card.scrollWidth - card.clientWidth,
      scrolls: getComputedStyle(card).overflowY === "auto",
      bottom: Math.round(box.bottom),
      text: card.textContent.replace(/\s+/g, " ").trim().slice(0, 60),
    };
  });

for (const screen of Object.keys(SCREENS)) {
  for (const lang of ["gcf", "fr", "en", "es"]) {
    const { context, page, errors } = await open(screen, lang);
    const cut = [];
    for (let n = 1; n <= 12; n++) {
      if (n > 1) await page.locator(".reading-next").click();
      await settled(page, n);
      await page.waitForTimeout(1600);
      const card = await cardState(page);
      if (card.wide > 1 || card.over > 1)
        cut.push(`${id(n)}:+${card.over}px${card.scrolls ? " (scrolls)" : ""}`);
      if (lang === "fr" || (lang === "gcf" && screen === "phone")) {
        await page.screenshot({ path: join(OUT, `${id(n)}-${screen}-${lang}.png`) });
      }
    }
    check(
      `${screen} ${lang}: twelve pages, text whole`,
      cut.every((c) => c.includes("scrolls")),
      cut.join(" ") || "none over",
    );
    check(`${screen} ${lang}: console clean`, errors.length === 0, errors.slice(0, 3).join(" | "));
    await context.close();
  }
}

{
  const { context, page, errors } = await open("desktop", "fr", "no-preference");
  await settled(page, 1);
  check("motion: page 1 plays and settles", true);
  await page.keyboard.press("ArrowRight");
  await settled(page, 2);
  await page.keyboard.press("ArrowLeft");
  await settled(page, 1);
  check("keyboard: forward and back", true);
  for (let n = 2; n <= 6; n++) {
    await page.locator(".reading-next").click();
    await page.waitForTimeout(250);
  }
  await settled(page, 6);
  await page.locator(".reading-prev").click();
  await settled(page, 5);
  await page.locator(".reading-next").click();
  await settled(page, 6);
  check("replay: 5, 6, back and again", true);
  await page.locator(".reading-prev").click();
  await page.locator(".reading-next").click();
  await page.locator(".reading-next").click();
  await page.locator(".reading-next").click();
  await settled(page, 8);
  await page.waitForTimeout(500);
  await page.locator(".reading-toggle").click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: join(OUT, "p08-desktop-scene-only.png") });
  check("scene only: text hidden", !(await page.locator(".reading-card").isVisible()));
  await page.locator(".reading-toggle").click();
  await page.locator(".reading-back").click();
  await page.waitForTimeout(2500);
  check(
    "back: the library, no canvas of the tale left",
    (await page.locator("canvas[data-page]").count()) === 0,
    page.url(),
  );
  check("motion: console clean", errors.length === 0, errors.slice(0, 3).join(" | "));
  await context.close();
}

{
  const { context, page, errors } = await open("phone", "gcf");
  await settled(page, 1);
  const touch = await context.newCDPSession(page);
  const swipe = async (from, to) => {
    const at = (x) => [{ x, y: 640 }];
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(from) });
    for (let i = 1; i <= 8; i++)
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: at(from + ((to - from) * i) / 8),
      });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await swipe(330, 60);
  await settled(page, 2);
  await swipe(60, 330);
  await settled(page, 1);
  check("touch: swipe forward and back", true);
  check("touch: console clean", errors.length === 0, errors.slice(0, 3).join(" | "));
  await context.close();
}

await browser.close();
writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 2));
process.exitCode = results.every((r) => r.pass) ? 0 : 1;
