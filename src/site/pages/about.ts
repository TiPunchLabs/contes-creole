import { BRAND_NAME } from "@shared/brand";
import { originalFlag } from "../album";
import { ICON_ARROW, esc, newTab, page, type Chrome } from "../layout";
import { CREDIT_URL, LICENCE_URL } from "../links";
import { ABOUT_ROUTE, CLASSES_ROUTE, sectionAt, type SiteLang } from "../sections";
import { STRINGS } from "../strings";
import { ABOUT } from "../texts/about";
import { contactHref } from "./contact";

/**
 * The site in five plain answers (who, what, for whom, how the tales are made, under which
 * licence): the facts a reader, a search engine or an assistant looks for, in one place.
 */
function facts(lang: SiteLang): string {
  const { brief, who, what, whom, how, licence } = ABOUT[lang];
  const row = (question: string, answer: string): string =>
    `<div><dt>${esc(question)}</dt><dd>${answer}</dd></div>`;
  const house = `<a href="${CREDIT_URL}" target="_blank" rel="noopener">TiPunchLabs${newTab(lang)}</a>`;
  const deed = `<a href="${LICENCE_URL}${STRINGS[lang].deed}" target="_blank" rel="noopener license">CC BY-NC 4.0${newTab(lang)}</a>`;
  return `
      <section class="about-facts" aria-labelledby="en-bref">
        <h2 id="en-bref">${esc(brief)}</h2>
        <dl>
          ${row(who[0], `<span lang="gcf">${BRAND_NAME}</span> ${esc(who[1])} ${house}${esc(who[2])}`)}
          ${row(what[0], esc(what[1]))}
          ${row(whom[0], esc(whom[1]))}
          ${row(how[0], `${esc(how[1])} ${originalFlag(lang)}`)}
          ${row(licence[0], `${deed}${esc(licence[1])}`)}
        </dl>
      </section>`;
}

/**
 * The about page: the heading, what the site is, the site in five answers (`facts`), then the two
 * ways to contribute (a correction goes to the contact form, a contribution to the classes' page).
 */
export function aboutView(chrome: Chrome): string {
  const { lang } = chrome;
  const t = ABOUT[lang];
  const section = sectionAt(ABOUT_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no about page");
  const main = `
      <section class="about-intro prose">
        <p class="about-line"><strong lang="gcf">${BRAND_NAME}</strong> ${esc(t.line)}</p>
      </section>${facts(lang)}
      <section class="contribute" aria-labelledby="contribuer">
        <h2 id="contribuer">${esc(t.contribute)}</h2>
        <ul class="ways">
          <li><a href="${contactHref("correction")}">${esc(t.correction)}${ICON_ARROW}</a></li>
          <li><a href="${CLASSES_ROUTE}">${esc(t.contribution)}${ICON_ARROW}</a></li>
        </ul>
      </section>`;
  return page(chrome, section.id, `<h1>${esc(section.text[lang].title)}</h1>`, main);
}
