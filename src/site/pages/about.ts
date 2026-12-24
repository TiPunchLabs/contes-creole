import { ORIGINAL_FLAG } from "../album";
import { ICON_ARROW, NEW_TAB, esc, page, type Chrome } from "../layout";
import { CREDIT_URL, LICENCE_URL } from "../links";
import { ABOUT_ROUTE, CLASSES_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";
import { contactHref } from "./contact";

/**
 * The site in five plain answers (who, what, for whom, how the tales are made, under which licence), in French: the facts
 * a reader, a search engine or an assistant looks for, in one place.
 */
const FACTS = `
      <section class="about-facts" lang="fr" aria-labelledby="en-bref">
        <h2 id="en-bref">En bref</h2>
        <dl>
          <div><dt>Qui&nbsp;?</dt><dd><span lang="gcf">Pyébwa a Konesans</span> est un projet de <a href="${CREDIT_URL}" target="_blank" rel="noopener">TiPunchLabs${NEW_TAB}</a>, qui le conçoit et le publie.</dd></div>
          <div><dt>Quoi&nbsp;?</dt><dd>Des contes de Guadeloupe à lire en créole guadeloupéen (kréyòl) et en français, avec un lexique des mots et des proverbes croisés dans les contes.</dd></div>
          <div><dt>Pour qui&nbsp;?</dt><dd>Pour les enfants, leurs familles et les classes du primaire de Guadeloupe.</dd></div>
          <div><dt>Comment&nbsp;?</dt><dd>Les contes ont été générés par intelligence artificielle (IA). Lorsqu'un conte est une création originale, il porte ce fanion&nbsp;: ${ORIGINAL_FLAG}</dd></div>
          <div><dt>Licence</dt><dd><a href="${LICENCE_URL}deed.fr" target="_blank" rel="noopener license">CC BY-NC 4.0${NEW_TAB}</a>&nbsp;: l'utilisation non commerciale est libre, à condition de citer «&nbsp;Pyébwa a Konesans — Kont Gwadloup&nbsp;», par TiPunchLabs. Toute utilisation commerciale demande une autorisation écrite préalable.</dd></div>
        </dl>
      </section>`;

/**
 * The about page: the heading, what the site is, the site in five answers (FACTS),
 * then « Contribuer » and its two ways (a correction goes to the contact form, a
 * contribution to the classes' page). Its texts are French whatever the site's language, but the
 * heading and the presenting sentence.
 */
export function aboutView(chrome: Chrome): string {
  const { lang } = chrome;
  const section = sectionAt(ABOUT_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no about page");
  const main = `
      <section class="about-intro prose" lang="fr">
        <p class="about-line"><strong lang="gcf">Pyébwa a Konesans</strong> réunit des contes à lire en créole guadeloupéen et en français.</p>
        <p class="about-more" lang="${lang}">${esc(STRINGS[lang].lede)}</p>
      </section>${FACTS}
      <section class="contribute" lang="fr" aria-labelledby="contribuer">
        <h2 id="contribuer">Contribuer</h2>
        <ul class="ways">
          <li><a href="${contactHref("correction")}">Signaler une correction${ICON_ARROW}</a></li>
          <li><a href="${CLASSES_ROUTE}">Proposer une contribution${ICON_ARROW}</a></li>
        </ul>
      </section>`;
  return page(chrome, section.id, `<h1>${esc(section.text[lang].title)}</h1>`, main);
}
