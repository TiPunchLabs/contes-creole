import "./reading-ui.css";
import { libraryLabel } from "@shared/brand";
import type { Stories, StoryPage } from "../contract";
import { LANG_NAMES, readingLangs, storyFor, type ReadingLang } from "../languages";

export interface ReadingState {
  page: number;
  lang: ReadingLang;
  showHint: boolean;
  /** "Scène seule": the card is hidden, the scene and the controls stay. */
  textHidden: boolean;
}

export interface ReadingEvents {
  onPage(index: number): void;
  onLang(lang: ReadingLang): void;
  onBack(): void;
  onToggleText(): void;
}

export interface ReadingUI {
  /** `langsOnly`: only the language switch, for a book that brings its own reading interface. */
  open(stories: Stories, options?: { langsOnly?: boolean }): void;
  render(state: ReadingState): void;
  close(): void;
}

/** Page arrow: points right for the next page; the previous one turns it to the left (CSS). */
const ARROW = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 8h12M9 3l5 5-5 5"/></svg>`;
/** The hint's arrow points down: it invites scrolling, not a page direction. */
const SCROLL_ARROW = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 2v12M3 9l5 5 5-5"/></svg>`;
const SCROLL_HINT = `<div class="reading-hint" aria-hidden="true"><span lang="fr">Défilez pour continuer</span>${SCROLL_ARROW}</div>`;
/** Smartphones turn the page with a swipe to the left: the hint's arrow points that way. */
const SWIPE_HINT = `<div class="reading-hint is-swipe" aria-hidden="true">${ARROW}<span lang="fr">Glissez pour continuer</span></div>`;
const BACK = `<svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M7 1 2 6l5 5M2 6h17"/></svg>`;
const TEXT_ON = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.5h10v15H5zM8 7h4M8 10h4M8 13h2"/></svg>`;
const TEXT_OFF = TEXT_ON.replace("M8 13h2", "M8 13h2M2.5 2.5l15 15");
/** Proposed wording, pending the owner's approval (M1); no Kréyòl equivalent yet. */
const TOGGLE_LABELS = { hide: "Masquer le texte", show: "Afficher le texte" } as const;
/** Circular arrow: back to the first page. */
const REREAD = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 1 0 1.8-4.1M2.5 2v3h3"/></svg>`;
/** Same wording as Mila's last page; French, like the other reading controls. */
const REREAD_LABEL = "Relire le conte";
const FADE_MS = 320;

/** Page blocks as paragraphs; block HTML is already escaped by the story parser. */
const blocksHtml = (page: StoryPage): string =>
  page.blocks.map((b) => `<p class="reading-${b.kind}">${b.html}</p>`).join("");

/**
 * Shared reading overlay: text card, language switch, page counter and buttons (the last page
 * offers to read the tale again), text toggle, back button, hint. `swipe`: the hint invites a
 * swipe to the left (smartphones) instead of scrolling.
 */
export function createReadingUI(
  root: HTMLElement,
  events: ReadingEvents,
  options: { swipe?: boolean } = {},
): ReadingUI {
  const el = document.createElement("div");
  el.className = "reading";
  el.hidden = true;
  el.innerHTML = `
    <button type="button" class="reading-back">${BACK}<span></span></button>
    <div class="reading-langs" role="group"></div>
    <article class="reading-card" aria-live="polite">
      <div class="reading-head"><div class="reading-label"></div><div class="reading-num"></div></div>
      <h2 class="reading-title"></h2>
      <div class="reading-body"></div>
      <div class="reading-gloss" lang="fr" hidden></div>
    </article>
    <div class="reading-arrows">
      <button type="button" class="reading-toggle" lang="fr"></button>
      <button type="button" class="reading-prev" aria-label="Page précédente">${ARROW}</button>
      <p class="reading-count" aria-live="polite"></p>
      <button type="button" class="reading-next" aria-label="Page suivante">${ARROW}</button>
      <button type="button" class="reading-reread" lang="fr" aria-label="${REREAD_LABEL}" title="${REREAD_LABEL}" hidden>${REREAD}<span>${REREAD_LABEL}</span></button>
    </div>
    ${options.swipe ? SWIPE_HINT : SCROLL_HINT}`;
  root.append(el);

  const part = <T extends HTMLElement>(selector: string): T => {
    const found = el.querySelector<T>(selector);
    if (!found) throw new Error(`reading UI: missing ${selector}`);
    return found;
  };
  const langs = part(".reading-langs");
  const card = part(".reading-card");
  const label = part(".reading-label");
  const num = part(".reading-num");
  const title = part(".reading-title");
  const body = part(".reading-body");
  const gloss = part(".reading-gloss");
  const count = part(".reading-count");
  const hint = part(".reading-hint");
  const toggle = part(".reading-toggle");
  const next = part(".reading-next");
  const reread = part(".reading-reread");

  let stories: Stories | null = null;
  let current: ReadingState = { page: 0, lang: "gcf", showHint: false, textHidden: false };
  let shown = -1;
  let fadeTimer: ReturnType<typeof setTimeout> | undefined;

  const back = part(".reading-back");
  back.addEventListener("click", () => events.onBack());
  part(".reading-prev").addEventListener("click", () => events.onPage(current.page - 1));
  next.addEventListener("click", () => events.onPage(current.page + 1));
  reread.addEventListener("click", () => events.onPage(0));
  toggle.addEventListener("click", () => events.onToggleText());

  const button = (className: string, text: string, onClick: () => void): HTMLButtonElement => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = text;
    b.addEventListener("click", onClick);
    return b;
  };

  return {
    open(next, options = {}) {
      stories = next;
      shown = -1;
      el.hidden = false;
      el.classList.toggle("is-langs-only", options.langsOnly === true);
      langs.replaceChildren(
        ...readingLangs(next).map((lang) => {
          const b = button("", LANG_NAMES[lang], () => events.onLang(lang));
          b.dataset.lang = lang;
          b.lang = lang === "bi" ? "gcf" : lang;
          return b;
        }),
      );
    },
    render(state) {
      if (!stories) return;
      current = state;
      const story = storyFor(stories, state.lang);
      const page = story.pages[state.page];
      if (!page) return;
      card.lang = story === stories.fr ? "fr" : story === stories.en ? "en" : "gcf";
      const library = libraryLabel(state.lang);
      back.lang = state.lang === "fr" ? "fr" : "gcf";
      back.setAttribute("aria-label", library);
      part(".reading-back span").textContent = library;
      label.textContent = page.label;
      // A translation without its own label shows the Kréyòl one (registry withLabels).
      const inherited =
        story !== stories.gcf &&
        page.label === stories.gcf.pages.find((p) => p.id === page.id)?.label;
      if (inherited) label.lang = "gcf";
      else label.removeAttribute("lang");
      num.textContent = `${state.page + 1} / ${story.pages.length}`;
      count.textContent = num.textContent;
      title.textContent = page.title;
      body.innerHTML = blocksHtml(page);
      const french = state.lang === "bi" ? stories.fr?.pages[state.page] : undefined;
      gloss.hidden = !french;
      gloss.innerHTML = french ? blocksHtml(french) : "";
      for (const b of langs.children) {
        b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.lang === state.lang));
      }
      // On the last page there is no next page: the main action becomes reading the tale again.
      const last = state.page === story.pages.length - 1 && story.pages.length > 1;
      const swap = last ? next : reread;
      const focused = document.activeElement === swap;
      next.hidden = last;
      reread.hidden = !last;
      if (focused) (last ? reread : next).focus();
      hint.hidden = !state.showHint;
      card.hidden = state.textHidden;
      // The card's live region already says "3 / 12"; the counter speaks only when the card is hidden.
      count.setAttribute("aria-hidden", String(!state.textHidden));
      const action = state.textHidden ? TOGGLE_LABELS.show : TOGGLE_LABELS.hide;
      if (toggle.getAttribute("aria-label") !== action) {
        toggle.setAttribute("aria-label", action);
        toggle.title = action;
        toggle.innerHTML = state.textHidden ? TEXT_ON : TEXT_OFF;
      }
      // A new page starts at its top, even if the last one was scrolled to its end.
      if (shown !== state.page) card.scrollTop = 0;
      if (shown !== -1 && shown !== state.page) {
        card.classList.add("is-changing");
        clearTimeout(fadeTimer);
        fadeTimer = setTimeout(() => card.classList.remove("is-changing"), FADE_MS);
      }
      shown = state.page;
    },
    close() {
      el.hidden = true;
      stories = null;
      clearTimeout(fadeTimer);
      card.classList.remove("is-changing");
    },
  };
}
