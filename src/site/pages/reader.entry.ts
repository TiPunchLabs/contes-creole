import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/600.css";
import "@shared/theme/edition.css";
import "@shared/theme/tokens.css";
import "@app/reader.css";
import { registry } from "@app/registry";
import { startReader } from "@app/reader";
import { BRAND_NAME } from "@shared/brand";
import { MISSING_PARAM, readRequest, withLang } from "../links";
import { keepReading } from "../reading-lang";
import { LIBRARY_ROUTE } from "../sections";
import { TALES } from "../tales";

// The page a tale is read on, "/lire/?conte=<id>&lire=<lang>" (links.ts). The address keeps the
// tale and the reading language, so a reload or a shared link comes back to the same tale.

/** Back to the library: to where the reader left it when they came from there. */
function toLibrary(): void {
  const from = document.referrer ? new URL(document.referrer) : null;
  const wasThere = from?.origin === location.origin && from.pathname === LIBRARY_ROUTE;
  if (wasThere && history.length > 1) history.back();
  else location.assign(LIBRARY_ROUTE);
}

const root = document.querySelector<HTMLElement>("#app");
const request = readRequest(location.search);
const tale = TALES.find((entry) => entry.id === request?.taleId);
if (root && request && tale) {
  const reader = startReader(root, {
    books: registry.books,
    loadStories: registry.loadStories,
    loadNotes: registry.loadNotes,
    onLeave: toLibrary,
    onLang: (lang) => {
      keepReading(lang);
      const title = tale.titles[lang === "fr" ? "fr" : "gcf"];
      document.title = `${title.text} — ${BRAND_NAME}`;
      document.documentElement.lang = lang === "bi" ? "gcf" : lang;
      history.replaceState(
        history.state,
        "",
        location.pathname + withLang(location.search, lang) + location.hash,
      );
    },
  });
  void reader.open(request.taleId, request.lang);
  // Leaving the page releases the tale's WebGL resources; a page the browser brings back from its
  // cache has nothing left to show, so it loads again.
  addEventListener("pagehide", () => reader.dispose());
  addEventListener("pageshow", (event) => {
    if (event.persisted) location.reload();
  });
} else {
  location.replace(request ? `${LIBRARY_ROUTE}?${MISSING_PARAM}=1` : LIBRARY_ROUTE);
}
