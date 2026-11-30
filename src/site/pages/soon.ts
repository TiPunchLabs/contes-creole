import { ICON_ARROW, esc, sectionPage, type Chrome } from "../layout";
import { LIBRARY_ROUTE, TREE_ROUTE, type Section } from "../sections";
import { STRINGS } from "../strings";

/**
 * A section whose page is still to come (an entry of the section list alone): the shared template
 * with a "soon" card and the ways to the tales.
 */
export function soonView(section: Section, chrome: Chrome): string {
  const t = STRINGS[chrome.lang];
  return sectionPage(
    section,
    chrome,
    `<div class="soon">
      <p class="soon-badge">${esc(t.soon)}</p>
      <p>${esc(t.soonText)}</p>
      <div class="actions">
        <a class="btn btn-small btn-solid" href="${LIBRARY_ROUTE}">${esc(t.readATale)}</a>
        <a class="btn btn-small btn-link" href="${TREE_ROUTE}">${esc(t.exploreTree)}${ICON_ARROW}</a>
      </div>
    </div>`,
  );
}
