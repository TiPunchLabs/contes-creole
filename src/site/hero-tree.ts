import { bootTree } from "../boot";
import { plainClick } from "./layout";
import { taleOf } from "./links";
import { TREE_ROUTE, sectionAt } from "./sections";
import { createTreeBar } from "./tree-bar";

/** Milliseconds the scene takes to grow to full screen, or back; the same as in site.css. */
const GROW_MS = 700;
/** Milliseconds the tree's interface takes to fade before the scene shrinks. */
const LEAVE_MS = 220;
/** The whole stage, as a clip: nothing of it cut away. */
const OPEN = "inset(0px 0px 0px 0px round 0px)";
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
  let leaveTimer: ReturnType<typeof setTimeout> | undefined;

  /** Ends the move under way at once, if any. */
  const finish = (): void => {
    clearTimeout(settleTimer);
    const end = settle;
    settle = null;
    end?.();
  };
  /**
   * The window the hero's rounded frame opens on the stage standing at `box`, as a clip: what the
   * visitor sees of the scene while it is in the frame.
   */
  const frameClip = (box: DOMRect): string => {
    const frame = page.querySelector<HTMLElement>(".hero-scene");
    if (!frame) return OPEN;
    const outer = frame.getBoundingClientRect();
    const style = getComputedStyle(frame);
    const edge = parseFloat(style.borderTopWidth) || 0;
    const round = Math.max(0, (parseFloat(style.borderTopLeftRadius) || 0) - edge);
    const cut = (px: number): string => `${Math.max(0, px)}px`;
    return `inset(${cut(outer.top + edge - box.top)} ${cut(box.right - outer.right + edge)} ${cut(box.bottom - outer.bottom + edge)} ${cut(outer.left + edge - box.left)} round ${round}px)`;
  };
  /**
   * Moves the fixed stage from one box of the window to another, its clip from one to the other,
   * then calls `then`.
   */
  const move = (
    from: DOMRect,
    to: DOMRect,
    clipFrom: string,
    clipTo: string,
    then: () => void,
  ): void => {
    const place = (box: DOMRect, clip: string): void => {
      stage.style.top = `${box.top}px`;
      stage.style.left = `${box.left}px`;
      stage.style.width = `${box.width}px`;
      stage.style.height = `${box.height}px`;
      stage.style.clipPath = clip;
    };
    stage.classList.remove("is-moving");
    place(from, clipFrom);
    void stage.offsetWidth;
    stage.classList.add("is-moving");
    place(to, clipTo);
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
      // Asked back while its interface was fading out: the tree stays.
      if (leaveTimer !== undefined) {
        clearTimeout(leaveTimer);
        leaveTimer = undefined;
        stage.classList.remove("is-veiled");
      }
      if (taleId) app.rest(taleId);
      return true;
    }
    finish();
    // The tree's interface comes veiled, and shows once the scene has grown.
    stage.classList.add("is-veiled");
    if (!app.setAmbient(false)) {
      stage.classList.remove("is-veiled");
      return false;
    }
    if (taleId) app.rest(taleId);
    full = true;
    const from = stage.getBoundingClientRect();
    const clip = frameClip(from);
    scrollY = window.scrollY;
    document.body.append(stage);
    stage.classList.add("is-full");
    stage.inert = false;
    stage.removeAttribute("aria-hidden");
    page.inert = true;
    app.sleep(false);
    bar = createTreeBar(stage, { onHome: () => history.back() });
    document.title = TREE_TITLE;
    stage.querySelector<HTMLElement>(".tree-bar-home")?.focus({ preventScroll: true });
    // The page under the stage turns into the tree page once the stage covers it.
    move(from, windowBox(), clip, OPEN, () => {
      document.documentElement.classList.add("tree-page");
      stage.classList.remove("is-veiled");
    });
    return true;
  };

  /** Fades the tree's interface out, then shrinks the scene back into the hero. */
  const shrink = (): void => {
    if (!full || gone || leaveTimer !== undefined) return;
    stage.classList.add("is-veiled");
    leaveTimer = setTimeout(leave, LEAVE_MS);
  };
  /** Shrinks the scene back into the hero; a book still open there needs the page afresh. */
  const leave = (): void => {
    leaveTimer = undefined;
    stage.classList.remove("is-veiled");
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
    if (to?.width) move(windowBox(), to, OPEN, frameClip(to), back);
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
