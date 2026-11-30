import "../fonts";
import "../tokens.css";
import "../site.css";
import "../pages.css";
import { mountPage } from "../layout";
import { CLASSES_ID, sectionAt } from "../sections";
import { classesView, enhanceCopy } from "./classes";
import { soonView } from "./soon";

// The page of every section without an `index.html` of its own (src/site/section.html): the
// classes' invitation, or a section still to come.
const root = document.querySelector<HTMLElement>("#page");
const section = sectionAt(location.pathname);
if (root && section) {
  if (section.id === CLASSES_ID)
    mountPage(root, classesView, (el) => enhanceCopy(el, navigator.clipboard));
  else mountPage(root, (chrome) => soonView(section, chrome));
}
