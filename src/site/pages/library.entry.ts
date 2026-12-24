import "../site.entry";
import { getLang, onLang } from "../lang";
import { mountPage } from "../layout";
import { MISSING_PARAM } from "../links";
import { bindAlbums } from "../open-album";
import { keepReading, keptReading } from "../reading-lang";
import type { SiteLang } from "../sections";
import { applySearch, libraryView, type LibraryState } from "./library";

const root = document.querySelector<HTMLElement>("#page");
if (root) {
  const query = new URLSearchParams(location.search);
  const state: LibraryState = {
    reading: keptReading() ?? getLang(),
    query: "",
    missing: query.has(MISSING_PARAM),
  };
  if (state.missing) {
    // Said once: a reload or a shared address is the plain library.
    query.delete(MISSING_PARAM);
    const rest = query.toString();
    history.replaceState(null, "", `${location.pathname}${rest ? `?${rest}` : ""}${location.hash}`);
  }
  // The reading language follows the site's until the reader picks one here.
  onLang((lang) => (state.reading = lang));
  const page = mountPage(
    root,
    (chrome) => libraryView(chrome, state),
    (el) => {
      const input = el.querySelector<HTMLInputElement>("#recherche-conte");
      input?.addEventListener("input", () => {
        state.query = input.value;
        state.missing = false;
        applySearch(el, state.query);
      });
      if (!state.missing) applySearch(el, state.query);
      for (const button of el.querySelectorAll<HTMLButtonElement>("[data-reading]")) {
        button.addEventListener("click", () => {
          state.reading = button.dataset.reading as SiteLang;
          keepReading(state.reading);
          page.render();
          el.querySelector<HTMLButtonElement>(`[data-reading="${state.reading}"]`)?.focus();
        });
      }
    },
  );
  // Back from a tale by the browser's cache: the library follows the language just read.
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    state.reading = keptReading() ?? getLang();
    page.render();
  });
  bindAlbums(root);
}
