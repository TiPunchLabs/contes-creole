import "../fonts";
import "../tokens.css";
import "../site.css";
import "../home.css";
import { bindSceneTap, liveTreeMode } from "../hero";
import { startLiveTree, type LiveTree } from "../hero-tree";
import { mountPage } from "../layout";
import { homeView } from "./home";

/** Wait after `load` before the real tree is asked for, so the page's own paint comes first. */
const AFTER_LOAD_MS = 600;

const root = document.querySelector<HTMLElement>("#page");
if (root) {
  const slot = (): HTMLElement | null => root.querySelector<HTMLElement>(".hero-stage-slot");
  let live: LiveTree | null = null;
  mountPage(
    root,
    (chrome) => homeView(chrome),
    () => live?.attach(slot()),
  );
  bindSceneTap(root);

  // The real tree comes after the page. With a mouse and a wide window: once everything has
  // loaded, the fonts are in, the page has been painted with them and the browser is idle. On a
  // phone or a touch screen: when the visitor opens it, the still picture growing into it. Under
  // reduced motion the still picture of the scene stays the hero.
  const mode = liveTreeMode((query) => window.matchMedia(query).matches);
  const bringTree = (): void => {
    live = startLiveTree(root, slot, { eager: true });
  };
  const whenIdle = (): void => {
    const painted = new Promise((resolve) => setTimeout(resolve, AFTER_LOAD_MS));
    void Promise.all([document.fonts.ready, painted]).then(() => {
      if ("requestIdleCallback" in window) requestIdleCallback(bringTree, { timeout: 4000 });
      else setTimeout(bringTree, 300);
    });
  };
  if (mode === "asked") live = startLiveTree(root, slot, { eager: false });
  else if (mode === "eager") {
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
  }
}
