import { isPhone } from "../gesture";
import { coverWorld } from "../three/pace";
import "./passage.css";

/** The clouds of the sky: four that go by, and the two banks they go between. */
const CLOUDS = 6;

/**
 * The way into a tale and out of it: a fall through soft clouds (passage.css), as under a
 * parachute. They close round the reader as the book opens, rise past over the reader's page while
 * the tale is prepared, and are fallen through down to the tale's scene (`partClouds`); when the
 * reader leaves, the same way is gone backwards (class `passage-retour`), up to the shelf. Nothing
 * but transforms and fades, which the browser plays by itself, even while a world being built
 * holds the page. The first frame of each page writes the same markup (index.html, contes/ and
 * lire/).
 */
export const PASSAGE = `<div class="passage-ciel"><div class="passage-fond"></div>${'<i class="passage-nuage"></i>'.repeat(CLOUDS)}</div>`;

/**
 * The clouds of a crossing, the nearest last: how far aside each goes by (vmax, at its own size),
 * how much above or below the others (shares of the window's height), turned over or not, and the
 * share of the crossing when it comes in sight.
 */
const CROSSED = [
  { x: -6, y: 0.1, flip: false, born: 0 },
  { x: 34, y: -0.05, flip: true, born: 0.03 },
  { x: -36, y: 0.05, flip: true, born: 0.07 },
  { x: 14, y: 0.15, flip: false, born: 0.11 },
  { x: -20, y: -0.1, flip: false, born: 0.15 },
  { x: 38, y: 0.1, flip: false, born: 0.19 },
  { x: -34, y: 0, flip: true, born: 0.24 },
  { x: 6, y: 0.1, flip: true, born: 0.28 },
  { x: 28, y: 0.05, flip: false, born: 0.32 },
] as const;
/** Those a phone does without: they go by beside its narrow screen, and each costs a full layer. */
const ASIDE: readonly number[] = [1, 5, 6];
/** Share of the crossing each cloud lives, and how large it comes and goes. */
const LIFE = 0.68;
const SIZE = { from: 0.85, to: 2.5 } as const;
/** From below the window to above it (shares of its height, from its middle). */
const RISE = { from: 0.8, to: -1 } as const;
/** Shares of its life when a cloud is whole, and when it begins to thin like smoke. */
const WHOLE = 0.34;
const MELTS = 0.52;
/** In the thick of the clouds: nothing else is seen, what is behind them changes. */
const THICK = { from: 0.06, full: 0.44, change: 0.47, thins: 0.5, gone: 0.94 } as const;
/**
 * On the way from the page to the sky, only a few wisps go by, and the sky comes through them
 * slowly: how much the mist and the clouds hide at the most, and when the sky comes.
 */
const THIN = { mist: 0.3, cloud: 0.5, from: 0, full: 0.7 } as const;
/** The clouds that make those wisps, on either side. */
const WISPS: readonly number[] = [0, 2, 5, 8];
const STEPS = 16;

/**
 * Falls through the clouds, as under a parachute: they come from below, all round and out of
 * nowhere, rise past the reader and thin away. `behind` goes while they hide everything (from the
 * sky to a tale), or comes slowly through a few wisps (from the page to the sky). Played
 * backwards, the reader goes up again.
 */
export function crossClouds(
  parent: HTMLElement,
  behind: Element,
  change: "comes" | "goes",
  timing: KeyframeAnimationOptions,
): Animation[] {
  const options = { easing: "cubic-bezier(.4,.1,.5,.95)", fill: "both", ...timing } as const;
  const vmax = Math.max(innerWidth, innerHeight) / 100;
  const make = (className: string): HTMLElement => {
    const el = document.createElement("b");
    el.className = className;
    parent.append(el);
    return el;
  };
  const { from, full, change: at, thins, gone } = THICK;
  const thin = change === "comes";
  const mist = thin ? THIN.mist : 0.995;
  const animations = [
    behind.animate(
      thin
        ? [
            { opacity: 0 },
            { opacity: 0, offset: THIN.from, easing: "ease-in-out" },
            { opacity: 1, offset: THIN.full },
            { opacity: 1 },
          ]
        : [
            { opacity: 1 },
            { opacity: 1, offset: at - 0.01 },
            { opacity: 0, offset: at + 0.01 },
            { opacity: 0 },
          ],
      options,
    ),
    make("passage-voile").animate(
      [
        { opacity: 0 },
        { opacity: 0, offset: thin ? 0 : from, easing: "ease-in-out" },
        { opacity: mist, offset: full },
        { opacity: mist, offset: thins, easing: "ease-in-out" },
        { opacity: 0, offset: gone },
        { opacity: 0 },
      ],
      options,
    ),
  ];
  const crossed = CROSSED.filter((_, i) =>
    thin ? WISPS.includes(i) : !isPhone() || !ASIDE.includes(i),
  );
  for (const { x, y, flip, born } of crossed) {
    const frames: Keyframe[] = [];
    for (let step = 0; step <= STEPS; step += 1) {
      const t = step / STEPS;
      const size = SIZE.from * (SIZE.to / SIZE.from) ** t;
      const height = (RISE.from + (RISE.to - RISE.from) * t + y) * innerHeight;
      const left = Math.max(0, Math.min(1, (1 - t) / (1 - MELTS)));
      const come = Math.min(1, t / WHOLE);
      frames.push({
        offset: born + t * LIFE,
        opacity:
          (thin ? THIN.cloud : 1) *
          Math.min(come * come * (3 - 2 * come), left * left * (3 - 2 * left)),
        transform: `translate(${(x * size * vmax).toFixed(1)}px, ${height.toFixed(1)}px) scale(${((flip ? -1 : 1) * size).toFixed(4)}, ${size.toFixed(4)})`,
      });
    }
    if (born > 0) frames.unshift({ ...frames[0], offset: 0 });
    if (born + LIFE < 1) frames.push({ ...frames[STEPS + (born > 0 ? 1 : 0)], offset: 1 });
    animations.push(make("passage-cumulus").animate(frames, options));
  }
  return animations;
}

/** The wait before the scene's drawing changes pace. */
let pacing: ReturnType<typeof setTimeout> | undefined;

/** The scene is not drawn while the clouds hide it, and at the easy pace while they pass. */
function paceScene(scene: Element | null, ms: number, way: PlaybackDirection): void {
  clearTimeout(pacing);
  if (!scene) return;
  coverWorld(scene, way === "normal" ? "hidden" : "easy");
  // It shows from the middle on, or is gone soon after it.
  pacing = setTimeout(
    () => coverWorld(scene, way === "normal" ? "easy" : "hidden"),
    ms * (way === "normal" ? 0.42 : 0.62),
  );
}

/**
 * Falls through the clouds from the sky of `parent` to the `scene` that stands behind it, or goes
 * back up, in `ms`. The scene rises to its place as it is discovered.
 */
async function cross(
  parent: HTMLElement,
  scene: Element | null,
  ms: number,
  direction: PlaybackDirection,
): Promise<void> {
  const sky = parent.querySelector(".passage-ciel");
  if (!sky) return;
  const timing = { duration: ms, direction };
  paceScene(scene, ms, direction);
  const pace = pacing;
  const animations = crossClouds(parent, sky, "goes", timing);
  const landing = scene?.animate(
    [
      { transform: "translateY(9%) scale(1.2)" },
      {
        transform: "translateY(9%) scale(1.2)",
        offset: THICK.change - 0.05,
        easing: "cubic-bezier(.2,.5,.25,1)",
      },
      { transform: "none" },
    ],
    { fill: "both", ...timing },
  );
  if (landing) animations.push(landing);
  await Promise.all(animations.map((animation) => animation.finished)).catch(() => undefined);
  // Unless another crossing has begun meanwhile.
  if (scene && pace === pacing) {
    clearTimeout(pacing);
    coverWorld(scene, null);
  }
  // Going back, the scene stays where the clouds hid it, until the page changes.
  if (direction === "normal") landing?.cancel();
}

/** From the sky down to the `scene` that stands behind `parent`, in `ms`. */
export const partClouds = (parent: HTMLElement, scene: Element | null, ms: number): Promise<void> =>
  cross(parent, scene, ms, "normal");

/** The other way: from the scene up to the sky. */
export const gatherClouds = (
  parent: HTMLElement,
  scene: Element | null,
  ms: number,
): Promise<void> => cross(parent, scene, ms, "reverse");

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
