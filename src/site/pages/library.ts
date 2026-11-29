import { ICON_ARROW, ICON_PLAY, esc, sectionPage, type Chrome } from "../layout";
import { treeHref } from "../links";
import { ABOUT_ROUTE, TREE_ROUTE, sectionAt, LIBRARY_ROUTE, type SiteLang } from "../sections";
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

/** One tale card: tinted thumbnail with the theme, number, title, hook, read and tree links. */
function taleCard(tale: Tale, lang: SiteLang, reading: SiteLang): string {
  const t = STRINGS[lang];
  return `
    <article class="tale-card" data-tale="${esc(tale.id)}">
      <div class="tale-thumb" style="background:${tale.tint}"><span lang="fr">${esc(tale.theme)}</span></div>
      <div class="tale-body">
        <p class="tale-number">${esc(t.taleNumber)} ${tale.number}</p>
        <h2 lang="${tale.lang}">${esc(tale.title)}</h2>
        <p class="tale-hook${tale.hook ? "" : " is-missing"}" lang="fr">${esc(tale.hook ?? t.hookMissing)}</p>
        <div class="actions">
          <a class="btn btn-card btn-solid tale-read" href="${treeHref(tale.id, reading)}" lang="${reading}">${esc(STRINGS[reading].readTale)}</a>
          <a class="btn btn-card btn-link" href="${treeHref(tale.id)}">${esc(t.inTree)}${ICON_ARROW}</a>
        </div>
      </div>
    </article>`;
}

/** The library: search, reading language, tale cards, the next tale to propose, the way to the tree. */
export function libraryView(chrome: Chrome, state: LibraryState): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const section = sectionAt(LIBRARY_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no library");
  const { tales } = state.tales ?? TALES;
  const choice = (value: SiteLang): string =>
    `<button type="button" data-reading="${value}" lang="${value}" aria-pressed="${value === state.reading}">${LANG_LABELS[value]}</button>`;
  const content = `
    <div class="library-tools">
      <div class="library-search">
        <label for="recherche-conte">${esc(t.search)}</label>
        <input id="recherche-conte" type="search" placeholder="${esc(t.searchHint)}" value="${esc(state.query)}" autocomplete="off">
      </div>
      <div class="library-reading">
        <span id="langue-lecture">${esc(t.readingLanguage)}</span>
        <div role="group" aria-labelledby="langue-lecture">${choice("gcf")}${choice("fr")}</div>
      </div>
    </div>
    <p class="library-empty" role="status" hidden>${esc(t.noResult)}</p>
    <div class="library-grid">
      ${tales.map((tale) => taleCard(tale, lang, state.reading)).join("")}
      <article class="tale-next">
        <p class="tale-next-kicker">${esc(t.nextKicker)}</p>
        <h2>${esc(t.nextTitle)}</h2>
        <p>${esc(t.nextText)}</p>
        <a class="btn btn-card btn-outline" href="${ABOUT_ROUTE}">${esc(t.propose)}</a>
      </article>
    </div>`;
  const closing = `
    <a class="library-stroll" href="${TREE_ROUTE}">
      <span class="library-stroll-text"><strong>${esc(t.strollTitle)}</strong><span>${esc(t.strollText)}</span></span>
      <span class="btn btn-small btn-light">${ICON_PLAY}${esc(t.exploreTree)}</span>
    </a>`;
  return sectionPage(section, chrome, content, t.libraryLede, closing, "zanba-hello");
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
