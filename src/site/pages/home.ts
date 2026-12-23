import type { ReadingLang } from "@app/languages";
import { album } from "../album";
import { ICON_ARROW, esc, siteFooter, siteHead, skipLink, type Chrome } from "../layout";
import { LEXICON_ROUTE, CLASSES_ROUTE, LIBRARY_ROUTE, SECTIONS, sectionAt } from "../sections";
import { STRINGS } from "../strings";
import { TALES, latestTales, type Tale } from "../tales";

/**
 * The home page, after the owner's mockup, under a short word on the project: the last three tales as volumes standing side by side
 * (a list on small screens), the way to the whole library, then to the lexicon and the classes.
 */
export function homeView(
  chrome: Chrome,
  tales: readonly Tale[] = TALES,
  reading: ReadingLang = chrome.lang,
): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const sections = chrome.sections ?? SECTIONS;
  const latest = latestTales(tales);
  const shelf = latest.length
    ? `<ul class="shelf" data-count="${latest.length}">${latest.map((tale) => album(tale, lang, { reading, eager: true })).join("")}</ul>`
    : "";
  const way = (route: string, name: "nav" | "title"): string => {
    const section = sectionAt(route, sections);
    return section
      ? `<li><a href="${route}">${esc(section.text[lang][name])}${ICON_ARROW}</a></li>`
      : "";
  };
  return `
    ${skipLink(lang)}
    ${siteHead(chrome)}
    <main id="contenu" class="contenu home" tabindex="-1">
      <p class="home-intro">${esc(t.intro)}</p>
      <h1>${esc(t.latest[latest.length])}</h1>
      ${shelf}
      <p class="home-all"><a class="more" href="${LIBRARY_ROUTE}">${esc(t.allTales)}${ICON_ARROW}</a></p>
      <ul class="home-ways">${way(LEXICON_ROUTE, "title")}${way(CLASSES_ROUTE, "nav")}</ul>
    </main>
    ${siteFooter(chrome)}`;
}
