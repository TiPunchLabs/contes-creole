import { LANGS } from "@app/contract";
import type { ReadingLang } from "@app/languages";
import { album } from "../album";
import { band, esc, page, searchField, type Chrome } from "../layout";
import { CLASSES_ROUTE, LIBRARY_ROUTE, sectionAt, taleRoute, type SiteLang } from "../sections";
import { LANG_LABELS, STRINGS } from "../strings";
import { TALES, type Tale } from "../tales";

/** Lower case without accents, so "kreyol" finds "Kréyòl". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Whether a tale answers a search: every word is in its titles, theme, subtitle or hook. */
export function matches(tale: Tale, query: string): boolean {
  const { titles, themes, sub, hooks = {} } = tale;
  const names = Object.values(titles).map((title) => title.text);
  const hay = fold([...names, ...Object.values(themes), sub, ...Object.values(hooks)].join(" "));
  return fold(query)
    .split(/\s+/)
    .every((word) => hay.includes(word));
}

export interface LibraryState {
  /** Language the tales open in. */
  reading: ReadingLang;
  query: string;
  tales?: readonly Tale[];
  /** A link asked for a tale that is not there: said above the shelf. */
  missing?: boolean;
}

/** Under a tale: its sentence, when it has one, and the way to its own page. */
function beside(tale: Tale, lang: SiteLang): string {
  return `
      <div class="album-more">
        ${tale.hooks?.[lang] ? `<p class="tale-hook">${esc(tale.hooks[lang])}</p>` : ""}
        <a class="tale-page-link" href="${taleRoute(tale.id)}">${esc(STRINGS[lang].taleDetails)}<span class="sr-only" lang="${tale.titles[lang].lang}"> — ${esc(tale.titles[lang].text)}</span></a>
      </div>`;
}

/**
 * The library: every published tale as a volume, the search and the reading language above them,
 * the next tale to propose after them.
 */
export function libraryView(chrome: Chrome, state: LibraryState): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const section = sectionAt(LIBRARY_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no library");
  const tales = state.tales ?? TALES;
  const choice = (value: SiteLang): string =>
    `<button type="button" data-reading="${value}" lang="${value}" aria-pressed="${value === state.reading}">${LANG_LABELS[value]}</button>`;
  const main = `
      <div class="library-tools">
        ${searchField("recherche-conte", t.search, state.query)}
        <div class="library-reading">
          <span id="langue-lecture">${esc(t.readingLanguage)}</span>
          <div class="choices" role="group" aria-labelledby="langue-lecture">${LANGS.map(choice).join("")}</div>
        </div>
      </div>
      <p class="library-empty" role="status"${state.missing ? "" : " hidden"}>${esc(t.noResult)}</p>
      <ul class="shelf is-library">
        ${tales.map((tale, index) => album(tale, lang, { reading: state.reading, eager: index < 3, beside: beside(tale, lang) })).join("")}
      </ul>
      ${band(esc(t.nextTitle), `<p>${esc(t.nextKicker)} ${esc(t.nextText)}</p>`, CLASSES_ROUTE, t.propose)}`;
  return page(chrome, section.id, `<h1>${esc(section.text[lang].title)}</h1>`, main);
}

/** Shows the volumes answering `query`, and the "no tale" line when none does. */
export function applySearch(root: ParentNode, query: string, tales: readonly Tale[] = TALES): void {
  let shown = 0;
  for (const tale of tales) {
    const item = root.querySelector<HTMLElement>(`.shelf [data-tale="${tale.id}"]`);
    if (!item) continue;
    item.hidden = !matches(tale, query);
    if (!item.hidden) shown += 1;
  }
  const empty = root.querySelector<HTMLElement>(".library-empty");
  if (empty) empty.hidden = shown > 0;
}
