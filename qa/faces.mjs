// Close portraits (front, three quarters, profile, back) of everybody in the two garden tales, to judge
// the faces (needs `vite` dev). Usage: OUT=dir [SITE=…] [WHO=mila,yaya] [QA_CHANNEL=chrome] node qa/faces.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const SITE = (process.env.SITE ?? "http://127.0.0.1:5199/").replace(/\/?$/, "/");
const OUT = process.env.OUT ?? new URL("./out/faces", import.meta.url).pathname;
const WHO = process.env.WHO?.split(",");
/** Book, page and instant at which each is met. */
const MET = [
  ["mila-calebassier", 11, 13, ["mila", "ninon"]],
  ["mila-nwel", 1, 0.5, ["mila", "yaya", "cousin"]],
  ["mila-nwel", 8, 9, ["player", "lise"]],
  ["mila-nwel", 10, 14, ["boy", "tall", "small", "guest", "jo", "friend", "neighbour"]],
  ["marchande-vents", 0, 99, ["naila", "seller", "mother"]],
  ["marchande-vents", 11, 99, ["mila"]],
];
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"],
  channel: process.env.QA_CHANNEL || undefined,
});
try {
  await Promise.all(
    MET.map(async ([book, index, at, names]) => {
      const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
      await page.goto(`${SITE}qa/calebassier/index.html?book=${book}`);
      await page.waitForFunction(() => window.__cal, null, { timeout: 60000 });
      const shots = await page.evaluate(
        async ([n, t, who]) => {
          const api = await window.__cal.ready;
          const { portrait } = await import("/qa/calebassier/portraits.js");
          api.seek(n, t);
          await new Promise((done) => setTimeout(done, 400));
          const out = {};
          for (const name of who) {
            const figure = api.scene.getObjectByName(name);
            if (figure?.visible) out[name] = portrait(api.scene, figure, 0.2);
          }
          return out;
        },
        [index, at, names.filter((n) => !WHO || WHO.includes(n))],
      );
      for (const [name, url] of Object.entries(shots))
        writeFileSync(`${OUT}/${book}-${name}.png`, Buffer.from(url.split(",")[1], "base64"));
      await page.close();
    }),
  );
} finally {
  await browser.close();
}
