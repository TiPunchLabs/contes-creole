import type { ReadingLang } from "@app/languages";
import type { CoverDesign } from "@app/contract";
import { ICON_ARROW, esc, whole } from "./layout";
import { readHref } from "./links";
import type { SiteLang } from "./sections";
import { STRINGS } from "./strings";
import type { Tale } from "./tales";

/** Width a volume is shown at, for the browser to choose the drawing: see `.volume` in site.css. */
const SIZES = "(max-width: 56rem) 28vw, 19rem";

/** The hue of `colour` (#rrggbb), in degrees. */
export function hue(colour: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  if (!span) return 0;
  const turn = max === r ? (g - b) / span : max === g ? 2 + (b - r) / span : 4 + (r - g) / span;
  return Math.round((turn * 60 + 360) % 360);
}

/**
 * The grounds a tale lends to what surrounds its cover: its cloth's hue, as light for every tale
 * whatever the depth of the cloth, and paler still for the page behind.
 */
export const grounds = ({ cloth }: CoverDesign): string =>
  `--fond:hsl(${hue(cloth)} 40% 85%);--fond-pale:hsl(${hue(cloth)} 50% 94%)`;

/** The cover's own values, read by `.volume` in site.css. */
function binding({ cloth, ink, title }: CoverDesign): string {
  const at = `--tl:${title.left}%;--tt:${title.top}%;--tw:${title.width}%;--ts:${title.size}cqi`;
  return `--cloth:${cloth};--ink:${ink};${at};--tr:${title.tilt ?? 0}deg`;
}

/**
 * A tale as a bound volume: the cloth and its drawing, the title set over it in the reader's
 * language, the spine and the shade in CSS. Decoration: the link around it names the tale.
 */
export function volume(tale: Tale, lang: SiteLang, eager = false): string {
  const { cover } = tale;
  const title = tale.titles[lang];
  const largest = cover.art?.at(-1);
  const art = largest
    ? `<img src="${largest.url}" srcset="${cover.art?.map((art) => `${art.url} ${art.width}w`).join(", ")}" sizes="${SIZES}" width="${largest.width}" height="${largest.width * 1.25}" alt="" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`
    : "";
  return `<span class="volume" style="${binding(cover)}" aria-hidden="true"><span class="volume-board">${art}<span class="volume-title is-${cover.lettering}" lang="${title.lang}">${esc(title.text)}</span></span></span>`;
}

/** The flag of an original creation, a tale not generated with AI; the about page explains it. */
export const originalFlag = (lang: SiteLang): string =>
  `<span class="fanion">${esc(STRINGS[lang].original)}</span>`;

/**
 * A tale on a shelf: one link, its volume and its caption, opening the tale to read in `reading`.
 * `beside` follows the link inside the item. The title is always in the caption: seen beside the
 * small volume of a list, heard only where the large cover already shows it. The item is a panel
 * tinted with the tale's own cloth.
 */
export function album(
  tale: Tale,
  lang: SiteLang,
  options: { reading?: ReadingLang; eager?: boolean; beside?: string } = {},
): string {
  const { reading = lang, eager, beside = "" } = options;
  const title = tale.titles[lang];
  const { opening } = tale;
  const theme = `<p class="theme tag">${esc(tale.themes[lang])}</p>`;
  const pictures = opening
    ? ` data-wide="${esc(opening.wide)}" data-tall="${esc(opening.tall)}"`
    : "";
  return `
    <li class="shelf-item" data-tale="${esc(tale.id)}" style="${grounds(tale.cover)}">
      <a class="album" href="${esc(readHref(tale.id, reading))}"${pictures}>
        ${volume(tale, lang, eager)}
        <div class="legende">
          ${tale.original ? `<div class="labels">${theme}${originalFlag(lang)}</div>` : theme}
          <h2 class="album-title" lang="${title.lang}">${whole(title.text)}</h2>
          <span class="btn album-go">${esc(STRINGS[lang].readTale)}${ICON_ARROW}</span>
        </div>
      </a>${beside}
    </li>`;
}
