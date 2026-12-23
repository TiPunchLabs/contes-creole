import { esc, page, type Chrome } from "../layout";
import { HOME, LIBRARY_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";

/**
 * The page an unknown address gets (404.html, served by the host with status 404): the heading in
 * French with the Kréyòl line the library says when it finds nothing, and the ways back: the home,
 * the library. Every address in it is absolute, so it works under any path.
 */
export function notFoundView(chrome: Chrome): string {
  const { lang } = chrome;
  const library = sectionAt(LIBRARY_ROUTE, chrome.sections);
  const head = `
      <h1 lang="fr">Page introuvable</h1>
      <p class="page-motto" lang="gcf">${esc(STRINGS.gcf.noResult)}</p>`;
  const main = `
      <div class="soon not-found">
        <p class="kicker">404</p>
        <p lang="fr">Cette adresse ne mène à aucune page du site. Les contes, eux, sont toujours là.</p>
        <p class="actions">
          <a class="btn" href="${LIBRARY_ROUTE}">${esc(library?.text[lang].nav ?? "")}</a>
          <a class="more" href="${HOME}">${esc(STRINGS[lang].home)}</a>
        </p>
      </div>`;
  return page(chrome, "", head, main);
}
