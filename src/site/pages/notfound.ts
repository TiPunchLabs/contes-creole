import { esc, page, type Chrome } from "../layout";
import { HOME, LIBRARY_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";

/**
 * The page an unknown address gets (404.html, served by the host with status 404): the heading,
 * a sentence, and the ways back: the home, the library. Every address in it is absolute, so it works under any path.
 */
export function notFoundView(chrome: Chrome): string {
  const { lang } = chrome;
  const library = sectionAt(LIBRARY_ROUTE, chrome.sections);
  const t = STRINGS[lang];
  const head = `<h1>${esc(t.notFound)}</h1>`;
  const main = `
      <div class="soon not-found">
        <p class="kicker">404</p>
        <p>${esc(t.notFoundText)}</p>
        <p class="actions">
          <a class="btn" href="${LIBRARY_ROUTE}">${esc(library?.text[lang].nav ?? "")}</a>
          <a class="more" href="${HOME}">${esc(t.home)}</a>
        </p>
      </div>`;
  return page(chrome, "", head, main);
}
