import "../fonts";
import "../tokens.css";
import "../site.css";
import "../pages.css";
import { registry } from "@app/registry";
import { mountPage } from "../layout";
import { taleIdAt } from "../sections";
import { TALES } from "../tales";
import { taleView } from "./tale";

// The page of one tale (src/site/tale.html, emitted once per published tale): the tale is the
// one its address names, its text comes from the book's own story files.
const root = document.querySelector<HTMLElement>("#page");
const tale = TALES.tales.find((entry) => entry.id === taleIdAt(location.pathname));
if (root && tale) {
  const stories = await registry.loadStories(tale.id);
  mountPage(root, (chrome) => taleView(chrome, tale, stories));
}
