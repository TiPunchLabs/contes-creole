import type { Lang, Stories, Story } from "@app/contract";
import { volume } from "../album";
import { ICON_ARROW, classesBand, esc, page, type Chrome } from "../layout";
import { readHref } from "../links";
import { LIBRARY_ROUTE, sectionAt, type SiteLang } from "../sections";
import { LANG_LABELS, STRINGS } from "../strings";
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
        <section class="tale-opening" lang="${lang}">
          <h2>${esc(first.title)}</h2>
          ${first.blocks.map((block) => `<p>${block.html}</p>`).join("")}
        </section>`;
}

/**
 * A tale's own page, under the library: its volume, its number and theme, its title, the way to
 * read it in each of its languages, then how it opens, its first page word for word in each
 * language. The tale is read in the reader; this page is the address a search engine, an
 * assistant or a shared link can name for it.
 */
export function taleView(chrome: Chrome, tale: Tale, stories: Stories): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const title = tale.titles[lang];
  const library = sectionAt(LIBRARY_ROUTE, chrome.sections);
  const langs = taleLangs(stories);
  const back = library ? `<a href="${library.route}">${esc(library.text[lang].nav)}</a> · ` : "";
  const read = langs
    .map(
      (reading) =>
        `<a class="btn tale-read" href="${esc(readHref(tale.id, reading))}" lang="${reading}">${esc(STRINGS[reading].readTale)}<span class="sr-only"> (${LANG_LABELS[reading]})</span>${ICON_ARROW}</a>`,
    )
    .join("");
  const head = `
      <p class="kicker">${back}${esc(t.taleNumber)} ${tale.number} · <span lang="fr">${esc(tale.theme)}</span></p>
      <h1 lang="${title.lang}">${esc(title.text)}</h1>`;
  const main = `
      <div class="tale-page" data-tale="${esc(tale.id)}">
        ${volume(tale, lang, true)}
        <div class="tale-openings">
          <p class="actions tale-go">${read}</p>${langs.map((reading) => opening(stories[reading] as Story, reading)).join("")}
        </div>
      </div>
      ${classesBand()}`;
  return page(chrome, library?.id ?? "", head, main);
}
