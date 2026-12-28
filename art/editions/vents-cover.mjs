// Writes the cover of "La marchande de vents" (needs ImageMagick) from the owner's picture,
// vents-poster.png: the lettering painted on it is brushed out, the site sets the title over the
// drawing in the reader's language. Usage: node art/editions/vents-cover.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const at = (path) => new URL(path, import.meta.url).pathname;
const POSTER = at("./vents-poster.png");
const work = mkdtempSync(join(tmpdir(), "cover-"));
const [mask, ground, clean] = ["mask", "ground", "clean"].map((n) => join(work, `${n}.png`));
const magick = (...args) => execFileSync("magick", args);

// The lettering: whatever is dark in the upper part, a little fattened to take its soft edge.
magick(
  ...[POSTER, "-crop", "1122x450+0+0", "+repage", "-colorspace", "Gray"],
  ...["-threshold", "48%", "-negate", "-morphology", "Dilate", "Disk:9", "-blur", "0x3"],
  ...["-background", "black", "-extent", "1122x1402", mask],
);
// The bare wall above the title, mirrored down as many times as the lettering is high.
magick(
  ...[POSTER, "-crop", "1122x90+0+0", "+repage"],
  ...["(", "+clone", "-flip", ")", "-append"],
  ...["(", "+clone", ")", "-append", "(", "+clone", ")", "-append"],
  ...["-background", "none", "-extent", "1122x1402", ground],
);
magick(POSTER, ground, mask, "-composite", clean);
for (const width of [360, 720]) {
  const to = at(`../../src/books/marchande-vents/cover/${width}.webp`);
  magick(clean, "-resize", `${width}x`, "-strip", "-quality", "86", to);
  console.log(to);
}
