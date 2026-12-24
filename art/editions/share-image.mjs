// Makes the share image (public/og/pyebwa-a-konesans.jpg, 1200 x 630): the signature over the
// three latest books, taken from the built home so it always shows its covers.
// Usage: pnpm build && pnpm exec vite preview --port 4199 --strictPort   (in another shell), then
//        [SITE=url] [QA_CHANNEL=chrome] node art/editions/share-image.mjs ; rebuild afterwards.
import { chromium } from "@playwright/test";

const SITE = process.env.SITE ?? "http://localhost:4199/";
const OUT = new URL("../../public/og/pyebwa-a-konesans.jpg", import.meta.url).pathname;
const CSS = `
  html, body { overflow: hidden; }
  .partage { position: fixed; inset: 0; z-index: 99; display: grid; justify-items: center;
    align-content: center; gap: 30px; background: var(--papier); }
  .partage .signature { zoom: 1.45; justify-self: center; margin: 0; }
  .partage .books { display: flex; gap: 48px; }
  .partage .book { width: 288px; container-type: inline-size; }
`;

const browser = await chromium.launch({ channel: process.env.QA_CHANNEL || undefined });
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
await page.route(/umami/, (route) => route.abort());
await page.goto(SITE, { waitUntil: "load" });
await page.addStyleTag({ content: CSS });
await page.evaluate(async () => {
  const sheet = document.createElement("div");
  sheet.className = "partage";
  const books = document.createElement("div");
  books.className = "books";
  for (const volume of document.querySelectorAll(".album .volume")) {
    const book = document.createElement("div");
    book.className = "book";
    const copy = volume.cloneNode(true);
    for (const img of copy.querySelectorAll("img")) img.sizes = "720px";
    book.append(copy);
    books.append(book);
  }
  const signature = document.querySelector(".signature").cloneNode(true);
  // On paper here: the emblem in ink, not the header's light one.
  signature.querySelector("img").src = "/brand/embleme.svg";
  sheet.append(signature, books);
  document.body.append(sheet);
  await Promise.all([...sheet.querySelectorAll("img")].map((img) => img.decode()));
  await document.fonts.ready;
});
await page.waitForTimeout(500);
await page.screenshot({ path: OUT, type: "jpeg", quality: 86 });
await browser.close();
console.log(OUT);
