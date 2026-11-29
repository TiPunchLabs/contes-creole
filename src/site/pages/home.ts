import { landscape } from "../landscape";
import {
  ICON_ARROW,
  ICON_PLAY,
  esc,
  sectionIcon,
  siteFooter,
  siteNav,
  soil,
  skipLink,
  type Chrome,
} from "../layout";
import { treeHref } from "../links";
import { LIBRARY_ROUTE, SECTIONS, TREE_ROUTE, type SiteLang } from "../sections";
import { STRINGS } from "../strings";
import { TALES, type TaleList } from "../tales";

export interface HomeOptions {
  /** Phone layout: the landscape is cropped on the flamboyant. */
  phone?: boolean;
  /** Shows the "a new section grows here" slot (development only). */
  growSlot?: boolean;
  tales?: TaleList;
  /** The live tree has taken the drawn flamboyant's place in the hero. */
  live?: boolean;
}

/** "Sé kont-la": every tale, then the one still to invent; each leads to its card in the tree. */
export function taleShelf({ tales, next }: TaleList): string {
  const item = (id: string, num: string, title: string, lang: string, theme: string): string => `
    <a class="shelf-tale${id === next.id ? " is-next" : ""}" href="${treeHref(id)}">
      <span class="shelf-num" aria-hidden="true">${num}</span>
      <span class="shelf-text"><span class="shelf-title" lang="${lang}">${esc(title)}</span><span class="shelf-theme" lang="fr">${esc(theme)}</span></span>
    </a>`;
  return `
    <div class="hero-shelf">
      <h2 class="shelf-label" lang="gcf">Sé kont-la</h2>
      ${tales.map((tale) => item(tale.id, String(tale.number), tale.title, tale.lang, tale.theme)).join("")}
      ${item(next.id, "+", next.title, "fr", next.theme)}
    </div>`;
}

/** The section cards: one per entry of the section list. */
export function sectionCards(lang: SiteLang, sections = SECTIONS): string {
  return sections
    .map((section) => {
      const text = section.text[lang];
      return `
        <a class="rubrique" href="${section.route}">
          ${sectionIcon(section)}
          <span class="rubrique-text"><h3>${esc(text.title)}</h3><p>${esc(text.description)}</p></span>
          <span class="rubrique-action"><span>${esc(text.action)}</span>${ICON_ARROW}</span>
        </a>`;
    })
    .join("");
}

/** The home page: layered hero, tale shelf, section cards, a first tale, footer. */
export function homeView(chrome: Chrome, options: HomeOptions = {}): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const list = options.tales ?? TALES;
  const first = list.tales[0];
  const featured = first
    ? `
    <section class="featured">
      <div class="featured-intro">
        <p class="kicker" lang="gcf">Yé krik ! Yé krak !</p>
        <h2>${esc(t.featuredTitle)}</h2>
        <p>${esc(t.featuredText)}</p>
      </div>
      <article class="featured-tale">
        <p class="featured-meta">${esc(t.taleNumber)} ${first.number} · <span lang="fr">${esc(first.theme)}</span></p>
        <h3 lang="${first.lang}">${esc(first.title)}</h3>
        <p class="tale-hook${first.hook ? "" : " is-missing"}" lang="fr">${esc(first.hook ?? t.hookMissing)}</p>
        <div class="actions">
          <a class="btn btn-small btn-solid" href="${treeHref(first.id, "gcf")}">${esc(t.readInCreole)}</a>
          <a class="btn btn-small btn-outline" href="${treeHref(first.id, "fr")}">${esc(t.readInFrench)}</a>
          <a class="btn btn-small btn-link" href="${treeHref(first.id)}">${esc(t.seeInTree)}${ICON_ARROW}</a>
        </div>
      </article>
    </section>`
    : "";
  return `
    ${skipLink(lang)}
    <header class="hero${options.live ? " is-live" : ""}">
      ${landscape(options.phone ?? false)}
      <div class="hero-top">
        ${siteNav(chrome)}
        <div class="wrap hero-text">
          <p class="kicker" lang="gcf">Kont Gwadloup</p>
          <h1 lang="gcf">Chak fèy sé on kont.</h1>
          <p class="hero-gloss" lang="fr">Chaque feuille est un conte.</p>
          <p class="lede">${esc(t.lede)}</p>
        </div>
      </div>
      <div class="hero-cta">
        <a class="btn btn-solid" href="${TREE_ROUTE}">${ICON_PLAY}${esc(t.exploreTree)}</a>
        <a class="btn btn-outline" href="${LIBRARY_ROUTE}">${esc(t.readATale)}</a>
      </div>
      ${taleShelf(list)}
    </header>
    <main id="contenu">
      <section class="rubriques"><div class="wrap">
        <div class="rubriques-head">
          <p class="kicker">${esc(t.sections)}</p>
          <h2>${esc(t.sectionsTitle)}</h2>
        </div>
        <div class="rubriques-list">${sectionCards(lang, chrome.sections)}</div>
        ${options.growSlot ? `<p class="rubriques-grow">${esc(t.growHere)}</p>` : ""}
      </div></section>
      ${soil(featured)}
    </main>
    ${siteFooter(chrome)}`;
}
