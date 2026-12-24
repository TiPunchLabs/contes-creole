import type { BookManifest } from "./contract";
import type { ReadingLang } from "./languages";
import { createLoader } from "./loader";

export interface Veil {
  /** Covers the screen at once with the tale's opening picture, or its paper when it has none. */
  show(book: BookManifest, lang: ReadingLang): void;
  /** `done` of 100 are ready, and what is under way brings it to `next` (loader.ts). */
  reach(done: number, next?: number): void;
  /**
   * Fades out over `scene`, the tale's own, which takes the picture's place at its size and comes
   * to rest with it; `keepPicture` leaves the picture under the text instead.
   */
  lift(ms: number, options?: { keepPicture?: boolean; scene?: HTMLElement }): Promise<void>;
  /** Fades to the tale's opening picture (paper when it has none), before the page changes. */
  cover(ms: number, book?: BookManifest): Promise<void>;
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether movements are welcome, and can be played. */
const moves = (el: HTMLElement): boolean =>
  typeof el.animate === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How much larger than itself an element is drawn at this instant of its movement. */
const drawnScale = (el: Element): number =>
  Number(/^matrix\(([\d.]+)/.exec(getComputedStyle(el).transform)?.[1] ?? 1);

/**
 * What covers the reader while a tale is prepared: the picture the opening book ends on
 * (`BookManifest.opening`), so the tale's own scene appears from it, and how far the
 * preparation is, as soon as the wait is felt (loader.ts). The page may have drawn it already (lire/index.html). The
 * picture keeps coming closer, slowly, while the tale is prepared: the way in never stops.
 */
export function createVeil(root: HTMLElement): Veil {
  const drawn = root.querySelector<HTMLElement>(".app-veil");
  const el = drawn ?? document.createElement("div");
  if (!drawn) {
    el.className = "app-veil";
    el.innerHTML = `<div class="app-veil-picture"></div>`;
    root.append(el);
  }
  const loader = createLoader(el);
  const picture = el.querySelector<HTMLElement>(".app-veil-picture");
  /** Puts a tale's opening picture on the veil; none leaves its paper. */
  const paint = (book?: BookManifest): void => {
    picture?.replaceChildren();
    if (!book?.opening || !picture) return;
    const { wide, tall } = book.opening;
    picture.innerHTML = `<picture><source media="(orientation: portrait)" srcset="${tall}"><img src="${wide}" alt="" decoding="sync"></picture>`;
  };
  /** The picture the page drew is still the one to show: it is not drawn again. */
  let kept = drawn !== null;
  return {
    reach: (done, next) => loader.reach(done, next),
    show(book, lang) {
      if (!kept) paint(book);
      kept = false;
      el.style.transition = "none";
      el.style.opacity = "1";
      el.hidden = false;
      el.classList.add("is-waiting");
      el.classList.remove("is-under", "is-leaving");
      loader.start(lang);
    },
    async lift(ms, { keepPicture = false, scene } = {}) {
      const scale = picture ? drawnScale(picture) : 1;
      if (picture && moves(picture)) {
        const rest = [{ transform: `scale(${scale})` }, { transform: "scale(1)" }];
        const timing = { duration: ms * 2, easing: "cubic-bezier(.35,0,.2,1)" };
        picture.animate(rest, timing);
        if (!keepPicture) scene?.animate(rest, timing);
      }
      el.classList.remove("is-waiting");
      if (keepPicture) {
        loader.hide();
        el.classList.add("is-under");
        return;
      }
      el.style.transition = `opacity ${ms}ms ease-in-out`;
      el.style.opacity = "0";
      await wait(ms);
      if (el.style.opacity !== "0") return;
      el.hidden = true;
      loader.hide();
    },
    async cover(ms, book) {
      paint(book);
      loader.hide();
      el.classList.remove("is-under");
      el.classList.add("is-leaving");
      el.hidden = false;
      el.style.transition = "none";
      el.style.opacity = "0";
      void el.offsetWidth;
      el.style.transition = `opacity ${ms}ms ease-in-out`;
      el.style.opacity = "1";
      await wait(ms);
    },
  };
}
