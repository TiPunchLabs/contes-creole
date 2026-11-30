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
 * where motion is welcome (`liveTreeMode`). Both have the same box (`.hero-frame`, which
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

/** Where the live tree is welcome at all: motion is. */
const MOTION_QUERY = "(prefers-reduced-motion: no-preference)";
/** Where it may start unasked: a mouse and a wide window, i.e. not a phone or a touch screen. */
const EAGER_QUERIES = ["(pointer: fine)", "(hover: hover)", "(min-width: 1000px)"];

/**
 * How the home page brings the real tree into its hero on this device. `eager`: after the page
 * has loaded, alive in the frame. `asked`: the still picture stays, and grows into the live tree
 * when the visitor opens it (building the tree unasked would hold a phone's page for seconds).
 * `none`: reduced motion, the still picture and a plain change of page.
 */
export function liveTreeMode(match: (query: string) => boolean): "eager" | "asked" | "none" {
  if (!match(MOTION_QUERY)) return "none";
  return EAGER_QUERIES.every(match) ? "eager" : "asked";
}

/** The still picture of the scene fitting the window, for a page without the hero's own. */
export function windowStill(match: (query: string) => boolean): string {
  return match(TALL_QUERY)
    ? stillUrl(STILLS.tall, 800, "webp")
    : stillUrl(STILLS.wide, 1440, "webp");
}

/** How far, in pixels, a press may travel and still be a tap on the scene rather than a drag. */
const TAP_SLOP = 10;

/**
 * Makes a larger area a way to press a link: a click or a tap on an element matching `area`
 * presses the link `linkOf` gives for it, so both go the same way. The link stays the one
 * control; the area is only a larger target for a pointer. A press that travelled (a drag, a
 * scroll), a click with a modifier key and a click on a control inside the area are left alone.
 */
export function bindTap(
  page: HTMLElement,
  area: string,
  linkOf: (el: Element) => HTMLElement | null | undefined,
): void {
  let down: { x: number; y: number } | null = null;
  const areaOf = (event: Event): Element | null =>
    event.target instanceof Element ? event.target.closest(area) : null;
  page.addEventListener("pointerdown", (event) => {
    down = areaOf(event) ? { x: event.clientX, y: event.clientY } : null;
  });
  page.addEventListener("click", (event) => {
    const from = down;
    down = null;
    const el = areaOf(event);
    if (!el || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest("a, button")) return;
    if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > TAP_SLOP) return;
    linkOf(el)?.click();
  });
}

/** The whole framed scene presses the labelled button under it (« Explorer l'arbre en 3D »). */
export function bindSceneTap(page: HTMLElement): void {
  bindTap(page, ".hero-scene", () => page.querySelector<HTMLElement>(".hero-cta a"));
}

/** A tale's cover in the library presses that tale's reading link. */
export function bindCoverTap(page: HTMLElement): void {
  bindTap(page, ".book", (cover) =>
    cover.closest("[data-tale]")?.querySelector<HTMLElement>("a.tale-read"),
  );
}
