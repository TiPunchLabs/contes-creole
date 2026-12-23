import { esc, sectionPage, type Chrome } from "../layout";
import { LIBRARY_ROUTE, sectionAt, type Section } from "../sections";
import { STRINGS } from "../strings";

/**
 * A section whose page is still to come (an entry of the section list alone): the shared template
 * with a "soon" note and the way to the tales.
 */
export function soonView(section: Section, chrome: Chrome): string {
  const t = STRINGS[chrome.lang];
  const library = sectionAt(LIBRARY_ROUTE, chrome.sections);
  return sectionPage(
    section,
    chrome,
    `<div class="soon">
      <p class="kicker">${esc(t.soon)}</p>
      <p>${esc(t.soonText)}</p>
      <p class="actions"><a class="btn" href="${LIBRARY_ROUTE}">${esc(library?.text[chrome.lang].nav ?? "")}</a></p>
    </div>`,
  );
}
