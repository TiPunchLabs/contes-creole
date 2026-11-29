import "../fonts";
import "../tokens.css";
import "../site.css";
import type { LiveTree } from "../hero-tree";
import { liveTreeAllowed } from "../hero";
import { mountPage } from "../layout";
import { enhanceCopy } from "./classes";
import { homeView } from "./home";

/** Wait after `load` before the real tree is asked for, so the page's own paint comes first. */
const AFTER_LOAD_MS = 600;

const root = document.querySelector<HTMLElement>("#page");
if (root) {
  const slot = (): HTMLElement | null => root.querySelector<HTMLElement>(".hero-stage-slot");
  let live: LiveTree | null = null;
  mountPage(
    root,
    (chrome) => homeView(chrome, { growSlot: import.meta.env.DEV }),
    (el) => {
      live?.attach(slot());
      enhanceCopy(el, navigator.clipboard);
    },
  );

  // The real tree comes after the page: once everything has loaded, the fonts are in, the page
  // has been painted with them and the browser is idle, and only where it is welcome. Until
  // then, and everywhere else, the still picture of the scene is the hero.
  const bringTree = (): void => {
    if (!liveTreeAllowed((query) => window.matchMedia(query).matches)) return;
    void import("../hero-tree").then(({ startLiveTree }) => {
      live = startLiveTree(root, slot);
    });
  };
  const whenIdle = (): void => {
    const painted = new Promise((resolve) => setTimeout(resolve, AFTER_LOAD_MS));
    void Promise.all([document.fonts.ready, painted]).then(() => {
      if ("requestIdleCallback" in window) requestIdleCallback(bringTree, { timeout: 4000 });
      else setTimeout(bringTree, 300);
    });
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
}
