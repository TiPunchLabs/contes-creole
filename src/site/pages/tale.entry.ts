import "../site.entry";
import { registry } from "@app/registry";
import { onLang } from "../lang";
import { mountPage } from "../layout";
import { bindAlbums } from "../open-album";
import { taleIdAt, type SiteLang } from "../sections";
import { TALES } from "../tales";
import { taleView } from "./tale";

// The page of one tale (src/site/tale.html, emitted once per published tale): the tale is the
// one its address names, its text comes from the book's own story files.
const root = document.querySelector<HTMLElement>("#page");
const tale = TALES.find((entry) => entry.id === taleIdAt(location.pathname));
if (root && tale) {
  const stories = await registry.loadStories(tale.id);
  let tab: SiteLang | undefined;
  // The opening in front follows the site's language until the reader picks one here.
  onLang(() => (tab = undefined));
  const page = mountPage(
    root,
    (chrome) => taleView(chrome, tale, stories, tab),
    (el) => {
      const tabs = [...el.querySelectorAll<HTMLButtonElement>("[data-opening]")];
      const select = (button: HTMLButtonElement): void => {
        tab = button.dataset.opening === "gcf" ? "gcf" : "fr";
        page.render();
        root.querySelector<HTMLButtonElement>(`[data-opening="${tab}"]`)?.focus();
      };
      tabs.forEach((button, index) => {
        button.addEventListener("click", () => select(button));
        button.addEventListener("keydown", ({ key }) => {
          const step = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
          if (step) select(tabs[(index + step + tabs.length) % tabs.length]);
        });
      });
    },
  );
  bindAlbums(root);
}
