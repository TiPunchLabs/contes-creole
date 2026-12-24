import { createRng } from "@shared/random";

/**
 * The house's tree in flower, a nod to the flamboyant of the former 3D tree: its flowers open, then
 * the wind carries petals across the header, or lays them at the foot of the footer. It plays once
 * and leaves a still picture.
 */

/** Where the flowers sit: tips of leaves of the emblem (art/editions/make_emblem.py), in its units. */
// prettier-ignore
const TIPS = [
  [26.9, 42.3], [35.8, 46.5], [22.7, 34.5], [27.3, 29.9], [35, 36.9], [25.2, 21], [26.8, 27.6],
  [33.9, 17.7], [38.8, 26.6], [34.5, 8.7], [33.9, 15.9], [43.7, 10.1], [45.4, 19.1], [47, 2.3],
  [45.1, 7.4], [81.3, 35.3], [74.2, 38.8], [89.3, 34.5], [79, 24.2], [72.6, 30.3], [86.8, 21],
  [88.7, 34.7], [71, 14], [66.7, 21.9], [77.5, 8.7], [83.7, 21.6], [60.4, 8.8], [59, 16.9],
  [65, 2.3], [74.1, 10.9], [52, 9.1], [52, 19.9], [52, 30.7], [56, 0.8],
] as const;
const VIEW = { width: 112, height: 72 };
const COLOURS = ["#ef4b2b", "#f47a21", "#ffb52e"];
/** Pixels kept free between a flower of the footer and a text. */
const CLEAR = 6;

/** The drawing of one flower, referred to by every other on the page. */
const FLOWER = `<defs><g id="fleur"><path d="M0-2.2A1.15 1.15 0 0 1 1.1-1.1 1.15 1.15 0 0 1 1.1 1.1 1.15 1.15 0 0 1-1.1 1.1 1.15 1.15 0 0 1-1.1-1.1 1.15 1.15 0 0 1 0-2.2Z"/><circle r=".7" fill="${COLOURS[2]}"/></g></defs>`;

/** The flowers, drawn over the emblem in its own frame; `defs` once a page, in the header. */
export function flowers(defs: boolean): string {
  const uses = TIPS.map(
    ([x, y], i) => `<use href="#fleur" x="${x}" y="${y}"${i % 5 ? "" : ` fill="${COLOURS[1]}"`}/>`,
  ).join("");
  return `<svg class="fleurs" viewBox="0 0 ${VIEW.width} ${VIEW.height}" fill="${COLOURS[0]}" aria-hidden="true">${defs ? FLOWER : ""}${uses}</svg>`;
}

/** Whether the tree may move here. */
const moves = (el: Element): boolean =>
  typeof el.animate === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The crown leans in the wind and its flowers open one after the other. */
function open(tree: Element, rng: () => number): void {
  tree.animate(
    [0, -2.2, 1.4, -0.7, 0].map((lean) => ({ transform: `skewX(${lean}deg)` })),
    { duration: 3600, easing: "ease-in-out" },
  );
  for (const flower of tree.querySelectorAll("use"))
    flower.animate([{ scale: 0, opacity: 0 }, { scale: 1.25, offset: 0.7 }, { scale: 1 }], {
      duration: 520,
      delay: 150 + rng() * 900,
      easing: "ease-out",
      fill: "backwards",
    });
}

/** One petal in `air`, and the flower it leaves, in pixels of `air`. */
function petal(air: HTMLElement, tree: Element, rng: () => number) {
  const el = document.createElement("i");
  el.style.background = COLOURS[Math.floor(rng() * COLOURS.length)];
  air.append(el);
  const [x, y] = TIPS[Math.floor(rng() * TIPS.length)];
  const [frame, box] = [tree.getBoundingClientRect(), air.getBoundingClientRect()];
  return {
    el,
    x: frame.left - box.left + (x * frame.width) / VIEW.width,
    y: frame.top - box.top + (y * frame.height) / VIEW.height,
    scale: 0.8 + rng() * 0.7,
    spin: 200 + rng() * 420,
    phase: rng() * 6,
    swing: 5 + rng() * 9,
    timing: { duration: 2400 + rng() * 800, delay: 750 + rng() * 750 },
  };
}

/** The keyframes of a flight, sampled from `at` (0 to 1). */
const flight = (at: (t: number) => Keyframe): Keyframe[] =>
  Array.from({ length: 31 }, (_, i) => at(i / 30));

/** A layer behind the texts of `host` for its petals, emptied. */
function airOf(host: Element): HTMLElement {
  let air = host.querySelector<HTMLElement>(".petales");
  if (!air) {
    air = document.createElement("div");
    air.className = "petales";
    air.setAttribute("aria-hidden", "true");
    host.prepend(air);
  }
  air.replaceChildren();
  return air;
}

/** The header's tree flowers, and the wind blows petals all along the header. */
async function blow(head: Element, tree: Element): Promise<void> {
  const rng = createRng(7);
  open(tree, rng);
  const air = airOf(head);
  const [width, height] = [air.clientWidth, air.clientHeight];
  const flights = Array.from({ length: Math.min(26, Math.ceil(width / 52)) }, () => {
    const p = petal(air, tree, rng);
    const [toX, toY] = [width + 20, height * (0.1 + rng() * 0.82)];
    return p.el.animate(
      flight((t) => {
        const x = p.x + (toX - p.x) * t * t * (1.6 - 0.6 * t);
        const y = p.y + (toY - p.y) * Math.min(1, t * 1.5) + Math.sin(p.phase + t * 8) * p.swing;
        return {
          transform: `translate(${x}px, ${y}px) rotate(${p.spin * t}deg) scale(${p.scale})`,
          opacity: Math.min(1, t / 0.08, (1 - t) / 0.15),
        };
      }),
      { ...p.timing, fill: "both" },
    ).finished;
  });
  await Promise.allSettled(flights);
  air.replaceChildren();
}

/** The footer's petals, lying along its lower edge; with `fall`, they first come down the tree. */
function layPetals(foot: Element, tree: Element, fall: boolean): void {
  // Its own draws, so that the petals lie in the same places with or without the fall.
  const rng = createRng(7);
  if (fall) open(tree, createRng(11));
  const air = airOf(foot);
  const [width, height] = [air.clientWidth, air.clientHeight];
  const count = Math.max(10, Math.min(30, Math.round(width / 45)));
  for (let i = 0; i < count; i++) {
    const p = petal(air, tree, rng);
    const [left, bottom] = [0.02 + rng() * 0.95, 2 + rng() * 6];
    // Placed where it ends, so that it lies there at any width.
    p.el.style.left = `${left * 100}%`;
    p.el.style.bottom = `${bottom}px`;
    p.el.style.transform = `rotate(${p.spin}deg) scale(${p.scale})`;
    if (!fall) continue;
    const [dx, dy] = [p.x - left * width, p.y - (height - bottom)];
    p.el.animate(
      flight((t) => {
        const u = t * t * (3 - 2 * t);
        const y = dy * (1 - t ** 1.5) + Math.sin(p.phase + t * 9) * p.swing * (1 - t);
        return {
          transform: `translate(${dx * (1 - u)}px, ${y}px) rotate(${p.spin * u}deg) scale(${p.scale})`,
          opacity: Math.min(1, t / 0.06),
        };
      }),
      { ...p.timing, fill: "backwards" },
    );
  }
}

/** Takes away the footer's flowers that would stand behind a text. */
function clearTexts(foot: Element, tree: Element): void {
  const texts = [...foot.querySelectorAll(".footer-name, a")].map((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  });
  const frame = tree.getBoundingClientRect();
  const unit = frame.width / VIEW.width;
  const reach = 2.2 * unit + CLEAR;
  tree.querySelectorAll("use").forEach((flower, i) => {
    const [x, y] = [frame.left + TIPS[i][0] * unit, frame.top + TIPS[i][1] * unit];
    const behind = texts.some(
      (r) => x > r.left - reach && x < r.right + reach && y > r.top - reach && y < r.bottom + reach,
    );
    flower.toggleAttribute("hidden", behind);
  });
}

/**
 * Brings the two trees of a page to life. Returns what to call on every drawing of the page: the
 * header plays on arriving at the home (`data-arrivee`), then whenever the mouse comes to the
 * signature; the footer plays the first time it is seen. A page drawn again finds them at rest.
 */
export function bindFlamboyant(): (root: ParentNode) => void {
  let arrived = false;
  let seen = false;
  let watch: IntersectionObserver | undefined;
  let fit: ResizeObserver | undefined;
  return (root) => {
    watch?.disconnect();
    fit?.disconnect();
    const head = root.querySelector(".site-head");
    const signature = head?.querySelector(".signature");
    const crown = head?.querySelector(".signature-tree");
    if (head && signature && crown) {
      let blowing = false;
      const play = async (): Promise<void> => {
        if (blowing || !moves(crown)) return;
        blowing = true;
        await blow(head, crown);
        blowing = false;
      };
      if (!arrived && head.hasAttribute("data-arrivee")) void play();
      head.removeAttribute("data-arrivee");
      arrived = true;
      signature.addEventListener("pointerenter", (event) => {
        if ((event as PointerEvent).pointerType === "mouse") void play();
      });
    }

    const foot = root.querySelector(".site-footer");
    const tree = foot?.querySelector(".footer-tree");
    if (!foot || !tree) return;
    fit = new ResizeObserver(() => clearTexts(foot, tree));
    fit.observe(foot);
    const flower = (fall: boolean): void => {
      seen = true;
      tree.toggleAttribute("data-fleuri", true);
      layPetals(foot, tree, fall);
    };
    if (seen || !moves(tree)) {
      flower(false);
      return;
    }
    watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watch?.disconnect();
        flower(true);
      },
      { threshold: 0.45 },
    );
    watch.observe(foot);
  };
}
