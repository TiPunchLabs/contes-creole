import { bootTree } from "../boot";
import { plainClick } from "./layout";
import { taleOf } from "./links";
import { TREE_ROUTE, sectionAt } from "./sections";
import { createTreeBar } from "./tree-bar";

/** Milliseconds the scene takes to grow to full screen, or back; the same as in site.css. */
const GROW_MS = 700;
/** The tree page's title, shown while the scene fills the window. */
const TREE_TITLE = "L'arbre des contes — Pyébwa a Konesans";

export interface LiveTree {
  /** Puts the scene back in the hero after the page was rendered again. */
  attach(slot: HTMLElement | null): void;
}

/**
 * The real tree in the home page's framed scene. The scene starts as the quiet show in `slotOf()`, over
 * the still picture of that same show's first picture; once drawn, it starts the show over and
 * fades in, so the picture comes alive in place. A plain link to the tree page, or to a tale's
 * card in it (« Explorer l'arbre en 3D », a tale of the library tile: the one way, `expand`), then
 * grows this same scene to full screen instead of loading that page: the address becomes the
 * link's, the tree takes its usual input and gets its bar, turning to the tale the link names,
 * and going back shrinks it into the hero again.
 * One canvas all along; it is released when the page is left.
 */
export function startLiveTree(page: HTMLElement, slotOf: () => HTMLElement | null): LiveTree {
  const stage = document.createElement("div");
  stage.className = "hero-stage";
  stage.inert = true;
  stage.setAttribute("aria-hidden", "true");
  slotOf()?.append(stage);
  const { app, drawn } = bootTree(stage, { ambient: true });
  const homeTitle = document.title;
  let ready = false;
  let full = false;
  let gone = false;
  let bar: { dispose(): void } | null = null;
  let scrollY = 0;
  let settle: (() => void) | null = null;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  /** Ends the move under way at once, if any. */
  const finish = (): void => {
    clearTimeout(settleTimer);
    const end = settle;
    settle = null;
    end?.();
  };
  /** Moves the fixed stage from one box of the window to another, then calls `then`. */
  const move = (from: DOMRect, to: DOMRect, then: () => void): void => {
    const place = (box: DOMRect): void => {
      stage.style.top = `${box.top}px`;
      stage.style.left = `${box.left}px`;
      stage.style.width = `${box.width}px`;
      stage.style.height = `${box.height}px`;
    };
    stage.classList.remove("is-moving");
    place(from);
    void stage.offsetWidth;
    stage.classList.add("is-moving");
    place(to);
    settle = () => {
      stage.classList.remove("is-moving");
      stage.removeAttribute("style");
      then();
    };
    settleTimer = setTimeout(finish, GROW_MS + 50);
  };
  const windowBox = (): DOMRect => new DOMRect(0, 0, window.innerWidth, window.innerHeight);

  /**
   * Grows the scene to full screen and hands it to the visitor, turned to the card of `taleId`
   * when one is named. False when it cannot.
   */
  const expand = (taleId: string | null = null): boolean => {
    if (!ready || gone) return false;
    if (full) {
      if (taleId) app.rest(taleId);
      return true;
    }
    finish();
    if (!app.setAmbient(false)) return false;
    if (taleId) app.rest(taleId);
    full = true;
    const from = stage.getBoundingClientRect();
    scrollY = window.scrollY;
    document.documentElement.classList.add("tree-page");
    document.body.append(stage);
    stage.classList.add("is-full");
    stage.inert = false;
    stage.removeAttribute("aria-hidden");
    page.inert = true;
    app.sleep(false);
    bar = createTreeBar(stage, { onHome: () => history.back() });
    document.title = TREE_TITLE;
    stage.querySelector<HTMLElement>(".tree-bar-home")?.focus({ preventScroll: true });
    move(from, windowBox(), () => undefined);
    return true;
  };

  /** Shrinks the scene back into the hero; a book still open there needs the page afresh. */
  const shrink = (): void => {
    if (!full || gone) return;
    finish();
    if (!app.setAmbient(true)) {
      location.reload();
      return;
    }
    full = false;
    bar?.dispose();
    bar = null;
    document.documentElement.classList.remove("tree-page");
    page.inert = false;
    window.scrollTo(0, scrollY);
    document.title = homeTitle;
    stage.inert = true;
    stage.setAttribute("aria-hidden", "true");
    page.querySelector<HTMLElement>(".hero-cta a")?.focus({ preventScroll: true });
    const slot = slotOf();
    const back = (): void => {
      stage.classList.remove("is-full");
      slotOf()?.append(stage);
    };
    const to = slot?.getBoundingClientRect();
    if (to?.width) move(windowBox(), to, back);
    else back();
  };

  const onTreeRoute = (): boolean => sectionAt(location.pathname)?.route === TREE_ROUTE;

  void drawn.then(() => {
    if (gone) return;
    // No canvas: WebGL is not available here, the still picture stays.
    if (!stage.querySelector("canvas")) {
      gone = true;
      app.dispose();
      stage.remove();
      return;
    }
    ready = true;
    // The show starts over, so the scene fades in on the very picture it covers.
    app.setAmbient(true);
    stage.classList.add("is-ready");
  });

  // Out of sight (the page scrolled, a narrow window hiding the stage), the scene is not drawn.
  const sight = new IntersectionObserver((entries) => {
    if (gone || full) return;
    app.sleep(!entries.some((entry) => entry.isIntersecting));
  });
  sight.observe(stage);

  document.addEventListener("click", (event) => {
    if (!ready || gone || full || event.defaultPrevented || !plainClick(event)) return;
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link || link.target || link.origin !== location.origin) return;
    if (link.pathname !== TREE_ROUTE || link.hash) return;
    const tale = taleOf(link.search);
    if (tale === undefined || !expand(tale)) return;
    event.preventDefault();
    history.pushState({ tree: true }, "", link.pathname + link.search);
  });
  window.addEventListener("popstate", () => {
    if (gone) return;
    if (!onTreeRoute()) shrink();
    else if (!expand(taleOf(location.search) ?? null)) location.reload();
  });
  // Leaving the page releases the scene; a page the browser brings back from its cache has
  // nothing left to show there, so it loads again (at the tree's address: the tree page).
  window.addEventListener("pagehide", () => {
    if (gone) return;
    gone = true;
    sight.disconnect();
    app.dispose();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && gone) location.reload();
  });

  return {
    attach(slot) {
      if (!gone && !full && slot && stage.parentElement !== slot) slot.append(stage);
    },
  };
}
