import { ICON_ARROW, esc, sectionPage, type Chrome } from "../layout";
import { ABOUT_ROUTE, CLASSES_ROUTE, LIBRARY_ROUTE, TREE_ROUTE, type Section } from "../sections";
import { STRINGS } from "../strings";

/**
 * A section whose content is still to come: the shared template with a "soon" card and the ways
 * to the tales. The about page also says what the site is (the sentence the home page opened on),
 * shows its placeholder text and leads to the classes' page.
 */
export function soonView(section: Section, chrome: Chrome): string {
  const t = STRINGS[chrome.lang];
  const about = section.route === ABOUT_ROUTE;
  return sectionPage(
    section,
    chrome,
    `<div class="soon">
      <p class="soon-badge">${esc(t.soon)}</p>
      ${about ? `<p class="soon-intro">${esc(t.lede)}</p>` : ""}
      <p>${esc(t.soonText)}</p>
      ${
        about
          ? `<p class="soon-missing" lang="fr">${esc(t.aboutMissing)}</p>
             <p><a class="btn btn-small" href="${CLASSES_ROUTE}">${esc(t.classesLink)}</a></p>`
          : ""
      }
      <div class="actions">
        <a class="btn btn-small btn-solid" href="${LIBRARY_ROUTE}">${esc(t.readATale)}</a>
        <a class="btn btn-small btn-link" href="${TREE_ROUTE}">${esc(t.exploreTree)}${ICON_ARROW}</a>
      </div>
    </div>`,
    { guide: section.id === "lexique" ? "zanba-cheer" : "lapen-hello" },
  );
}
