import "../site.entry";
import { mountPage } from "../layout";
import {
  ABOUT_ROUTE,
  CLASSES_ID,
  LEXICON_ROUTE,
  SENT_ROUTE,
  CONTACT_ROUTE,
  sectionAt,
} from "../sections";
import { aboutView } from "./about";
import { classesView } from "./classes";
import { applyWords, lexiconView, tabAfter, type LexiconState } from "./lexicon";
import { bindContact, contactView, firstDraft, sentView } from "./contact";
import { soonView } from "./soon";

// The page of every section without an `index.html` of its own (src/site/section.html): the
// lexicon, the classes' invitation, the contact form, the about page, or a section still to come.
const root = document.querySelector<HTMLElement>("#page");
const section = sectionAt(location.pathname);

/** Mounts the lexicon: its search as one types, its tabs by click and arrow keys. */
function mountLexicon(el: HTMLElement): void {
  const state: LexiconState = { tab: "mots", query: "" };
  const select = (tab: LexiconState["tab"]): void => {
    state.tab = tab;
    lexicon.render();
    el.querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`)?.focus();
  };
  const lexicon = mountPage(
    el,
    (chrome) => lexiconView(chrome, state),
    (page) => {
      const input = page.querySelector<HTMLInputElement>("#recherche-mot");
      input?.addEventListener("input", () => {
        state.query = input.value;
        if (state.tab !== "mots") {
          state.tab = "mots";
          lexicon.render();
          const again = el.querySelector<HTMLInputElement>("#recherche-mot");
          again?.focus();
          again?.setSelectionRange(again.value.length, again.value.length);
          return;
        }
        applyWords(page, state.query);
      });
      applyWords(page, state.query);
      for (const tab of page.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
        const id = tab.dataset.tab === "proverbes" ? "proverbes" : "mots";
        tab.addEventListener("click", () => select(id));
        tab.addEventListener("keydown", (event) => {
          const next = tabAfter(id, event.key);
          if (!next) return;
          event.preventDefault();
          select(next);
        });
      }
      page.querySelector("[data-all]")?.addEventListener("click", (event) => {
        event.preventDefault();
        state.query = "";
        state.tab = "mots";
        lexicon.render();
        el.querySelector<HTMLElement>("#panneau-mots")?.focus();
      });
    },
  );
}

if (root && section) {
  if (section.id === CLASSES_ID) mountPage(root, classesView);
  else if (section.route === CONTACT_ROUTE) {
    const draft = firstDraft(location.search);
    mountPage(root, contactView, (el) => bindContact(el, draft));
  } else if (section.route === SENT_ROUTE) mountPage(root, sentView);
  else if (section.route === LEXICON_ROUTE) mountLexicon(root);
  else if (section.route === ABOUT_ROUTE) mountPage(root, aboutView);
  else mountPage(root, (chrome) => soonView(section, chrome));
}
