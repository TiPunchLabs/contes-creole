import "../site.entry";
import { mountPage } from "../layout";
import {
  ABOUT_ROUTE,
  CLASSES_ID,
  PROVERBS_ROUTE,
  SENT_ROUTE,
  CONTACT_ROUTE,
  sectionAt,
} from "../sections";
import { aboutView } from "./about";
import { classesView } from "./classes";
import { proverbsView } from "./proverbs";
import { bindContact, contactView, firstDraft, sentView } from "./contact";
import { soonView } from "./soon";

// The page of every section without an `index.html` of its own (src/site/section.html): the
// proverbs, the classes' invitation, the contact form, the about page, or a section still to come.
const root = document.querySelector<HTMLElement>("#page");
const section = sectionAt(location.pathname);

if (root && section) {
  if (section.id === CLASSES_ID) mountPage(root, classesView);
  else if (section.route === CONTACT_ROUTE) {
    const draft = firstDraft(location.search);
    mountPage(root, contactView, (el) => bindContact(el, draft));
  } else if (section.route === SENT_ROUTE) mountPage(root, sentView);
  else if (section.route === PROVERBS_ROUTE) mountPage(root, proverbsView);
  else if (section.route === ABOUT_ROUTE) mountPage(root, aboutView);
  else mountPage(root, (chrome) => soonView(section, chrome));
}
