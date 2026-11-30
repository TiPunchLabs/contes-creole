import { classesBand, esc, page, searchField, sectionTitle, type Chrome } from "../layout";
import { PROVERBS, WORDS, type Proverb, type Word } from "../lexicon";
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

/** Whether a word answers a search: its Kréyòl or its French holds the text, accents aside. */
export function wordMatches(word: Word, query: string): boolean {
  const q = fold(query.trim());
  return fold(word.gcf).includes(q) || fold(word.fr).includes(q);
}

/** One entry: the Kréyòl word, a rule, its French. */
const entry = (word: Word): string => `
  <div class="word" data-word="${esc(word.gcf)}" data-reveal>
    <span class="tile-quote" aria-hidden="true">“</span>
    <dt lang="gcf">${esc(word.gcf)}</dt>
    <span class="tile-rule" aria-hidden="true"></span>
    <dd lang="fr">${esc(word.fr)}</dd>
  </div>`;

/**
 * One proverb, as a row of the same list: the Kréyòl, a rule, then what it says word for word
 * and what it means, each under its label (in the site's language; the French stays French).
 */
const proverbEntry = (proverb: Proverb, lang: SiteLang): string => {
  const t = STRINGS[lang];
  return `
  <div class="word proverb" data-proverb="${esc(proverb.gcf)}" data-reveal>
    <dt lang="gcf">${esc(proverb.gcf)}</dt>
    <span class="tile-rule" aria-hidden="true"></span>
    <dd>
      <p><span class="proverb-label">${esc(t.proverbLiteral)}</span> <span lang="fr">${esc(proverb.literal)}</span></p>
      <p><span class="proverb-label">${esc(t.proverbMoral)}</span> <span lang="fr">${esc(proverb.moral)}</span></p>
    </dd>
  </div>`;
};

/**
 * The lexicon, after the owner's mockup: the heading, the search field, the « Mots » and
 * « Proverbes » tabs, the first word put forward on a blue tile and the others as a ruled list,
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
    <div class="wrap page-head-in is-stacked">
      ${sectionTitle(section, lang)}
      ${searchField("recherche-mot", t.searchWord, state.query)}
    </div>`;
  const proverbs = PROVERBS.length
    ? `<dl class="lexicon">${PROVERBS.map((proverb) => proverbEntry(proverb, lang)).join("")}</dl>`
    : `<p class="lexicon-soon">${esc(t.proverbsSoon)}</p>`;
  const main = `
    <main id="contenu" class="page-content"><div class="wrap">
      <div class="tabs" role="tablist" data-reveal aria-label="${esc(section.text[lang].title)}">${TABS.map(tab).join("")}</div>
      <div role="tabpanel" id="panneau-mots" aria-labelledby="onglet-mots" tabindex="0"${state.tab === "mots" ? "" : " hidden"}>
        <p class="lexicon-empty" role="status" hidden>${esc(t.noWord)}</p>
        <dl class="lexicon">${WORDS.map(entry).join("")}</dl>
        <p class="lexicon-all"><a href="#panneau-mots" data-all>${esc(t.allWords)}</a></p>
      </div>
      <div role="tabpanel" id="panneau-proverbes" aria-labelledby="onglet-proverbes" tabindex="0"${state.tab === "proverbes" ? "" : " hidden"}>
        ${proverbs}
      </div>
      ${classesBand()}
    </div></main>`;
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
