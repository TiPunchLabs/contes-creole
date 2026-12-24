import type { Lang, Stories, Story } from "@app/contract";
import { ORIGINAL_FLAG, album, grounds, volume } from "../album";
import { ICON_ARROW, classesBand, esc, page, whole, type Chrome } from "../layout";
import { readHref } from "../links";
import { LIBRARY_ROUTE, sectionAt, type SiteLang } from "../sections";
import { LANG_LABELS, STRINGS } from "../strings";
import { TALES, type Tale } from "../tales";

/** The languages a tale's page offers, in this order: the site's own two. */
const READING: readonly SiteLang[] = ["gcf", "fr"];

/** The languages a tale is written in, among the site's. */
export function taleLangs(stories: Stories): SiteLang[] {
  return READING.filter((lang) => stories[lang]);
}

/** How a tale opens in one language: its first page, word for word; a panel of the tabs. */
function opening(story: Story, lang: Lang, open: boolean): string {
  const first = story.pages[0];
  return `
          <section class="tale-opening" lang="${lang}" id="debut-${lang}" role="tabpanel" aria-labelledby="onglet-${lang}" tabindex="0"${open ? " data-open" : ""}>
            <h2>${esc(first.title)}</h2>
            ${first.blocks.map((block) => `<p>${block.html}</p>`).join("")}
          </section>`;
}

/** The other tales, as on the library's shelf. */
function others(tale: Tale, lang: SiteLang, tales: readonly Tale[]): string {
  const rest = tales.filter(({ id }) => id !== tale.id);
  if (!rest.length) return "";
  return `
      <section class="tale-others" aria-labelledby="autres-contes">
        <h2 id="autres-contes">${esc(STRINGS[lang].otherTales)}</h2>
        <ul class="shelf is-others">${rest.map((other) => album(other, lang)).join("")}</ul>
      </section>`;
}

/**
 * A tale's own page, under the library: a sheet in two panels, its volume on a ground of its own
 * colour, then its number, theme and length, its title, how it opens (its first page word for word,
 * one tab per language, `tab` in front) and the way to read it in the language in front; the other
 * tales follow. A small line says a tale was generated with AI; an original one has its flag instead.
 * Without a script there is no tab: both openings and both ways to read show. The tale is read in the reader; this
 * page is the address a search engine, an assistant or a shared link can name for it.
 */
export function taleView(
  chrome: Chrome,
  tale: Tale,
  stories: Stories,
  tab: SiteLang = chrome.lang,
  tales: readonly Tale[] = TALES,
): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const title = tale.titles[lang];
  const library = sectionAt(LIBRARY_ROUTE, chrome.sections);
  const langs = taleLangs(stories);
  const front = langs.includes(tab) ? tab : langs[0];
  const back = library
    ? `<p class="kicker"><a href="${library.route}"><span aria-hidden="true">‹&nbsp;</span>${esc(library.text[lang].nav)}</a></p>`
    : "";
  const tabs = langs
    .map(
      (value) =>
        `<button type="button" role="tab" id="onglet-${value}" data-opening="${value}" lang="${value}" aria-controls="debut-${value}" aria-selected="${value === front}" tabindex="${value === front ? 0 : -1}">${LANG_LABELS[value]}</button>`,
    )
    .join("");
  const read = langs
    .map(
      (reading) =>
        `<a class="btn tale-read" href="${esc(readHref(tale.id, reading))}" lang="${reading}"${reading === front ? " data-open" : ""}>${esc(STRINGS[reading].readTale)}<span class="sr-only"> (${LANG_LABELS[reading]})</span>${ICON_ARROW}</a>`,
    )
    .join("");
  const main = `
      <div class="tale-ground" style="${grounds(tale.cover)}">
        <article class="tale-page" data-tale="${esc(tale.id)}">
          <div class="tale-cover">
            ${back}
            ${volume(tale, lang, true)}
          </div>
          <div class="tale-text">
            <p class="tags"><span class="tag" lang="fr">${esc(tale.theme)}</span> <span class="tag">${stories.gcf.pages.length} ${esc(t.pages)}</span>${tale.original ? ` ${ORIGINAL_FLAG}` : ""}</p>
            <h1 lang="${title.lang}">${whole(title.text)}</h1>
            <div class="tabs" role="tablist" aria-label="${esc(t.readingLanguage)}">${tabs}</div>${langs.map((reading) => opening(stories[reading] as Story, reading, reading === front)).join("")}
            <p class="actions tale-go">${read}</p>
            ${tale.original ? "" : `<p class="tale-made">${esc(t.madeWithAi)}</p>`}
          </div>
        </article>
      </div>${others(tale, lang, tales)}
      ${classesBand(chrome)}`;
  return page(chrome, library?.id ?? "", "", main);
}
