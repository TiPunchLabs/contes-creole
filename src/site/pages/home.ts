import { heroScene } from "../hero";
import {
  ICON_ARROW,
  classesBand,
  esc,
  siteFooter,
  siteNav,
  skipLink,
  type Chrome,
} from "../layout";
import { treeHref } from "../links";
import {
  LEXICON_ROUTE,
  LIBRARY_ROUTE,
  SECTIONS,
  TREE_ROUTE,
  sectionAt,
  type SiteLang,
} from "../sections";
import { STRINGS } from "../strings";
import { TALES, type TaleList } from "../tales";

export interface HomeOptions {
  tales?: TaleList;
}

/** The hand-drawn arrow from the motto's French line down to the scene. */
const ARROW = `<svg class="hero-arrow" width="74" height="60" viewBox="0 0 74 60" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M68 4C64 26 44 42 10 46"/><path d="M24 34 8 46l17 9"/></svg>`;
/** The spark strokes beside the stack of tales. */
const SPARKS = `<svg class="tile-sparks" width="46" height="44" viewBox="0 0 46 44" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l8 12M24 3l-2 14M42 14 30 23"/></svg>`;

/**
 * "Sé kont-la" as a stack of cards: every tale, each opening it in the tree, in the site's
 * language (the scene grows from the card to the window, as for « Explorer l'arbre en 3D », and
 * the tree then opens the book).
 */
export function taleStack({ tales }: TaleList, reading: SiteLang): string {
  const card = (id: string, num: number, title: string, lang: string, theme: string): string => `
    <li data-reveal><a class="stack-card" href="${treeHref(id, reading)}">
      <span class="stack-num" aria-hidden="true">${num}</span>
      <span class="stack-text"><span class="stack-title" lang="${lang}">${esc(title)}</span><span class="stack-theme" lang="fr">${esc(theme)}</span></span>
    </a></li>`;
  return `<ul class="tale-stack" aria-label="Sé kont-la" lang="gcf">${tales.map((tale) => card(tale.id, tale.number, tale.title, tale.lang, tale.theme)).join("")}</ul>`;
}

/**
 * The home page, block by block as on the owner's mockup: the navigation, the motto in display
 * type with its French line and arrow, the framed tree scene with the way into it, the library and
 * lexicon tiles, the classes' band, then the shared footer.
 */
export function homeView(chrome: Chrome, options: HomeOptions = {}): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const sections = chrome.sections ?? SECTIONS;
  const library = sectionAt(LIBRARY_ROUTE, sections);
  const lexicon = sectionAt(LEXICON_ROUTE, sections);
  return `
    ${skipLink(lang)}
    <header class="hero">
      ${siteNav(chrome)}
      <div class="wrap hero-text">
        <h1 lang="gcf">Chak fèy sé <span class="accent">on kont.</span></h1>
        <p class="hero-gloss" lang="fr"><span>Chaque feuille est un conte.</span>${ARROW}</p>
      </div>
      <div class="wrap hero-view">
        ${heroScene()}
        <p class="hero-cta"><a class="btn" href="${TREE_ROUTE}">${esc(t.exploreTree)}${ICON_ARROW}</a></p>
      </div>
    </header>
    <main id="contenu"><div class="wrap">
      <div class="tiles">
        <section class="tile tile-library" aria-labelledby="tuile-contes">
          <h2 id="tuile-contes" data-reveal><a href="${LIBRARY_ROUTE}">${esc(library?.text[lang].nav ?? "")}</a></h2>
          <div class="tile-stack">${taleStack(options.tales ?? TALES, lang)}${SPARKS}</div>
        </section>
        <span class="tiles-rule" aria-hidden="true"></span>
        <section class="tile tile-lexicon" aria-labelledby="tuile-lexique" data-reveal>
          <span class="tile-quote" aria-hidden="true">“</span>
          <h2 id="tuile-lexique"><a href="${LEXICON_ROUTE}">${esc(lexicon?.text[lang].title ?? "")}</a></h2>
        </section>
      </div>
      ${classesBand()}
    </div></main>
    ${siteFooter(chrome)}`;
}
