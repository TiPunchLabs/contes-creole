import { ICON_ARROW, esc, page, type Chrome } from "../layout";
import { HOME, LIBRARY_ROUTE, TREE_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";

/**
 * The page an unknown address gets (404.html, served by the host with status 404): the site's
 * head and footer, the heading in French with the Kréyòl line the library says when it finds
 * nothing, and the ways back: the home, the library, the tree. Every address in it is absolute,
 * so it works under any path.
 */
export function notFoundView(chrome: Chrome): string {
  const { lang } = chrome;
  const t = STRINGS[lang];
  const library = sectionAt(LIBRARY_ROUTE, chrome.sections);
  const head = `
    <div class="wrap page-head-in">
      <h1 lang="fr">Page <span class="accent">introuvable</span></h1>
      <p class="page-side page-motto" lang="gcf">${esc(STRINGS.gcf.noResult)}</p>
    </div>`;
  const main = `
    <main id="contenu" class="page-content not-found"><div class="wrap">
      <div class="soon">
        <p class="soon-badge">404</p>
        <p lang="fr">Cette adresse ne mène à aucune page du site. Les contes, eux, sont toujours là.</p>
        <div class="actions">
          <a class="btn btn-small btn-solid" href="${HOME}">${esc(t.home)}</a>
          <a class="btn btn-small" href="${LIBRARY_ROUTE}">${esc(library?.text[lang].title ?? t.readATale)}</a>
          <a class="btn btn-small btn-link" href="${TREE_ROUTE}">${esc(t.exploreTree)}${ICON_ARROW}</a>
        </div>
      </div>
    </div></main>`;
  return page(chrome, "", head, main);
}
