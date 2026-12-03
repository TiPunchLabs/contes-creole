import { SHEET, SPARKS } from "../drawings";
import { esc, page, sectionTitle, type Chrome } from "../layout";
import { CONTACT_URL, CREDIT_URL, LICENCE_URL } from "../links";
import { ABOUT_ROUTE, CLASSES_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";

const NEW_TAB = `<span class="sr-only"> (s'ouvre dans un nouvel onglet)</span>`;

/**
 * The site in four plain answers (who, what, for whom, under which licence), in French: the facts
 * a reader, a search engine or an assistant looks for, in one place.
 */
const FACTS = `
      <section class="about-facts" lang="fr" aria-labelledby="en-bref" data-reveal>
        <h2 id="en-bref">En bref</h2>
        <dl>
          <div><dt>Qui&nbsp;?</dt><dd><span lang="gcf">Pyébwa a Konesans</span> est un projet de <a href="${CREDIT_URL}" target="_blank" rel="noopener">TiPunchLabs${NEW_TAB}</a>, qui le conçoit et le publie.</dd></div>
          <div><dt>Quoi&nbsp;?</dt><dd>Des contes de Guadeloupe à lire en créole guadeloupéen (kréyòl) et en français, accrochés aux branches d'un flamboyant que l'on peut explorer en 3D, avec un lexique des mots et des proverbes croisés dans les contes.</dd></div>
          <div><dt>Pour qui&nbsp;?</dt><dd>Pour les enfants, leurs familles et les classes du primaire de Guadeloupe.</dd></div>
          <div><dt>Licence</dt><dd><a href="${LICENCE_URL}deed.fr" target="_blank" rel="noopener license">CC BY-NC 4.0${NEW_TAB}</a>&nbsp;: l'utilisation non commerciale est libre, à condition de citer «&nbsp;Pyébwa a Konesans — Kont Gwadloup&nbsp;», par TiPunchLabs. Toute utilisation commerciale demande une autorisation écrite préalable.</dd></div>
        </dl>
      </section>`;

/**
 * The about page, after the owner's mockup: the heading beside the motto, what the site is on a
 * peach tile with its corrected sheet, then « Contribuer » and its two tilted cards (a correction
 * goes to the owner's contact form, a contribution to the classes' page). The mockup's texts are
 * French whatever the site's language; the sentence the home page opened on follows the tile,
 * then the site in four answers (FACTS).
 */
export function aboutView(chrome: Chrome): string {
  const { lang } = chrome;
  const section = sectionAt(ABOUT_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no about page");
  const motto =
    lang === "gcf"
      ? `<p class="page-side page-motto" lang="gcf">Chak fèy sé on kont.</p>`
      : `<p class="page-side page-motto" lang="fr">Chaque feuille est un conte.</p>`;
  const head = `<div class="wrap page-head-in">${sectionTitle(section, lang)}${motto}</div>`;
  const main = `
    <main id="contenu" class="page-content"><div class="wrap">
      <section class="about-tile" lang="fr" data-reveal>
        <p><strong lang="gcf">Pyébwa a Konesans</strong> <span class="about-line">réunit des contes à lire en créole guadeloupéen et en français.</span></p>
        ${SHEET}
      </section>
      <p class="about-more" data-reveal>${esc(STRINGS[lang].lede)}</p>${FACTS}
      <section class="contribute" lang="fr" aria-labelledby="contribuer">
        <h2 id="contribuer" data-reveal>Contribuer${SPARKS}</h2>
        <div class="contribute-cards" data-reveal>
          <a class="contribute-card" href="${CONTACT_URL}" target="_blank" rel="noopener">Signaler une correction${NEW_TAB}</a>
          <a class="contribute-card is-blue" href="${CLASSES_ROUTE}">Proposer une contribution</a>
        </div>
      </section>
    </div></main>`;
  return page(chrome, section.id, head, main);
}
