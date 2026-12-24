import type { ReadingLang } from "@app/languages";
import { album } from "../album";
import { ICON_ARROW, esc, siteFooter, siteHead, skipLink, type Chrome } from "../layout";
import { PROVERBS_ROUTE, CLASSES_ROUTE, LIBRARY_ROUTE, SECTIONS, sectionAt } from "../sections";
import { STRINGS } from "../strings";
import { TALES, latestTales, type Tale } from "../tales";

/**
 * The home page, after the owner's mockup: what the project is, the last three tales as volumes
 * standing side by side (a list on small screens), the way to the whole library, how a tale is read,
 * then the ways to the proverbs and the classes.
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
  const how = latest.length
    ? `
      <section class="home-how" aria-labelledby="comment-lire">
        <h2 id="comment-lire">${esc(t.how)}</h2>
        <ol class="home-steps">${t.steps.map((step) => `<li><h3>${esc(step.title)}</h3><p>${esc(step.text)}</p></li>`).join("")}</ol>
        <p class="home-free">${esc(t.free)}</p>
      </section>`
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
      <div class="home-intro">
        <h1>${esc(t.promise)}</h1>
        <p>${esc(t.intro)}</p>
        <p>${esc(t.animated)}</p>
      </div>
      <h2 class="home-latest">${esc(t.latest[latest.length])}</h2>
      ${shelf}
      <p class="home-all"><a class="btn" href="${LIBRARY_ROUTE}">${esc(t.allTales)}${ICON_ARROW}</a></p>${how}
      <ul class="home-ways">${way(PROVERBS_ROUTE, "title")}${way(CLASSES_ROUTE, "nav")}</ul>
    </main>
    ${siteFooter(chrome)}`;
}
