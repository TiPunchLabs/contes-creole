import { HOME, LIBRARY_ROUTE, READER_ROUTE, SECTIONS, taleIdAt } from "./sections";

/** On `<html>` while the header is out of sight: it then takes no part in the change of page. */
const HEAD_AWAY = "tete-loin";
/** A title's lines rise by `rise` from behind an unseen edge, one shortly after the other. */
const TITLE = { delay: 100, line: 110, duration: 1000, rise: 0.55 } as const;

/** The place of a page in the menu's order, the home first; undefined for a page outside it. */
function placeOf(url: string | null | undefined): number | undefined {
  if (!url) return undefined;
  const path = new URL(url, location.href).pathname.replace(/index\.html$/, "");
  if (path === HOME) return 0;
  const place = (route: string): number => SECTIONS.findIndex((s) => s.route === route) + 1;
  // A tale's own page stands just after the library that leads to it.
  if (taleIdAt(path)) return place(LIBRARY_ROUTE) + 0.5;
  return place(path) || undefined;
}

/** The way a change of page goes: "suivant" towards the end of the menu, "precedent" back. */
export function wayBetween(
  from: string | null | undefined,
  to: string | null | undefined,
): "suivant" | "precedent" | undefined {
  const [start, end] = [placeOf(from), placeOf(to)];
  if (start === undefined || end === undefined || start === end) return undefined;
  return end > start ? "suivant" : "precedent";
}

/** A transition given up (another click, a hidden tab) is no error: the page is simply there. */
function letGo(transition: ViewTransition): void {
  for (const step of [transition.ready, transition.finished]) step.catch(() => undefined);
}

/**
 * Changes of page inside the site (view transitions between documents, site.css): the content
 * follows the menu's order, the header stays. A browser without them, or a reader who asked for
 * less motion, gets the plain page.
 */
export function bindPageTurn(): void {
  const { classList } = document.documentElement;
  addEventListener("pageswap", (event) => {
    if (!event.viewTransition) return;
    letGo(event.viewTransition);
    // A tale opens and closes with its own book.
    const target = event.activation?.entry.url;
    if (target && new URL(target).pathname.startsWith(READER_ROUTE)) {
      event.viewTransition.skipTransition();
      return;
    }
    const head = document.querySelector(".site-head");
    classList.toggle(HEAD_AWAY, !!head && head.getBoundingClientRect().top < 0);
  });
  addEventListener("pagereveal", (event) => {
    classList.remove(HEAD_AWAY);
    if (!event.viewTransition) return;
    letGo(event.viewTransition);
    // Older Safari turns pages without the Navigation API: the content then only fades.
    const activation = (window as Partial<Window>).navigation?.activation;
    const way = wayBetween(activation?.from?.url, activation?.entry.url);
    if (way) event.viewTransition.types.add(way);
  });
}

/** Wraps each word of `title` in a span; its elements and spaces are kept. */
function splitWords(title: HTMLElement): HTMLElement[] {
  const texts: Text[] = [];
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  const words: HTMLElement[] = [];
  for (const text of texts) {
    // A no-break space holds its two words together ("classe ?").
    const parts = text.data.split(/([ \t\n]+)/).filter(Boolean);
    text.replaceWith(
      ...parts.map((part) => {
        if (!part.trim()) return part;
        const word = document.createElement("span");
        word.className = "mot";
        word.textContent = part;
        words.push(word);
        return word;
      }),
    );
  }
  return words;
}

/** The line each word stands on, counted from the title's first. */
function linesOf(words: readonly HTMLElement[]): number[] {
  let line = -1;
  let top = -Infinity;
  return words.map((word) => {
    if (word.offsetTop > top + word.offsetHeight / 2) {
      line += 1;
      top = word.offsetTop;
    }
    return line;
  });
}

/**
 * The title of a page that has just loaded: each line rises into place from behind its own edge
 * (a "line mask reveal"), then it is plain text again. The words of a line move as one. Not when
 * the page comes back under a tale's picture, whose book is closing.
 */
export async function enterTitle(root: HTMLElement): Promise<void> {
  const title = root.querySelector<HTMLElement>("h1");
  if (!title || typeof title.animate !== "function") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (document.documentElement.classList.contains("retour")) return;
  const plain = [...title.childNodes].map((node) => node.cloneNode(true));
  const words = splitWords(title);
  const lines = linesOf(words);
  // The clip moves with the word: its lower side gives way as the word rises, so the edge stays put.
  const edge = (hidden: number): string => `inset(-0.4em -0.2em ${hidden - 0.2}em)`;
  const moves = words.map((word, i) =>
    word.animate(
      [
        { opacity: 0, transform: `translateY(${TITLE.rise}em)`, clipPath: edge(TITLE.rise) },
        { opacity: 1, offset: 0.5 },
        { opacity: 1, transform: "none", clipPath: edge(0) },
      ],
      {
        duration: TITLE.duration,
        delay: TITLE.delay + lines[i] * TITLE.line,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "backwards",
      },
    ),
  );
  await Promise.allSettled(moves.map((move) => move.finished));
  title.replaceChildren(...plain);
}
