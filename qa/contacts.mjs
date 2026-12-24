// The garden tales: nobody passes through anybody, anything or any wall (needs `vite`
// dev). Every contact is listed with the person, the part of the body, what it goes through and when.
// Usage: [SITE=http://127.0.0.1:5199/] [BOOK=mila-nwel] [PAGES=9] [RATE=6] [QA_CHANNEL=chrome] node qa/contacts.mjs
import { chromium } from "@playwright/test";

const SITE = (process.env.SITE ?? "http://127.0.0.1:5199/").replace(/\/?$/, "/");
const BOOK = process.env.BOOK ?? "mila-nwel";
const PAGES = (process.env.PAGES ?? "1,2,3,4,5,6,7,8,9,10,11,12").split(",").map(Number);
const RATE = Number(process.env.RATE ?? 6);
const browser = await chromium.launch({
  args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=gl-egl"],
  channel: process.env.QA_CHANNEL || undefined,
});
let count = 0;
try {
  await Promise.all(
    [0, 1, 2, 3].map(async (lane) => {
      const page = await browser.newPage({ viewport: { width: 320, height: 200 } });
      await page.goto(`${SITE}qa/calebassier/index.html?book=${BOOK}`);
      await page.waitForFunction(() => window.__cal, null, { timeout: 60000 });
      await page.evaluate(() => window.__cal.ready.then((api) => void (window.__api = api)));
      for (const n of PAGES.filter((_, i) => i % 4 === lane)) {
        const found = await page.evaluate(
          async ([index, rate]) => {
            const { contacts } = await import("/qa/calebassier/contacts.js");
            return contacts(window.__api, index, rate);
          },
          [n - 1, RATE],
        );
        count += found.length;
        console.log(
          `p${String(n).padStart(2, "0")} ${found.length ? "\n  " + found.join("\n  ") : "ok"}`,
        );
      }
    }),
  );
} finally {
  await browser.close();
}
process.exitCode = count ? 1 : 0;
