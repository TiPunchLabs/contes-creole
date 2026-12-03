import { SPARKS, taleDrawing } from "../drawings";
import {
  ICON_ARROW,
  accent,
  band,
  esc,
  page,
  searchField,
  sectionTitle,
  type Chrome,
} from "../layout";
import { treeHref } from "../links";
import {
  CLASSES_ROUTE,
  LIBRARY_ROUTE,
  TREE_ROUTE,
  sectionAt,
  taleRoute,
  type SiteLang,
} from "../sections";
import { LANG_LABELS, STRINGS } from "../strings";
import { TALES, type Tale, type TaleList } from "../tales";

/** Lower case without accents, so "kreyol" finds "Kréyòl". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Whether a tale answers a search: every word is in its title, theme, subtitle or hook. */
export function matches(tale: Tale, query: string): boolean {
  const hay = fold([tale.title, tale.theme, tale.sub, tale.hook ?? ""].join(" "));
  return fold(query)
    .split(/\s+/)
    .every((word) => hay.includes(word));
}

export interface LibraryState {
  /** Language the tales open in; also the language of the reading button's label. */
  reading: SiteLang;
  query: string;
  tales?: TaleList;
}

/**
 * A tale's small line: its number (the way to the tale's own page), its theme, and the way to its
 * card in the tree.
 */
function taleMeta(tale: Tale, lang: SiteLang): string {
  const t = STRINGS[lang];
  return `<p class="tale-meta"><a class="tale-page-link" href="${taleRoute(tale.id)}">${esc(t.taleNumber)} ${tale.number}</a> · <span lang="fr">${esc(tale.theme)}</span> · <a class="tale-tree" href="${treeHref(tale.id)}">${esc(t.inTree)}${ICON_ARROW}</a></p>`;
}

/** The first tale, put forward: its book with the title and a drawing, the way to read it. */
function featuredTale(tale: Tale, lang: SiteLang, reading: SiteLang): string {
  return `
    <article class="tale-feature" data-tale="${esc(tale.id)}" data-reveal>
      <div class="book">
        <h2 class="book-title" lang="${tale.lang}">${esc(tale.title)}</h2>
        ${taleDrawing(tale.id)}
        ${SPARKS}
      </div>
      <span class="tile-rule" aria-hidden="true"></span>
      <div class="tale-feature-side">
        <a class="btn btn-big tale-read" href="${treeHref(tale.id, reading)}" lang="${reading}">${esc(STRINGS[reading].readTale)}${ICON_ARROW}</a>
        ${tale.hook ? `<p class="tale-hook" lang="fr">${esc(tale.hook)}</p>` : ""}
        ${taleMeta(tale, lang)}
      </div>
    </article>`;
}

/** Another tale, as a row on a blue tile: its title (the way to read it), a rule, its drawing. */
function taleRow(tale: Tale, lang: SiteLang, reading: SiteLang): string {
  return `
    <article class="tale-row" data-tale="${esc(tale.id)}" data-reveal>
      <div class="tale-row-text">
        <h2><a class="tale-read" href="${treeHref(tale.id, reading)}" lang="${tale.lang}">${accent(tale.title)}</a></h2>
        ${tale.hook ? `<p class="tale-hook" lang="fr">${esc(tale.hook)}</p>` : ""}
        ${taleMeta(tale, lang)}
      </div>
      <span class="tile-rule" aria-hidden="true"></span>
      <div class="tale-row-art">${taleDrawing(tale.id)}</div>
    </article>`;
}

/**
 * The library, after the owner's mockup: the heading beside the search field, the first tale put
 * forward, the others as rows; then the reading language, the next tale to propose and the band
 * to the tree.
 */
export function libraryView(chrome: Chrome, state: LibraryState): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const section = sectionAt(LIBRARY_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no library");
  const { tales } = state.tales ?? TALES;
  const choice = (value: SiteLang): string =>
    `<button type="button" data-reading="${value}" lang="${value}" aria-pressed="${value === state.reading}">${LANG_LABELS[value]}</button>`;
  const head = `
    <div class="wrap page-head-in">
      ${sectionTitle(section, lang)}
      <div class="page-side">${searchField("recherche-conte", t.search, state.query)}</div>
    </div>`;
  const main = `
    <main id="contenu" class="page-content"><div class="wrap">
      <p class="library-empty" role="status" hidden>${esc(t.noResult)}</p>
      <div class="library-list">
        ${tales.map((tale, i) => (i === 0 ? featuredTale : taleRow)(tale, lang, state.reading)).join("")}
      </div>
      <div class="library-more">
        <div class="library-reading" data-reveal>
          <span id="langue-lecture">${esc(t.readingLanguage)}</span>
          <div role="group" aria-labelledby="langue-lecture">${choice("gcf")}${choice("fr")}</div>
        </div>
        <article class="tale-next" data-reveal>
          <p class="tale-next-kicker">${esc(t.nextKicker)}</p>
          <h2>${esc(t.nextTitle)}</h2>
          <p>${esc(t.nextText)}</p>
          <a class="btn btn-small" href="${CLASSES_ROUTE}">${esc(t.propose)}${ICON_ARROW}</a>
        </article>
      </div>
      ${band(esc(t.strollTitle), `<a class="btn" href="${TREE_ROUTE}">${esc(t.exploreTree)}${ICON_ARROW}</a>`)}
    </div></main>`;
  return page(chrome, section.id, head, main);
}

/** Shows the cards answering `query`, and the "no tale" line when none does. */
export function applySearch(root: ParentNode, query: string, list: TaleList = TALES): void {
  let shown = 0;
  for (const tale of list.tales) {
    const card = root.querySelector<HTMLElement>(`[data-tale="${tale.id}"]`);
    if (!card) continue;
    card.hidden = !matches(tale, query);
    if (!card.hidden) shown += 1;
  }
  const empty = root.querySelector<HTMLElement>(".library-empty");
  if (empty) empty.hidden = shown > 0;
}
