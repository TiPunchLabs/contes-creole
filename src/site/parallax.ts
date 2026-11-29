/** Viewports the phone layout applies to; the same query drives the CSS. */
export const PHONE_QUERY = "(max-width: 720px)";

/** Where the depth effect stays off: reduced motion, touch screens, the phone layout. */
const STILL_QUERIES = [
  "(prefers-reduced-motion: reduce)",
  "(hover: none)",
  "(pointer: coarse)",
  PHONE_QUERY,
];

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

/** Share of the horizontal slide the planes also move vertically. */
const VERTICAL = 0.35;

/** Whether the hero's planes may follow the pointer on this device, as of now. */
export function depthAllowed(match: (query: string) => boolean): boolean {
  return !STILL_QUERIES.some(match);
}

/**
 * Depth effect of the hero: under the mouse, each `[data-depth]` plane slides against the pointer
 * by up to its depth in pixels, the closer the further; it comes back when the pointer leaves.
 * Nothing moves where `depthAllowed` says no, checked at every move so a setting changed while
 * the page is open applies at once.
 */
export function bindParallax(
  hero: HTMLElement,
  match: (query: string) => boolean = (query) => window.matchMedia(query).matches,
): void {
  const layers = [...hero.querySelectorAll<SVGElement>("[data-depth]")];
  const slide = (mx: number, my: number): void => {
    for (const layer of layers) {
      const depth = Number(layer.dataset.depth);
      layer.style.transform =
        mx || my
          ? `translate(${(-mx * depth).toFixed(1)}px, ${(-my * depth * VERTICAL).toFixed(1)}px)`
          : "";
    }
  };
  hero.addEventListener("mousemove", (event) => {
    if (!depthAllowed(match)) return slide(0, 0);
    const box = hero.getBoundingClientRect();
    if (!box.width || !box.height) return;
    slide(
      ((event.clientX - box.left) / box.width - 0.5) * 2,
      ((event.clientY - box.top) / box.height - 0.5) * 2,
    );
  });
  hero.addEventListener("mouseleave", () => slide(0, 0));
}
