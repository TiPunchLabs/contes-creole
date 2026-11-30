import { PICTURES, WIDTHS } from "./character-pictures";

/** A picture of Konpè Lapen or Konpè Zanba: a render of his 3D model in the tree scene. */
export type CharacterPicture = keyof typeof PICTURES;

const url = (name: CharacterPicture, width: number, format: "avif" | "webp"): string =>
  `/characters/${name}-${width}.${format}`;

const srcset = (name: CharacterPicture, format: "avif" | "webp"): string =>
  WIDTHS.map((width) => `${url(name, width, format)} ${width}w`).join(", ");

/**
 * One of the two characters as a guide on a page: the picture `name` (made by
 * `qa/characters.mjs` from the models of `src/tree/scene/critters/`; the pictures must be published
 * at `/characters/` for these addresses to answer, see ../README.md), shown about `sizes` wide.
 * Decorative: the page's text does not depend on it. `eager` for the one at the top of a page.
 */
export function character(name: CharacterPicture, sizes: string, eager = false): string {
  const { width, height } = PICTURES[name];
  const who = name.split("-")[0];
  return `<picture class="character character-${who}">
    <source type="image/avif" srcset="${srcset(name, "avif")}" sizes="${sizes}">
    <source type="image/webp" srcset="${srcset(name, "webp")}" sizes="${sizes}">
    <img src="${url(name, 480, "webp")}" alt="" width="${width}" height="${height}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>
  </picture>`;
}
