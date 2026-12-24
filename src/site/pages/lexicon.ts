import { classesBand, esc, page, searchField, type Chrome } from "../layout";
import { PROVERBS, WORDS, meaningLang, type Proverb, type Word } from "../lexicon";
import type { SiteLang } from "../sections";
import { LEXICON_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";
import { fold } from "./library";

export type LexiconTab = "mots" | "proverbes";

export interface LexiconState {
  tab: LexiconTab;
  query: string;
}

const TABS: readonly LexiconTab[] = ["mots", "proverbes"];

/** Whether a word answers a search: its Kréyòl or a translation of it holds the text, accents aside. */
export function wordMatches(word: Word, query: string): boolean {
  const q = fold(query.trim());
  return Object.values(word).some((text) => fold(text).includes(q));
}

/** One entry: the Kréyòl word, what it means in the site's language. */
const entry = (word: Word, lang: SiteLang): string => `
  <div class="word" data-word="${esc(word.gcf)}">
    <dt lang="gcf">${esc(word.gcf)}</dt>
    <dd lang="${meaningLang(lang)}">${esc(word[meaningLang(lang)])}</dd>
  </div>`;

/**
 * One proverb, as a row of the same list: the Kréyòl, then what it says word for word
 * and what it means, each under its label, in the site's language.
 */
const proverbEntry = (proverb: Proverb, lang: SiteLang): string => {
  const t = STRINGS[lang];
  const own = meaningLang(lang);
  return `
  <div class="word proverb" data-proverb="${esc(proverb.gcf)}">
    <dt lang="gcf">${esc(proverb.gcf)}</dt>
    <dd>
      <p><span class="proverb-label">${esc(t.proverbLiteral)}</span> <span lang="${own}">${esc(proverb.literal[own])}</span></p>
      <p><span class="proverb-label">${esc(t.proverbMoral)}</span> <span lang="${own}">${esc(proverb.moral[own])}</span></p>
    </dd>
  </div>`;
};

/**
 * The lexicon: the heading, the search field, the « Mots » and « Proverbes » tabs, the first word
 * put forward and the others as a ruled list,
 * the way back to every word; under « Proverbes », each proverb with its literal translation and
 * its moral (an empty list says so).
 */
export function lexiconView(chrome: Chrome, state: LexiconState): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const section = sectionAt(LEXICON_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no lexicon");
  const labels: Record<LexiconTab, string> = { mots: t.words, proverbes: t.proverbs };
  const tab = (id: LexiconTab): string =>
    `<button type="button" role="tab" id="onglet-${id}" data-tab="${id}" aria-controls="panneau-${id}" aria-selected="${id === state.tab}" tabindex="${id === state.tab ? 0 : -1}">${esc(labels[id])}</button>`;
  const head = `

      <h1>${esc(section.text[lang].title)}</h1>
      ${searchField("recherche-mot", t.searchWord, state.query)}`;
  const proverbs = PROVERBS.length
    ? `<dl class="lexicon">${PROVERBS.map((proverb) => proverbEntry(proverb, lang)).join("")}</dl>`
    : `<p class="lexicon-soon">${esc(t.proverbsSoon)}</p>`;
  const main = `
      <div class="tabs" role="tablist" aria-label="${esc(section.text[lang].title)}">${TABS.map(tab).join("")}</div>
      <div role="tabpanel" id="panneau-mots" aria-labelledby="onglet-mots" tabindex="0"${state.tab === "mots" ? "" : " hidden"}>
        <p class="lexicon-empty" role="status" hidden>${esc(t.noWord)}</p>
        <dl class="lexicon">${WORDS.map((word) => entry(word, lang)).join("")}</dl>
        <p class="lexicon-all"><a href="#panneau-mots" data-all>${esc(t.allWords)}</a></p>
      </div>
      <div role="tabpanel" id="panneau-proverbes" aria-labelledby="onglet-proverbes" tabindex="0"${state.tab === "proverbes" ? "" : " hidden"}>
        ${proverbs}
      </div>
      ${classesBand(chrome)}`;
  return page(chrome, section.id, head, main);
}

/**
 * Shows the words answering `query`, the first of them put forward, and the "no word" line when
 * none does.
 */
export function applyWords(root: ParentNode, query: string, words: readonly Word[] = WORDS): void {
  let shown = 0;
  for (const word of words) {
    const row = [...root.querySelectorAll<HTMLElement>("#panneau-mots [data-word]")].find(
      (el) => el.dataset.word === word.gcf,
    );
    if (!row) continue;
    row.hidden = !wordMatches(word, query);
    row.classList.toggle("is-feature", !row.hidden && shown === 0);
    if (!row.hidden) shown += 1;
  }
  const empty = root.querySelector<HTMLElement>(".lexicon-empty");
  if (empty) empty.hidden = shown > 0;
}

/** The tab an arrow key leads to from `from`: the next or the previous, round the list. */
export function tabAfter(from: LexiconTab, key: string): LexiconTab | null {
  const step = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
  if (!step) return null;
  return TABS[(TABS.indexOf(from) + step + TABS.length) % TABS.length];
}
