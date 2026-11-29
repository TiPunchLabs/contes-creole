import type { BookManifest } from "@app/contract";
import { createShelf, type ShelfAction } from "./shelf";

export interface CardLabel {
  index: number;
  /** Screen point just below the card. */
  x: number;
  y: number;
  /** Screen y of the card's centre. */
  cy: number;
  opacity: number;
  book: BookManifest;
}

/** The storyteller on screen: centre x, head and feet y, in pixels. */
export interface TellerBox {
  x: number;
  top: number;
  bottom: number;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Kréyòl name of the way into a tale (the old fiche's button), kept for the card's accessible name. */
const ENTER_TALE = "Antré adan kont-la";

/**
 * Screen box of a card from its projected centre and under-point: the card is 1.5 × 2.1 units and
 * `y` sits 1.25 units under its centre.
 */
export function cardBox(card: { x: number; y: number; cy: number }): Box {
  const unit = Math.max(0, card.y - card.cy) / 1.25;
  const width = 1.5 * unit;
  const height = 2.1 * unit;
  return {
    left: Math.round(card.x - width / 2),
    top: Math.round(card.cy - height / 2),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/** Screen box of the storyteller: as wide as his photo (0.59 of its height), head to feet. */
export function tellerBox(teller: TellerBox): Box {
  const height = Math.max(0, teller.bottom - teller.top);
  const width = height * 0.6;
  return {
    left: Math.round(teller.x - width / 2),
    top: Math.round(teller.top),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/** Places a transparent entry point over a box of the scene. */
function place(el: HTMLElement, box: Box): void {
  el.style.left = `${box.left}px`;
  el.style.top = `${box.top}px`;
  el.style.width = `${box.width}px`;
  el.style.height = `${box.height}px`;
}

/**
 * Tree HUD: the page's heading (read, not shown), the bar of the turn round the tree, the shelf,
 * and two keyboard entry points laid over the scene: the near card (its tale) and the storyteller
 * (a tale at random). Pointers keep hitting the 3D scene: these entry points let them through and
 * only take the focus. `swipe` (smartphones): the turn's bar is unseen and the shelf has no
 * scrollbar.
 */
export function createTreeOverlay(
  container: HTMLElement,
  books: BookManifest[],
  handlers: {
    swipe?: boolean;
    onEnter(bookId: string): void;
    onShelf(index: number, action: ShelfAction): void;
    /** The near card's entry point took or lost the focus. */
    onCardFocus(focused: boolean): void;
    onTeller(): void;
    /** The storyteller's entry point took or lost the focus. */
    onTellerFocus(focused: boolean): void;
  },
): {
  /** `turn`: how far round the tree the view is, from 0 (the opening view) to 1 (back to it). */
  update(turn: number, label: CardLabel | null, near: number, teller: TellerBox | null): void;
  /** Names the storyteller's entry point: his call to a tale, or why there is none. */
  setTeller(text: string, available: boolean): void;
  /** Reads a short message out to screen readers. */
  announce(text: string): void;
  dispose(): void;
} {
  const el = document.createElement("div");
  el.className = handlers.swipe ? "tree-overlay is-phone" : "tree-overlay";
  el.innerHTML = `
    <h1 class="tree-sr" lang="gcf">Pyébwa a Konesans</h1>
    <button type="button" class="tree-hit tree-book" hidden><span class="tree-sr"><span class="tree-book-title"></span> — <span lang="gcf">${ENTER_TALE}</span></span></button>
    <button type="button" class="tree-hit tree-teller" lang="fr" hidden><span class="tree-sr"></span></button>
    <p class="tree-sr" role="status" aria-live="polite"></p>
    <div class="tree-climb"><div class="tree-climb-thumb"></div></div>`;
  container.append(el);
  const part = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const found = el.querySelector<T>(selector);
    if (!found) throw new Error(`tree overlay: missing ${selector}`);
    return found;
  };
  const enter = part<HTMLButtonElement>("button.tree-book");
  const enterTitle = part(".tree-book-title");
  const teller = part<HTMLButtonElement>(".tree-teller");
  const tellerName = part(".tree-teller .tree-sr");
  const status = part("[role=status]");
  const thumb = part(".tree-climb-thumb");
  const shelf = createShelf(el, books, handlers.onShelf);
  let current: BookManifest | null = null;
  let shownNear = -2;
  let shownBook: BookManifest | null = null;

  enter.addEventListener("click", () => {
    if (current) handlers.onEnter(current.id);
  });
  teller.addEventListener("click", () => handlers.onTeller());
  enter.addEventListener("focus", () => handlers.onCardFocus(true));
  enter.addEventListener("blur", () => handlers.onCardFocus(false));
  teller.addEventListener("focus", () => handlers.onTellerFocus(true));
  teller.addEventListener("blur", () => handlers.onTellerFocus(false));

  return {
    update(turn, next, near, tellerAt) {
      thumb.style.top = `calc((100% - 24px) * ${turn})`;
      if (near !== shownNear) {
        shownNear = near;
        shelf.setNear(near);
      }
      current = next ? next.book : null;
      if (!next) {
        enter.hidden = true;
        shownBook = null;
      } else {
        if (next.book !== shownBook) {
          shownBook = next.book;
          enter.hidden = false;
          enterTitle.lang = next.book.card.lang ?? "gcf";
          enterTitle.textContent = next.book.card.title;
        }
        place(enter, cardBox(next));
      }
      // Back from a random tale the camera rests on its card, away from the storyteller: the focus
      // moves on to that card rather than falling back to the page.
      if (!tellerAt && document.activeElement === teller && next) {
        enter.focus({ preventScroll: true });
      }
      teller.hidden = !tellerAt;
      if (tellerAt) place(teller, tellerBox(tellerAt));
    },
    setTeller(text, available) {
      tellerName.textContent = text;
      teller.setAttribute("aria-disabled", String(!available));
    },
    announce(text) {
      // Emptied first so the same message is read again on a second press.
      status.textContent = "";
      requestAnimationFrame(() => {
        status.textContent = text;
      });
    },
    dispose() {
      shelf.dispose();
      el.remove();
    },
  };
}
