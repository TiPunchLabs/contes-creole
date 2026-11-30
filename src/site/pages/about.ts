import { SHEET, SPARKS } from "../drawings";
import { esc, page, sectionTitle, type Chrome } from "../layout";
import { CONTACT_URL } from "../links";
import { ABOUT_ROUTE, CLASSES_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";

const NEW_TAB = `<span class="sr-only"> (s'ouvre dans un nouvel onglet)</span>`;

/**
 * The about page, after the owner's mockup: the heading beside the motto, what the site is on a
 * peach tile with its corrected sheet, then « Contribuer » and its two tilted cards (a correction
 * goes to the owner's contact form, a contribution to the classes' page). The mockup's texts are
 * French whatever the site's language; the sentence the home page opened on follows the tile.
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
      <p class="about-more" data-reveal>${esc(STRINGS[lang].lede)}</p>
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
