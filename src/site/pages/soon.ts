import { ICON_ARROW, esc, sectionPage, type Chrome } from "../layout";
import { ABOUT_ROUTE, LIBRARY_ROUTE, TREE_ROUTE, type Section } from "../sections";
import { STRINGS } from "../strings";

/** The classes page: how a class proposes the next tale. */
const CLASSES_PAGE = "/contes-des-classes/";

/**
 * A section whose content is still to come: the shared template with a "soon" card and the ways
 * to the tales. The about page also shows its placeholder text and the link to the classes page.
 */
export function soonView(section: Section, chrome: Chrome): string {
  const t = STRINGS[chrome.lang];
  const about =
    section.route === ABOUT_ROUTE
      ? `<p class="soon-missing" lang="fr">${esc(t.aboutMissing)}</p>
         <p><a class="btn btn-small btn-outline" href="${CLASSES_PAGE}">${esc(t.classesLink)}</a></p>`
      : "";
  return sectionPage(
    section,
    chrome,
    `<div class="soon">
      <p class="soon-badge">${esc(t.soon)}</p>
      <p>${esc(t.soonText)}</p>
      ${about}
      <div class="actions">
        <a class="btn btn-small btn-solid" href="${LIBRARY_ROUTE}">${esc(t.readATale)}</a>
        <a class="btn btn-small btn-link" href="${TREE_ROUTE}">${esc(t.exploreTree)}${ICON_ARROW}</a>
      </div>
    </div>`,
  );
}
