import { classesBand, esc, page, type Chrome } from "../layout";
import { PROVERBS, meaningLang, type Proverb } from "../proverbs";
import type { SiteLang } from "../sections";
import { PROVERBS_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";

/**
 * One proverb, as a row of the list: the Kréyòl, then what it says word for word
 * and what it means, each under its label, in the site's language.
 */
const proverbEntry = (proverb: Proverb, lang: SiteLang): string => {
  const t = STRINGS[lang];
  const own = meaningLang(lang);
  return `
  <div class="proverb" data-proverb="${esc(proverb.gcf)}">
    <dt lang="gcf">${esc(proverb.gcf)}</dt>
    <dd>
      <p><span class="proverb-label">${esc(t.proverbLiteral)}</span> <span lang="${own}">${esc(proverb.literal[own])}</span></p>
      <p><span class="proverb-label">${esc(t.proverbMoral)}</span> <span lang="${own}">${esc(proverb.moral[own])}</span></p>
    </dd>
  </div>`;
};

/** The proverbs: the heading, then each with its literal translation and its moral. */
export function proverbsView(chrome: Chrome): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const section = sectionAt(PROVERBS_ROUTE, chrome.sections);
  if (!section) throw new Error("the section list has no proverbs");
  const head = `
      <h1>${esc(section.text[lang].title)}</h1>`;
  const proverbs = PROVERBS.length
    ? `<dl class="proverbs">${PROVERBS.map((proverb) => proverbEntry(proverb, lang)).join("")}</dl>`
    : `<p class="proverbs-soon">${esc(t.proverbsSoon)}</p>`;
  return page(chrome, section.id, head, `${proverbs}${classesBand(chrome)}`);
}
