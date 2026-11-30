import "../fonts";
import "../tokens.css";
import "../site.css";
import "../pages.css";
import { bindCoverTap, liveTreeMode, windowStill } from "../hero";
import { startLiveTree } from "../hero-tree";
import { getLang, onLang } from "../lang";
import { mountPage } from "../layout";
import { applySearch, libraryView, type LibraryState } from "./library";

const root = document.querySelector<HTMLElement>("#page");
if (root) {
  const state: LibraryState = { reading: getLang(), query: "" };
  // The reading language follows the site's until the reader picks one here.
  onLang((lang) => (state.reading = lang));
  const page = mountPage(
    root,
    (chrome) => libraryView(chrome, state),
    (el) => {
      const input = el.querySelector<HTMLInputElement>("#recherche-conte");
      input?.addEventListener("input", () => {
        state.query = input.value;
        applySearch(el, state.query);
      });
      applySearch(el, state.query);
      for (const button of el.querySelectorAll<HTMLButtonElement>("[data-reading]")) {
        button.addEventListener("click", () => {
          state.reading = button.dataset.reading === "gcf" ? "gcf" : "fr";
          page.render();
          el.querySelector<HTMLButtonElement>(`[data-reading="${state.reading}"]`)?.focus();
        });
      }
    },
  );
  bindCoverTap(root);

  // Choosing a tale grows the tree's scene from its cover or its tile to the window, as on the
  // home page, and the tree then opens the book; the tree starts only then. The still picture
  // that grows is fetched at the first sign of interest in a tale (pointer, finger or focus on
  // it), not with the page. Under reduced motion: plain links.
  const match = (query: string): boolean => window.matchMedia(query).matches;
  if (liveTreeMode(match) !== "none") {
    startLiveTree(root, () => null, { eager: false });
    const signs = ["pointerover", "touchstart", "focusin"] as const;
    const warm = (event: Event): void => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-tale]")) return;
      new Image().src = windowStill(match);
      for (const sign of signs) root.removeEventListener(sign, warm);
    };
    for (const sign of signs) root.addEventListener(sign, warm, { passive: true });
  }
}
