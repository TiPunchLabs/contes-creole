import { taleOf } from "./links";

/**
 * The three movements of an opening, in ms: the volume lifts, its cover turns, then the reader goes
 * into the page until it fills the window. Each starts before the one before it ends.
 */
export const OPENING = { lift: 380, turn: 820, grow: 960 } as const;
const TURN_AT = 200;
const GROW_AT = 700;
export const OPENING_MS = GROW_AT + OPENING.grow;
/** The tale opens at the latest this long after the press, whatever became of the animation. */
export const LATEST_MS = OPENING_MS + 700;
/** A book closes by the same way, a little faster. */
const CLOSING_RATE = 1.15;
/** What a book waits for before it closes (letters, picture), at the most. */
const READY_MS = 400;
/** sessionStorage key: the tale opened last, for the focus when its reader comes back. */
export const OPENED_KEY = "pyebwa:album";
/**
 * sessionStorage key: the picture that book opened on, `{ id, url, keys }`. The reader's page and
 * the library's show it before anything else (scripts in lire/, contes/ and the home's HTML), so
 * the picture never leaves the window from one page to the next. `keys`: opened from the keyboard.
 */
export const PICTURE_KEY = "pyebwa:image";
/** On `<html>` while that picture covers a page the reader comes back to. */
const RETURN_CLASS = "retour";
/** Steps of the page's growth: enough for the two opposite scales to cancel out on every frame. */
const STEPS = 48;

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Slow start, slower end: the eye arrives in the picture without a stop. */
const ease = (t: number): number => (t < 0.4 ? 4.6296 * t ** 3 : 1 - 0.7037 * ((1 - t) / 0.6) ** 3);
const mix = (from: number, to: number, t: number): number => from + (to - from) * t;

/**
 * The page growing from `box` to the whole window, with transforms alone: the frame (the size of
 * the window) is squeezed onto the box, and its picture is stretched back by as much, so it is
 * never distorted: it goes from covering the box to filling the window.
 */
export function growth(
  box: Box,
  view: { width: number; height: number },
): { frame: string[]; picture: string[]; binding: string[] } {
  const start = Math.max(box.width / view.width, box.height / view.height);
  const frame: string[] = [];
  const picture: string[] = [];
  const binding: string[] = [];
  for (let step = 0; step <= STEPS; step += 1) {
    const t = ease(step / STEPS);
    const width = mix(box.width, view.width, t);
    const height = mix(box.height, view.height, t);
    const [sx, sy] = [width / view.width, height / view.height];
    const zoom = mix(start, 1, t);
    // The picture stays centred in the frame while it is larger than it.
    const dx = (width - view.width * zoom) / 2 / sx;
    const dy = (height - view.height * zoom) / 2 / sy;
    frame.push(
      `translate(${mix(box.left, 0, t).toFixed(2)}px, ${mix(box.top, 0, t).toFixed(2)}px) scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`,
    );
    picture.push(
      `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${(zoom / sx).toFixed(5)}, ${(zoom / sy).toFixed(5)})`,
    );
    // The cover stays hinged to the page, as tall as it: it leaves the window by the left.
    binding.push(
      `translate(${(mix(box.left, 0, t) - box.left).toFixed(2)}px, ${(mix(box.top, 0, t) - box.top).toFixed(2)}px) scale(${(height / box.height).toFixed(5)})`,
    );
  }
  return { frame, picture, binding };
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
 * Builds, over the page, the book of `album` that opens on the picture `url`. Its movements are
 * paused at their start (the book lying on its shelf); `run` plays them forwards or backwards.
 */
function stand(
  album: HTMLElement,
  url: string | undefined,
): { layer: HTMLElement; img: HTMLImageElement; run(way: "open" | "close"): Promise<void> } | null {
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
  Object.assign(binding.style, {
    left: `${open.left}px`,
    top: `${open.top}px`,
    width: `${open.width}px`,
    height: `${open.height}px`,
  });
  // The volume keeps its shape while it lifts, so the picture on its page does not move in it.
  const moves = growth(open, view);
  const [resting] = growth(box, view).frame;
  document.body.append(layer);
  volume.style.visibility = "hidden";

  /** One clock for every movement: each lasts, at rest, to the end of the opening. */
  const timed = (
    duration: number,
    delay: number,
    more: KeyframeAnimationOptions,
  ): KeyframeAnimationOptions => ({
    duration,
    delay,
    endDelay: OPENING_MS - delay - duration,
    ...more,
  });
  const settle = { easing: "cubic-bezier(.3,.1,.2,1)", fill: "both" } as const;
  const swing = { easing: "cubic-bezier(.5,.08,.3,1)", fill: "both" } as const;
  const lift = timed(OPENING.lift, 0, settle);
  const turn = timed(OPENING.turn, TURN_AT, swing);
  // `forwards` alone: until it starts, the page and its cover follow the volume that lifts.
  const grow = timed(OPENING.grow, GROW_AT, { fill: "forwards" });
  const from = `translate(${box.left - open.left}px, ${box.top - open.top}px) scale(${box.width / open.width})`;
  const animations = [
    ground.animate([{ opacity: 0 }, { opacity: 1 }], timed(OPENING.lift * 1.4, 0, settle)),
    binding.animate({ transform: [from, "none"] }, lift),
    page.animate({ transform: [resting, moves.frame[0]] }, lift),
    img.animate({ transform: [moves.picture[0], moves.picture[0]] }, lift),
    cover.animate({ transform: ["rotateY(0deg)", "rotateY(-160deg)"] }, turn),
    shade.animate([{ opacity: 1 }, { opacity: 0 }], timed(OPENING.turn, TURN_AT + 160, swing)),
    page.animate({ transform: moves.frame }, grow),
    img.animate({ transform: moves.picture }, grow),
    binding.animate({ transform: moves.binding }, grow),
  ];
  return {
    layer,
    img,
    async run(way) {
      for (const animation of animations) {
        if (way === "open") continue;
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
  document.querySelector("img.retour-image")?.remove();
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
 * tale's picture, the picture goes back into the book, which closes on its shelf.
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
  /** The book in sight: under the picture, so nobody sees the page move. */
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
  const book = stand(link, opened.url);
  if (!book) return clear(root);
  await within(book.img.decode(), READY_MS);
  const closing = book.run("close");
  // The book is drawn, its picture over the whole window: what held the picture can go.
  before?.remove();
  document.documentElement.classList.remove(RETURN_CLASS);
  document.querySelector("img.retour-image")?.remove();
  // A hidden page takes no focus: only now.
  focus();
  await closing.catch(() => undefined);
  if (book.layer.isConnected) clear(root);
}

/**
 * Opens the books of a page (`.album` links) as books: on a plain click or the keyboard's own
 * activation, the volume lifts, its cover turns and its first page grows to the window, then the
 * link is followed; coming back, it closes the same way (`restore`). Everything else is the plain link: a new tab, reduced motion, no script. A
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
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || typeof album.animate !== "function") return;
    event.preventDefault();
    const current = new AbortController();
    opening = current;
    let gone = false;
    const follow = (): void => {
      if (gone || current.signal.aborted) return;
      gone = true;
      left = true;
      go(album.href);
    };
    setTimeout(follow, LATEST_MS);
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
  // The browser may keep this page in its cache: with the book open on its picture, so that it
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
