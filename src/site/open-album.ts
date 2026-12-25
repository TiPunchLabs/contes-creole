import { taleOf } from "./links";
import { flown, handOver, PASSAGE, pose, wantsMotion } from "@shared/passage/passage";
import { fetchAhead } from "./ahead";

/**
 * The movements of an opening, in ms: the volume lifts and its cover turns; as soon as the page
 * shows, clouds pour out of it (shared/passage/), overrun the window and part on the sky that goes
 * on in the reader's page. The book stays where it is. It closes by the same way, backwards.
 */
const LIFT = 360;
const TURN = { at: 160, duration: 760 } as const;
/** The clouds that pour out, one every `gap`; the sky comes behind them. */
const POUR = { at: 300, gap: 45, duration: 1050 } as const;
const SKY = { at: 640, duration: 420 } as const;
/** Where each cloud goes (shares of the window, from its middle), and whether it is turned over. */
const POURED = [
  { x: 0.1, y: -0.62, flip: false },
  { x: -0.7, y: -0.3, flip: true },
  { x: 0.7, y: -0.25, flip: false },
  { x: -0.2, y: 0.75, flip: false },
  { x: 0.55, y: 0.6, flip: true },
  { x: -0.75, y: 0.35, flip: false },
  { x: 0.05, y: 0.1, flip: true },
] as const;
export const OPENING_MS = POUR.at + (POURED.length - 1) * POUR.gap + POUR.duration;
/** The tale opens at the latest this long after the press, whatever became of the animation. */
export const LATEST_MS = OPENING_MS + 700;
/** A book closes by the same way, a little faster. */
const CLOSING_RATE = 1.15;
/** What a book waits for before it closes (letters, picture), at the most. */
const READY_MS = 400;
/** sessionStorage key: the tale opened last, for the focus when its reader comes back. */
export const OPENED_KEY = "pyebwa:album";
/**
 * sessionStorage key: how that book was opened, `{ id, url, keys }`: the picture on its page, which
 * the reader's page shows first when less motion is asked for (script in lire/), and whether it
 * was opened from the keyboard.
 */
export const PICTURE_KEY = "pyebwa:image";
/** On `<html>` while the clouds cover a page the reader comes back to. */
const RETURN_CLASS = "retour";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Where the volume stands to open: a little larger, with room on its left for the cover to turn;
 * on a small screen it comes to the middle, as large as the open book allows.
 */
export function stage(box: Box, view: { width: number; height: number }): Box {
  const room = (view.width - 24) / 1.92;
  const width = Math.min(
    room,
    Math.max(box.width * 1.04, view.width < 900 ? room : 0),
    view.height * 0.6,
  );
  const height = (width * box.height) / box.width;
  const left = Math.max(box.left - (width - box.width) / 2, width * 0.92 + 12);
  const top = view.width < 900 ? (view.height - height) / 2 : box.top - (height - box.height) / 2;
  return { left: Math.min(left, view.width - width - 12), top, width, height };
}

/** Whether a click should open the link in this tab, as opposed to a new tab, a download… */
const isPlain = (event: MouseEvent): boolean =>
  event.button === 0 &&
  !event.defaultPrevented &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

/** The picture an album opens on, for the window's shape (`data-wide`, `data-tall`). */
function openingPicture(album: HTMLElement): string | undefined {
  return innerHeight > innerWidth ? album.dataset.tall : album.dataset.wide;
}

/** Asks for a picture ahead of its need; a failure only means a plain page. */
function preload(url: string | undefined): void {
  if (url) new Image().src = url;
}

/**
 * Stands the open book over the page: the volume, its cover, its page and the clouds between it and
 * the sky (`passed`: how long they have been going by already). `run` plays the opening, or plays
 * it backwards: the clouds go back into the page and the book closes on its shelf.
 */
function stand(
  album: HTMLElement,
  url: string | undefined,
  passed = 0,
): {
  layer: HTMLElement;
  img: HTMLImageElement;
  run(way: "open" | "close"): Promise<void>;
} | null {
  const volume = album.querySelector<HTMLElement>(".volume");
  if (!volume) return null;
  const rect = volume.getBoundingClientRect();
  const view = { width: innerWidth, height: innerHeight };
  const box: Box = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  const open = stage(box, view);
  const layer = document.createElement("div");
  const make = (className: string, parent: HTMLElement = layer): HTMLElement => {
    const el = document.createElement("div");
    el.className = className;
    parent.append(el);
    return el;
  };
  layer.className = "livre-ouvert";
  layer.setAttribute("aria-hidden", "true");
  layer.style.setProperty("--passe", `${-passed}ms`);
  const ground = make("livre-fond");
  const page = make("livre-page");
  const img = document.createElement("img");
  img.alt = "";
  if (url) img.src = url;
  // A picture that is missing leaves the page blank, never a broken image.
  img.addEventListener("error", () => img.remove());
  page.append(img);
  const shade = make("livre-ombre", page);
  const binding = make("livre-reliure");
  const cover = make("livre-plat", binding);
  cover.append(volume.cloneNode(true));
  const sky = make("livre-ciel");
  sky.innerHTML = PASSAGE;
  const clouds = make("livre-ciel");
  for (const el of [page, binding])
    Object.assign(el.style, {
      left: `${open.left}px`,
      top: `${open.top}px`,
      width: `${open.width}px`,
      height: `${open.height}px`,
    });
  document.body.append(layer);
  volume.style.visibility = "hidden";

  /** One clock for every movement: each lasts, at rest, to the end of the opening. */
  const timed = (delay: number, duration: number, easing: string): KeyframeAnimationOptions => ({
    duration,
    delay,
    endDelay: OPENING_MS - delay - duration,
    easing,
    fill: "both",
  });
  const settle = "cubic-bezier(.3,.1,.2,1)";
  const swing = "cubic-bezier(.5,.08,.3,1)";
  const from = `translate(${box.left - open.left}px, ${box.top - open.top}px) scale(${box.width / open.width})`;
  const animations = [
    ground.animate({ opacity: [0, 0.6] }, timed(0, LIFT * 1.6, settle)),
    binding.animate({ transform: [from, "none"] }, timed(0, LIFT, settle)),
    page.animate({ transform: [from, "none"] }, timed(0, LIFT, settle)),
    cover.animate(
      { transform: ["rotateY(0deg)", "rotateY(-160deg)"] },
      timed(TURN.at, TURN.duration, swing),
    ),
    shade.animate({ opacity: [1, 0] }, timed(TURN.at + 160, TURN.duration, swing)),
    sky.animate({ opacity: [0, 1] }, timed(SKY.at, SKY.duration, "ease-in-out")),
  ];
  // A cloud is 72vmax wide (passage.css): it starts as large as the page, on it.
  const width = 0.72 * Math.max(view.width, view.height);
  const small = (open.width * 0.8) / width;
  const x = open.left + open.width / 2 - view.width / 2;
  const y = open.top + open.height / 2 - view.height / 2;
  POURED.forEach((to, i) => {
    const cloud = make("passage-cumulus", clouds);
    // Beyond the edge it goes to, whatever the shape of the window.
    const away = (share: number, side: number): number =>
      share * side + Math.sign(share) * Math.min(1, Math.abs(share) * 2) * width * 0.6;
    animations.push(
      cloud.animate(
        [
          { opacity: 0, transform: pose(`${x}px`, `${y}px`, small, to.flip) },
          { opacity: 1, offset: 0.16 },
          {
            transform: pose(
              `${x * 0.3 + to.x * view.width * 0.55}px`,
              `${y * 0.3 + to.y * view.height * 0.55}px`,
              1.15,
              to.flip,
            ),
            offset: 0.5,
          },
          { opacity: 1, offset: 0.8 },
          {
            opacity: 0,
            transform: pose(
              `${away(to.x, view.width)}px`,
              `${away(to.y, view.height)}px`,
              1.9,
              to.flip,
            ),
          },
        ],
        timed(POUR.at + i * POUR.gap, POUR.duration, "cubic-bezier(.35,.1,.6,.9)"),
      ),
    );
  });
  return {
    layer,
    img,
    async run(way) {
      for (const animation of way === "close" ? animations : []) {
        animation.pause();
        animation.currentTime = OPENING_MS;
        animation.playbackRate = -CLOSING_RATE;
        animation.play();
      }
      await Promise.all(animations.map((animation) => animation.finished));
    },
  };
}

/** Puts the page back as it was before an opening. */
function clear(root: HTMLElement): void {
  document.documentElement.classList.remove(RETURN_CLASS);
  document.querySelector(".retour-ciel")?.remove();
  document.querySelector(".livre-ouvert")?.remove();
  for (const volume of root.querySelectorAll<HTMLElement>(".album .volume"))
    volume.style.removeProperty("visibility");
}

/** The book opened last on this visit. */
interface Opened {
  id: string;
  url?: string;
  /** Opened from the keyboard: the way back shows the focus. */
  keys?: boolean;
}

/** Keeps the tale being opened, for its reader and for `restore`; storage may be refused. */
function remember(opened: Opened): void {
  try {
    sessionStorage.setItem(OPENED_KEY, opened.id);
    sessionStorage.setItem(PICTURE_KEY, JSON.stringify(opened));
  } catch {
    // Private mode or blocked storage: the way back only loses the focus and the closing book.
  }
}

/** The tale the reader comes back from, once per reading. */
function takeOpened(): Opened | null {
  try {
    const id = sessionStorage.getItem(OPENED_KEY);
    sessionStorage.removeItem(OPENED_KEY);
    if (!id) return null;
    const kept = JSON.parse(sessionStorage.getItem(PICTURE_KEY) ?? "{}") as Partial<Opened>;
    return kept.id === id ? { ...kept, id } : { id };
  } catch {
    return null;
  }
}

/** `promise`, or `ms` at the most: a slow or missing resource never holds a page. */
const within = (promise: Promise<unknown>, ms: number): Promise<unknown> =>
  Promise.race([promise.catch(() => undefined), new Promise((done) => setTimeout(done, ms))]);

/**
 * Back from a tale: gives the focus to its book, in sight; when the page came back under the
 * tale's clouds, they go back into the book, which closes on its shelf.
 */
export async function restore(root: HTMLElement): Promise<void> {
  const covered =
    document.documentElement.classList.contains(RETURN_CLASS) ||
    document.querySelector(".livre-ouvert") !== null;
  const opened = takeOpened();
  const items = [...root.querySelectorAll<HTMLElement>("[data-tale]")];
  const link = opened
    ? items.find((item) => item.dataset.tale === opened.id)?.querySelector<HTMLElement>(".album")
    : undefined;
  if (!opened || !link) return clear(root);
  const focus = (): void => link.focus({ preventScroll: true, focusVisible: opened.keys ?? true });
  /** The book in sight: under the clouds, so nobody sees the page move. */
  const reach = (): void => {
    const { top, bottom } = link.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) link.scrollIntoView({ block: "center" });
  };
  if (!covered || typeof link.animate !== "function") {
    clear(root);
    focus();
    return reach();
  }
  // The letters change the page's height: the book is measured once they are there.
  if (document.fonts) await within(document.fonts.ready, READY_MS);
  reach();
  const before = document.querySelector(".livre-ouvert");
  const book = stand(link, opened.url, flown(before ?? document.querySelector(".retour-ciel")));
  if (!book) return clear(root);
  await within(book.img.decode(), READY_MS);
  const closing = book.run("close");
  // The book is drawn, its sky over the whole window: what held the clouds can go.
  before?.remove();
  document.documentElement.classList.remove(RETURN_CLASS);
  document.querySelector(".retour-ciel")?.remove();
  // A hidden page takes no focus: only now.
  focus();
  await closing.catch(() => undefined);
  if (book.layer.isConnected) clear(root);
}

/**
 * Opens the books of a page (`.album` links) as books: on a plain click or the keyboard's own
 * activation, the volume lifts, its cover turns and clouds pour out over the window, then the
 * link is followed; coming back, they go back into it (`restore`). Everything else is the plain link: a new tab, reduced motion, no script. A
 * second press while a book opens does nothing; Escape or leaving the page gives it back as it
 * was. `go` follows the link.
 */
export function bindAlbums(
  root: HTMLElement,
  go: (href: string) => void = (href) => location.assign(href),
): void {
  let opening: AbortController | null = null;
  /** The link of an open book is being followed. */
  let left = false;
  // A cover whose drawing is missing keeps its cloth and its lettering, not a broken image.
  root.addEventListener(
    "error",
    ({ target }) => {
      if (target instanceof HTMLImageElement && target.closest(".volume")) target.remove();
    },
    true,
  );
  for (const img of root.querySelectorAll<HTMLImageElement>(".volume img"))
    if (img.complete && img.currentSrc && !img.naturalWidth) img.remove();
  const cancel = (): void => {
    opening?.abort();
    opening = null;
    clear(root);
  };
  root.addEventListener("pointerover", (event) => {
    const album = (event.target as Element).closest<HTMLElement>(".album");
    if (album) preload(openingPicture(album));
  });
  root.addEventListener("click", (event) => {
    const album = (event.target as Element).closest<HTMLAnchorElement>("a.album");
    if (!album || !isPlain(event)) return;
    if (opening) {
      event.preventDefault();
      return;
    }
    const id = taleOf(album.getAttribute("href") ?? "");
    const url = openingPicture(album);
    if (id) remember({ id, keys: event.detail === 0, ...(url ? { url } : {}) });
    if (!wantsMotion() || typeof album.animate !== "function") return;
    event.preventDefault();
    const current = new AbortController();
    opening = current;
    let gone = false;
    const follow = (): void => {
      if (gone || current.signal.aborted) return;
      gone = true;
      left = true;
      if (id) handOver(book?.layer ?? null, id);
      go(album.href);
    };
    setTimeout(follow, LATEST_MS);
    // The tale is on its way while its book opens.
    if (id) fetchAhead(id, current.signal);
    // A book still closing gives way to the one that opens.
    clear(root);
    const book = stand(album, url);
    if (book) book.run("open").then(follow, follow);
    else follow();
  });
  addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !opening || left) return;
    cancel();
    // The book is given back at once: nothing is left to restore later.
    void restore(root);
  });
  // The browser may keep this page in its cache: with the book open, under its sky, so that it
  // closes from there when the reader comes back; as it was, when it is left halfway.
  addEventListener("pagehide", () => {
    if (!left) cancel();
  });
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    left = false;
    opening = null;
    void restore(root);
  });
  void restore(root);
}
