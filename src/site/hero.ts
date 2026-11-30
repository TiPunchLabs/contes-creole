/** Where the home page frames its scene as a square instead of a wide picture. The same query drives the CSS. */
export const TALL_QUERY = "(max-width: 720px), (orientation: portrait)";

/**
 * The still pictures of the tree scene the home page opens on: renders of the real scene, at the
 * quiet show's first picture (`showCam`), made by `qa/hero-still.mjs` into `public/hero/`. `wide`
 * is the stage of a landscape window, `tall` the square one of a phone or a portrait window.
 */
export const STILLS = {
  wide: { name: "tree-wide", widths: [960, 1440, 1920], width: 1920, height: 1080 },
  tall: { name: "tree-tall", widths: [480, 800, 1200], width: 1200, height: 1200 },
} as const;

type Still = (typeof STILLS)[keyof typeof STILLS];

/** Address of a still at one width, in one format. */
export const stillUrl = (still: Still, width: number, format: "avif" | "webp"): string =>
  `/hero/${still.name}-${width}.${format}`;

const srcset = (still: Still, format: "avif" | "webp"): string =>
  still.widths.map((width) => `${stillUrl(still, width, format)} ${width}w`).join(", ");

/** The `<source>`s of one still: AVIF, then WebP. `sizes` is the width it is shown at. */
const sources = (still: Still, sizes: string, media?: string): string =>
  (["avif", "webp"] as const)
    .map(
      (format) =>
        `<source${media ? ` media="${media}"` : ""} type="image/${format}" srcset="${srcset(still, format)}" sizes="${sizes}" width="${still.width}" height="${still.height}">`,
    )
    .join("");

/** The wide stage is as wide as the page's column (`.wrap`). */
const WIDE_SIZES = "min(90vw, 1280px)";

/**
 * The hero's framed scene: the still picture of the tree, and over it the slot the live tree takes
 * when the device welcomes it (`liveTreeAllowed`). Both have the same box (`.hero-frame`, which
 * the rounded frame `.hero-scene` crops), so the live scene replaces the picture in place.
 * Decorative: the page's text says what it shows.
 */
export function heroScene(): string {
  const { wide, tall } = STILLS;
  return `
    <div class="hero-scene">
      <div class="hero-frame">
        <picture>
          ${sources(tall, "100vw", TALL_QUERY)}
          ${sources(wide, WIDE_SIZES)}
          <img class="hero-still" src="${stillUrl(wide, 1440, "webp")}" alt="" width="${wide.width}" height="${wide.height}" fetchpriority="high" decoding="async">
        </picture>
        <div class="hero-stage-slot"></div>
      </div>
    </div>`;
}

/** What the live tree in the hero needs: a mouse, motion welcome, a wide window. */
const LIVE_QUERIES = [
  "(pointer: fine)",
  "(hover: hover)",
  "(prefers-reduced-motion: no-preference)",
  "(min-width: 1000px)",
];

/** Whether the home page may bring the real tree into its hero on this device. */
export function liveTreeAllowed(match: (query: string) => boolean): boolean {
  return LIVE_QUERIES.every(match);
}
