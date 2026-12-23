import "../site.entry";
import { bindAlbums } from "../open-album";
import { mountPage } from "../layout";
import { keptReading } from "../reading-lang";
import { TALES } from "../tales";
import { homeView } from "./home";

const root = document.querySelector<HTMLElement>("#page");
if (root) {
  const page = mountPage(root, (chrome) => homeView(chrome, TALES, keptReading() ?? chrome.lang));
  // Back from a tale by the browser's cache: its books follow the language just read.
  addEventListener("pageshow", (event) => {
    if (event.persisted) page.render();
  });
  bindAlbums(root);
}
