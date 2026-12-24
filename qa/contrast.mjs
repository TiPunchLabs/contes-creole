// WCAG contrast of the house's palette. Usage: node qa/contrast.mjs   (OUT=dir)
// The colours are read from src/shared/theme/edition.css; exit 1 when a pair is under its minimum.
// The text over the tales' scenes is measured on the page itself (calebassier.mjs, ONLY=contrast).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(new URL("../src/shared/theme/edition.css", import.meta.url), "utf8");
const T = Object.fromEntries(
  [...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]),
);

/** Relative luminance of a #rrggbb colour. */
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const pairs = [
  ["titles, text, menu", "encre", "papier", 4.5],
  ["second-rank text", "encre-douce", "papier", 4.5],
  ["links, language in use", "accent", "papier", 4.5],
  ["focus ring", "accent", "papier", 3],
  ["text on linen", "encre", "lin", 4.5],
  ["second-rank text on linen", "encre-douce", "lin", 4.5],
  ["links on linen", "accent", "lin", 4.5],
  ["button text", "papier", "encre", 4.5],
  ["arrows on their accent disc", "papier", "accent", 4.5],
  ["accent on the ink ground", "accent-clair", "encre", 4.5],
  ["text on sand", "encre", "sable", 4.5],
  ["reference: the rules (never text)", "filet", "papier", null],
];
let fail = 0;
const rows = pairs.map(([use, fg, bg, min]) => {
  const r = Number(ratio(T[fg], T[bg]).toFixed(2));
  const status = min === null ? "INFO" : r >= min ? "PASS" : "FAIL";
  if (status === "FAIL") fail++;
  console.log(`${status}  ${r}  (min ${min ?? "-"})  ${fg} on ${bg}: ${use}`);
  return { use, fg, bg, ratio: r, min, status };
});
const out = process.env.OUT ?? new URL("./out/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "contrast.json"), JSON.stringify(rows, null, 2));
process.exit(fail ? 1 : 0);
