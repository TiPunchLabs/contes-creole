import "@fontsource/figtree/400.css";
import "@fontsource/figtree/600.css";
import "./tokens.css";
import "./tree-bar.css";
import { getLang, onLang, setLang } from "./lang";
import { ICON_BACK, esc, langSwitch, plainClick } from "./layout";
import { HOME, LIBRARY_ROUTE } from "./sections";
import { STRINGS } from "./strings";

/**
 * The tree page's only addition: a discreet bar back to the site (home, the tales as a list) and
 * the language switch. `onHome` replaces following the home link, where the home page is already
 * under the tree. It lets the scene take every pointer outside its own controls, hands it
 * the wheel turned over them, and steps aside while a book is open (see tree-bar.css).
 */
export function createTreeBar(
  parent: HTMLElement,
  options: { onHome?: () => void } = {},
): { dispose(): void } {
  const nav = document.createElement("nav");
  nav.className = "tree-bar";
  const render = (): void => {
    const lang = getLang();
    const t = STRINGS[lang];
    nav.setAttribute("aria-label", t.siteNav);
    nav.lang = lang;
    nav.innerHTML = `
      <div class="tree-bar-links">
        <a class="tree-bar-home" href="${HOME}">${ICON_BACK}${esc(t.home)}</a>
        <a href="${LIBRARY_ROUTE}">${esc(t.listView)}</a>
      </div>
      ${langSwitch(lang, t.language)}`;
    nav.querySelector(".tree-bar-home")?.addEventListener("click", (event) => {
      if (!options.onHome || !(event instanceof MouseEvent) || !plainClick(event)) return;
      event.preventDefault();
      options.onHome();
    });
    for (const button of nav.querySelectorAll<HTMLButtonElement>("[data-lang]")) {
      button.addEventListener("click", () => {
        const next = button.dataset.lang === "gcf" ? "gcf" : "fr";
        setLang(next);
        nav.querySelector<HTMLButtonElement>(`[data-lang="${next}"]`)?.focus();
      });
    }
  };
  // The wheel climbs the tree wherever the pointer rests, this bar's controls included.
  nav.addEventListener("wheel", (event) => {
    parent.querySelector(".app-tree")?.dispatchEvent(new WheelEvent("wheel", event));
  });
  const stop = onLang(render);
  render();
  parent.append(nav);
  return {
    dispose() {
      stop();
      nav.remove();
    },
  };
}
