import "../fonts";
import "../tokens.css";
import "../site.css";
import "../pages.css";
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
}
