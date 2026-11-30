import type { TreeBoot } from "../boot";
import { plainClick } from "./layout";
import { taleOf } from "./links";
import { TREE_ROUTE, sectionAt } from "./sections";

/** Milliseconds the scene takes to grow to full screen, or back; the same as in home.css. */
const GROW_MS = 700;
/** Milliseconds the tree's interface takes to fade before the scene shrinks. */
const LEAVE_MS = 220;
/** Milliseconds the scene takes to fade in over the grown picture; the same as in home.css. */
const WAKE_MS = 600;
/** The whole stage, as a clip: nothing of it cut away. */
const OPEN = "inset(0px 0px 0px 0px round 0px)";
/** The tree page's title, shown while the scene fills the window. */
const TREE_TITLE = "L'arbre des contes — Pyébwa a Konesans";

type BootTree = typeof import("../boot").bootTree;

export interface LiveTree {
  /** Puts the scene back in the hero after the page was rendered again. */
  attach(slot: HTMLElement | null): void;
}

export interface LiveTreeOptions {
  /**
   * True: the tree starts now and comes alive in the frame. False: the still picture stays until
   * the visitor asks for the tree; the picture then grows to full screen and the tree starts
   * under it (phones and touch screens, where starting it unasked would freeze the page).
   */
  eager: boolean;
}

/**
 * The real tree in the home page's framed scene. Started eagerly, the scene is the quiet show in
 * `slotOf()`, over the still picture of that same show's first picture; once drawn, it starts the
 * show over and fades in, so the picture comes alive in place. A plain link to the tree page, or
 * to a tale's card in it (« Explorer l'arbre en 3D », a tale of the library tile: the one way,
 * `expand`), then grows this same scene to full screen instead of loading that page: the address
 * becomes the link's, the tree takes its usual input and gets its bar, turning to the tale the
 * link names, and going back shrinks it into the hero again.
 * Not started eagerly, the same link grows the still picture the same way, the tree starts once
 * the picture fills the window and fades in over it; back in the hero it stays alive.
 * One canvas all along; it is released when the page is left. The 3D code is asked for only when
 * the tree starts.
 */
export function startLiveTree(
  page: HTMLElement,
  slotOf: () => HTMLElement | null,
  { eager }: LiveTreeOptions,
): LiveTree {
  const stage = document.createElement("div");
  stage.className = "hero-stage";
  stage.inert = true;
  stage.setAttribute("aria-hidden", "true");
  slotOf()?.append(stage);
  const homeTitle = document.title;
  let app: TreeBoot["app"] | null = null;
  let makeBar: typeof import("./tree-bar").createTreeBar | null = null;
  let code: Promise<BootTree | null> | null = null;
  let ready = false;
  let full = false;
  let grown = false;
  let awake = false;
  let gone = false;
  let wanted: string | null = null;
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
      for (const side of ["top", "left", "width", "height", "clip-path"])
        stage.style.removeProperty(side);
      then();
    };
    settleTimer = setTimeout(finish, GROW_MS + 50);
  };
  const windowBox = (): DOMRect => new DOMRect(0, 0, window.innerWidth, window.innerHeight);

  /** The tree, out of its quiet show, takes the visitor's input and gets its bar. */
  const wake = (): void => {
    if (!app || awake) return;
    awake = true;
    if (wanted) app.rest(wanted);
    app.sleep(false);
    bar = makeBar?.(stage, { onHome: () => history.back() }) ?? null;
    stage.removeAttribute("aria-busy");
    stage.querySelector<HTMLElement>(".tree-bar-home")?.focus({ preventScroll: true });
    if (grown) stage.classList.remove("is-veiled");
  };

  /** The tree cannot be shown here (no WebGL, its code not reached): the still picture stays. */
  const giveUp = (): void => {
    if (gone) return;
    gone = true;
    app?.dispose();
    // Grown already, the address is the tree page's: that page says what is missing.
    if (full) location.reload();
    else stage.remove();
  };

  /** The scene has been drawn: it comes alive in the frame, or under the grown picture. */
  const onDrawn = (): void => {
    if (gone || !app) return;
    if (!stage.querySelector("canvas")) return giveUp();
    ready = true;
    // The picture stays behind the scene, which fades in over it.
    if (stage.classList.contains("is-still")) {
      stage.classList.add("is-waking");
      stage.classList.remove("is-still");
      setTimeout(() => stage.classList.remove("is-waking"), WAKE_MS);
    }
    if (full) {
      if (!app.setAmbient(false)) return location.reload();
      wake();
      return;
    }
    // The show starts over, so the scene fades in on the very picture it covers.
    app.setAmbient(true);
    stage.classList.add("is-ready");
  };

  /** Asks for the 3D code, once. */
  const load = (): Promise<BootTree | null> =>
    (code ??= Promise.all([import("../boot"), import("./tree-bar")]).then(
      ([{ bootTree }, { createTreeBar }]) => {
        makeBar = createTreeBar;
        return bootTree;
      },
      () => {
        giveUp();
        return null;
      },
    ));
  /** Starts the tree in the stage as soon as its code is in. */
  const start = (): void =>
    void load().then((bootTree) => {
      if (!bootTree || gone || app) return;
      const booted = bootTree(stage, { ambient: true });
      app = booted.app;
      void booted.drawn.then(onDrawn);
    });

  /**
   * Grows the scene to full screen and hands it to the visitor, turned to the card of `taleId`
   * when one is named. False when it cannot.
   */
  const expand = (taleId: string | null = null): boolean => {
    if (gone) return false;
    if (full) {
      // Asked back while its interface was fading out: the tree stays.
      if (leaveTimer !== undefined) {
        clearTimeout(leaveTimer);
        leaveTimer = undefined;
        if (awake) stage.classList.remove("is-veiled");
      }
      if (taleId) {
        wanted = taleId;
        if (awake) app?.rest(taleId);
      }
      return true;
    }
    // Started eagerly and not drawn yet: the link is followed as a change of page.
    if (!ready && eager) return false;
    finish();
    // The tree's interface comes veiled, and shows once the scene has grown.
    stage.classList.add("is-veiled");
    if (ready && !app?.setAmbient(false)) {
      stage.classList.remove("is-veiled");
      return false;
    }
    wanted = taleId;
    full = true;
    grown = false;
    if (!ready) {
      // The still picture is what grows; the tree's code comes meanwhile.
      const still = page.querySelector<HTMLImageElement>(".hero-still");
      if (still?.currentSrc)
        stage.style.background = `url("${still.currentSrc}") center / cover no-repeat`;
      stage.classList.add("is-still");
      stage.setAttribute("aria-busy", "true");
      void load();
    }
    const from = stage.getBoundingClientRect();
    const clip = frameClip(from);
    scrollY = window.scrollY;
    document.body.append(stage);
    stage.classList.add("is-full");
    stage.inert = false;
    stage.removeAttribute("aria-hidden");
    page.inert = true;
    document.title = TREE_TITLE;
    if (ready) wake();
    else {
      stage.tabIndex = -1;
      stage.focus({ preventScroll: true });
    }
    // The page under the stage turns into the tree page once the stage covers it.
    move(from, windowBox(), clip, OPEN, () => {
      document.documentElement.classList.add("tree-page");
      grown = true;
      if (awake) stage.classList.remove("is-veiled");
      // Building the tree holds the page for a moment: not while the picture is moving.
      else if (!app) start();
    });
    return true;
  };

  /** Fades the tree's interface out, then shrinks the scene back into the hero. */
  const shrink = (): void => {
    if (!full || gone || leaveTimer !== undefined) return;
    stage.classList.add("is-veiled");
    leaveTimer = setTimeout(leave, awake ? LEAVE_MS : 0);
  };
  /** Shrinks the scene back into the hero; a book still open there needs the page afresh. */
  const leave = (): void => {
    leaveTimer = undefined;
    stage.classList.remove("is-veiled");
    if (!full || gone) return;
    finish();
    if (awake && !app?.setAmbient(true)) {
      location.reload();
      return;
    }
    full = false;
    grown = false;
    awake = false;
    bar?.dispose();
    bar = null;
    document.documentElement.classList.remove("tree-page");
    page.inert = false;
    window.scrollTo(0, scrollY);
    document.title = homeTitle;
    stage.inert = true;
    stage.removeAttribute("tabindex");
    stage.removeAttribute("aria-busy");
    stage.setAttribute("aria-hidden", "true");
    page.querySelector<HTMLElement>(".hero-cta a")?.focus({ preventScroll: true });
    const slot = slotOf();
    const back = (): void => {
      stage.classList.remove("is-full");
      if (ready) stage.classList.add("is-ready");
      slotOf()?.append(stage);
    };
    const to = slot?.getBoundingClientRect();
    if (to?.width) move(windowBox(), to, OPEN, frameClip(to), back);
    else back();
  };

  const onTreeRoute = (): boolean => sectionAt(location.pathname)?.route === TREE_ROUTE;

  if (eager) start();

  // Out of sight (the page scrolled, a narrow window hiding the stage), the scene is not drawn.
  const sight = new IntersectionObserver((entries) => {
    if (gone || full || !ready) return;
    app?.sleep(!entries.some((entry) => entry.isIntersecting));
  });
  sight.observe(stage);

  document.addEventListener("click", (event) => {
    if (gone || full || event.defaultPrevented || !plainClick(event)) return;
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
    app?.dispose();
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
