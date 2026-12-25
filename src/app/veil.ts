import type { BookManifest } from "./contract";
import type { ReadingLang } from "./languages";
import { createLoader } from "./loader";
import { BRAND_NAME } from "@shared/brand";
import { gatherClouds, handOver, partClouds, PASSAGE, wantsMotion } from "@shared/passage/passage";
import { READER_STRINGS } from "./strings";

export interface Veil {
  /**
   * Covers the screen at once: with the clouds the book opened on, going on for as long as the
   * tale is prepared, or with the tale's opening picture when less motion is asked for (its paper
   * when it has none).
   */
  show(book: BookManifest, lang: ReadingLang): void;
  /** `done` of 100 are ready, and what is under way brings it to `next` (loader.ts). */
  reach(done: number, next?: number): void;
  /**
   * Goes into the tale's own scene: the reader falls through the clouds, or the picture fades;
   * `keepPicture` leaves it under the text instead.
   */
  lift(ms: number, options?: { keepPicture?: boolean; book?: BookManifest }): Promise<void>;
  /**
   * Before the page changes: the clouds gather on the scene, and go on over the next page; when
   * less motion is asked for, fades to the tale's opening picture (paper when it has none).
   */
  cover(ms: number, book?: BookManifest): Promise<void>;
  /** Resolves once the title in the clouds has had the time to be read. */
  titleRead(): Promise<void>;
  /** Takes the clouds away: the tale will not open now. `book`: its picture takes its place. */
  stop(book?: BookManifest): void;
}

/** Time to read the title in the clouds, however soon the tale is ready. */
export const TITLE_MS = 2200;

/** What the sky says of the tale it hides: "Pyébwa a Konesans présente", then its title. */
function announce(book: BookManifest, lang: ReadingLang): HTMLElement {
  const { title, titles, lang: first = "gcf" } = book.card;
  const own = titles?.[lang];
  const el = document.createElement("div");
  el.className = "app-veil-title";
  const line = (className: string, text: string, textLang: string): void => {
    const p = document.createElement("p");
    p.className = className;
    p.lang = textLang;
    p.textContent = text;
    el.append(p);
  };
  line("app-veil-house", `${BRAND_NAME} ${READER_STRINGS[lang].presents}`, lang);
  line("app-veil-tale", own ?? title, own ? lang : first);
  return el;
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * What covers the reader while a tale is prepared: the clouds the opening book drew the reader
 * into, never a still scene, and how far the preparation is, as soon as the wait is felt
 * (loader.ts). The page may have drawn its first frame already (lire/index.html). When less
 * motion is asked for, the tale's opening picture.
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
  /** The tale's own layer, behind the veil. */
  const scene = (): Element | null => root.querySelector(".app-book");
  /** Puts a tale's opening picture on the veil; none leaves its paper. */
  const paint = (book?: BookManifest): void => {
    picture?.replaceChildren();
    if (!book?.opening || !picture) return;
    const { wide, tall } = book.opening;
    picture.innerHTML = `<picture><source media="(orientation: portrait)" srcset="${tall}"><img src="${wide}" alt="" decoding="sync"></picture>`;
  };
  const stop = (book?: BookManifest): void => {
    if (!el.classList.contains("passage")) return;
    el.classList.remove("passage");
    picture?.replaceChildren();
    if (book) paint(book);
  };
  let announced = -Infinity;
  /** The picture the page drew is still the one to show: it is not drawn again. */
  let kept = drawn !== null;
  return {
    reach: (done, next) => loader.reach(done, next),
    show(book, lang) {
      const cloudy = el.classList.contains("passage");
      if (wantsMotion() && picture) {
        // Drawn by the page already: its clouds are left to go on.
        if (!kept || !cloudy) picture.innerHTML = PASSAGE;
        el.classList.add("passage");
        picture.querySelector(".app-veil-title")?.remove();
        picture.append(announce(book, lang));
        announced = performance.now();
      } else {
        el.classList.remove("passage");
        if (!kept || cloudy) paint(book);
      }
      kept = false;
      el.style.transition = "none";
      el.style.opacity = "1";
      el.hidden = false;
      el.classList.add("is-waiting");
      el.classList.remove("is-under", "is-leaving", "passage-retour");
      loader.start(lang);
    },
    stop,
    async titleRead() {
      if (el.classList.contains("passage"))
        await wait(Math.max(0, announced + TITLE_MS - performance.now()));
    },
    async lift(ms, { keepPicture = false, book } = {}) {
      if (keepPicture) stop(book);
      el.classList.remove("is-waiting");
      if (keepPicture) {
        loader.hide();
        el.classList.add("is-under");
        return;
      }
      if (picture && el.classList.contains("passage")) {
        loader.hide();
        await Promise.race([partClouds(picture, scene(), ms), wait(ms + 200)]);
      } else {
        el.style.transition = `opacity ${ms}ms ease-in-out`;
        el.style.opacity = "0";
        await wait(ms);
      }
      // Left meanwhile: the veil covers the tale again.
      if (el.classList.contains("is-leaving") || el.classList.contains("is-waiting")) return;
      el.hidden = true;
      stop();
      loader.hide();
    },
    async cover(ms, book) {
      stop();
      const flies = wantsMotion() && picture !== null;
      if (!flies) paint(book);
      loader.hide();
      el.classList.remove("is-under");
      el.classList.add("is-leaving");
      el.hidden = false;
      el.style.transition = "none";
      if (flies) {
        el.style.opacity = "1";
        el.classList.add("passage", "passage-retour");
        picture.innerHTML = PASSAGE;
        await Promise.race([gatherClouds(picture, scene(), ms), wait(ms + 200)]);
        if (book) handOver(picture, book.id);
        return;
      }
      el.style.opacity = "0";
      void el.offsetWidth;
      el.style.transition = `opacity ${ms}ms ease-in-out`;
      el.style.opacity = "1";
      await wait(ms);
    },
  };
}
