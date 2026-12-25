import "./passage.css";

/** The clouds of the sky: four that go by, and the two banks they go between. */
const CLOUDS = 6;

/**
 * The way into a tale and out of it: a sky flown through, among soft clouds (passage.css). They
 * pour out of the page of the book that opens, go by over the reader's page while the tale is
 * prepared, and part on the tale's scene (`partClouds`); when the reader leaves, they gather on it
 * and go back into the book. Nothing but transforms and fades, which the browser plays by itself,
 * even while a world being built holds the page. The first frame of each page writes the same
 * markup (index.html, contes/ and lire/).
 */
export const PASSAGE = `<div class="passage-ciel"><div class="passage-fond"></div>${'<i class="passage-nuage"></i>'.repeat(CLOUDS)}</div>`;

/**
 * The great clouds that part: where each stands and goes (% of itself), how large (turned over
 * when `flip`), and the share of the time when it begins to go.
 */
const GREAT = [
  { from: [2, -42], to: [16, -240], scale: 2.4, flip: false, begins: 0.2 },
  { from: [-46, 4], to: [-205, 20], scale: 2.3, flip: false, begins: 0.24 },
  { from: [48, 0], to: [205, 10], scale: 2.3, flip: true, begins: 0.3 },
  { from: [0, 58], to: [-10, 235], scale: 2.4, flip: false, begins: 0.34 },
] as const;

/** Where a cloud stands: `x`, `y` with their units, `size` times its own, turned over or not. */
export const pose = (x: string, y: string, size: number, flip = false): string =>
  `translate(${x}, ${y}) scale(${flip ? -size : size}, ${size})`;

/** Plays the clouds of `parent` parting on what stands behind them, or gathering on it. */
async function play(parent: HTMLElement, ms: number, way: "part" | "gather"): Promise<void> {
  const soft = {
    duration: ms,
    fill: "both",
    direction: way === "part" ? "normal" : "reverse",
  } as const;
  const great = GREAT.map(({ from, to, scale, flip, begins }) => {
    const cloud = document.createElement("b");
    cloud.className = "passage-cumulus";
    parent.append(cloud);
    const near = pose(`${from[0]}%`, `${from[1]}%`, scale, flip);
    return cloud.animate(
      [
        { opacity: 0, transform: near, easing: "ease-out" },
        { opacity: 1, transform: near, offset: begins, easing: "cubic-bezier(.5,0,.75,.75)" },
        { opacity: 1, transform: pose(`${to[0]}%`, `${to[1]}%`, scale * 1.15, flip) },
      ],
      soft,
    );
  });
  // The sky goes behind them, while they hide it.
  const sky = [...parent.querySelectorAll(".passage-ciel")].map((el) =>
    el.animate(
      [
        { opacity: 1 },
        { opacity: 1, offset: 0.16, easing: "ease-in-out" },
        { opacity: 0, offset: 0.5 },
        { opacity: 0 },
      ],
      soft,
    ),
  );
  await Promise.all([...great, ...sky].map((animation) => animation.finished)).catch(
    () => undefined,
  );
}

/** The clouds part on the scene that stands behind `parent`, in `ms`. */
export const partClouds = (parent: HTMLElement, ms: number): Promise<void> =>
  play(parent, ms, "part");

/** The other way: they gather on the scene, and the sky is behind them. */
export const gatherClouds = (parent: HTMLElement, ms: number): Promise<void> =>
  play(parent, ms, "gather");

/** How long (ms) the clouds of `parent` have been going by, from one page to the next. */
export function flown(parent: Element | null): number {
  const [flight] = parent?.querySelector(".passage-nuage")?.getAnimations?.() ?? [];
  const delay = flight?.effect?.getTiming().delay ?? 0;
  return Math.round(Number(flight?.currentTime ?? 0) - delay);
}

/** sessionStorage key: `{ id, at }`, the tale and how long its clouds had been going by (`flown`). */
const PASSAGE_KEY = "pyebwa:passage";

/** Leaves the clouds of `parent` as they are now to the next page, which goes on from there. */
export function handOver(parent: Element | null, id: string): void {
  try {
    sessionStorage.setItem(PASSAGE_KEY, JSON.stringify({ id, at: flown(parent) }));
  } catch {
    // Storage refused: the clouds start again on the next page.
  }
}

/** Whether a movement like this one is welcome, and can be played. */
export const wantsMotion = (): boolean =>
  typeof Element.prototype.animate === "function" &&
  !matchMedia("(prefers-reduced-motion: reduce)").matches;
