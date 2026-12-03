import type { Lang, Stories, Story } from "@app/contract";
import { ICON_ARROW, accent, classesBand, esc, page, type Chrome } from "../layout";
import { treeHref } from "../links";
import { LIBRARY_ROUTE, sectionAt, type SiteLang } from "../sections";
import { STRINGS } from "../strings";
import type { Tale } from "../tales";

/** The languages a tale's page offers, in this order: the site's own two. */
const READING: readonly SiteLang[] = ["gcf", "fr"];

/** The languages a tale is written in, among the site's. */
export function taleLangs(stories: Stories): SiteLang[] {
  return READING.filter((lang) => stories[lang]);
}

/** How a tale opens in one language: its first page, word for word. */
function opening(story: Story, lang: Lang): string {
  const first = story.pages[0];
  return `
        <section class="tale-opening" lang="${lang}" data-reveal>
          <h2>${esc(first.title)}</h2>
          ${first.blocks.map((block) => `<p>${block.html}</p>`).join("")}
        </section>`;
}

/**
 * A tale's own page, under the library: its number and theme, its title, the way to read it in
 * each of its languages (the tree opens the book), then how it opens, its first page word for
 * word in each language. The whole tale is read in the tree; this page is the address a search
 * engine, an assistant or a shared link can name for it.
 */
export function taleView(chrome: Chrome, tale: Tale, stories: Stories): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const library = sectionAt(LIBRARY_ROUTE, chrome.sections);
  const langs = taleLangs(stories);
  const back = library ? `<a href="${library.route}">${esc(library.text[lang].nav)}</a> · ` : "";
  const head = `
    <div class="wrap page-head-in is-stacked tale-head">
      <p class="kicker">${back}${esc(t.taleNumber)} ${tale.number} · <span lang="fr">${esc(tale.theme)}</span></p>
      <h1 lang="${tale.lang}">${accent(tale.title)}</h1>
    </div>`;
  const read = langs
    .map(
      (reading) =>
        `<a class="btn btn-big tale-read" href="${treeHref(tale.id, reading)}" lang="${reading}">${esc(STRINGS[reading].readTale)}${ICON_ARROW}</a>`,
    )
    .join("");
  const main = `
    <main id="contenu" class="page-content tale-page" data-tale="${esc(tale.id)}"><div class="wrap">
      <p class="tale-go" data-reveal>
        ${read}
        <a class="btn btn-link" href="${treeHref(tale.id)}">${esc(t.inTree)}${ICON_ARROW}</a>
      </p>
      <div class="tale-openings">${langs.map((reading) => opening(stories[reading] as Story, reading)).join("")}
      </div>
      ${classesBand()}
    </div></main>`;
  return page(chrome, library?.id ?? "", head, main);
}
