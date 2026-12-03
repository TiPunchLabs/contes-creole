import type { Stories } from "@app/contract";
import { registry } from "@app/registry";
import { esc, type Chrome } from "./layout";
import { CREDIT_URL, LICENCE_URL } from "./links";
import { aboutView } from "./pages/about";
import { classesView } from "./pages/classes";
import { homeView } from "./pages/home";
import { lexiconView } from "./pages/lexicon";
import { libraryView } from "./pages/library";
import { notFoundView } from "./pages/notfound";
import { soonView } from "./pages/soon";
import { taleLangs, taleView } from "./pages/tale";
import {
  ABOUT_ROUTE,
  CLASSES_ID,
  HOME,
  LEXICON_ROUTE,
  LIBRARY_ROUTE,
  NOT_FOUND_ROUTE,
  SECTIONS,
  TREE_ROUTE,
  sectionAt,
  taleIdAt,
  taleRoute,
  type Section,
  type SiteLang,
} from "./sections";
import { LANG_LABELS, STRINGS } from "./strings";
import { TALES, type Tale } from "./tales";

/*
 * What the build writes into the pages and beside them, for a reader without JavaScript, a search
 * engine or an assistant: each page's content as its view draws it in French (the page's script
 * draws it again on load, in the reader's language), its head (canonical address, link preview,
 * icons, structured data), and the files at the root (sitemap.xml, robots.txt, llms.txt).
 * Loaded by the build only (vite.config.ts, through Vite's module runner): never by a page.
 */

/** The site's public address: every canonical address, the sitemap and the structured data use it. */
export const ORIGIN = "https://contes-creoles.tipunchlabs.fr";
export const SITE_NAME = "Pyébwa a Konesans";
/** The picture of a shared link, 1200 x 630 (public/og/, made by art/brand/make_icons.py). */
export const SHARE_IMAGE = { path: "/og/pyebwa-a-konesans.jpg", width: 1200, height: 630 };
const SHARE_ALT =
  "Un flamboyant en fleurs au crépuscule, des contes accrochés à ses branches, un conteur assis à son pied.";
/** The cream paper of the pages (tokens.css `--creme`), as the browser's own colour around them. */
const THEME_COLOR = "#f9f6ec";
const PUBLISHER = "TiPunchLabs";
const ORG_ID = `${CREDIT_URL}#organization`;
const SITE_ID = `${ORIGIN}/#website`;
/** The language of the pages as they are written here. */
const LANG: SiteLang = "fr";

/** What a page says of itself in its `<head>`: its address, title and description. */
export interface PageFacts {
  /** Absolute path, e.g. "/contes/"; `NOT_FOUND_ROUTE` for the 404 page. */
  route: string;
  title: string;
  description: string;
}

/** A tale's page: its address and what fills the shared tale page's head. */
export interface TalePage {
  id: string;
  route: string;
  title: string;
  description: string;
}

// Read while this module loads: the build calls the functions below after the runner has closed.
const STORIES = new Map<string, Stories>(
  await Promise.all(
    TALES.tales.map(async (tale) => [tale.id, await registry.loadStories(tale.id)] as const),
  ),
);

/** A tale's stories, read at load. */
function storiesOf(tale: Tale): Stories {
  const stories = STORIES.get(tale.id);
  if (!stories) throw new Error(`tale "${tale.id}" has no story`);
  return stories;
}

const absolute = (route: string): string => `${ORIGIN}${route}`;

/** "kréyòl et en français": the languages a tale is written in, as a French phrase. */
function langPhrase(tale: Tale): string {
  return taleLangs(storiesOf(tale))
    .map((lang) => LANG_LABELS[lang].toLowerCase())
    .join(" et en ");
}

/** The published tales' pages, in the tree's order. */
export function talePages(): TalePage[] {
  return TALES.tales.map((tale) => ({
    id: tale.id,
    route: taleRoute(tale.id),
    title: tale.title,
    description: `« ${tale.title} », un conte de Guadeloupe (${tale.theme}) à lire en ${langPhrase(tale)}, page après page, dans l'arbre des contes ${SITE_NAME}.`,
  }));
}

/** Whether a page is the one unknown addresses get: out of the search engines and the sitemap. */
export const isNotFound = (route: string): boolean => route === NOT_FOUND_ROUTE;

/**
 * The content of a site page as its view draws it, in French, for the page's `#page`; null for a
 * page the views do not draw (the tree, which has `treeNoscript`).
 */
export function pageBody(route: string, sections: readonly Section[] = SECTIONS): string | null {
  const chrome: Chrome = { lang: LANG, sections };
  if (route === HOME) return homeView(chrome);
  if (isNotFound(route)) return notFoundView(chrome);
  const tale = TALES.tales.find((entry) => entry.id === taleIdAt(route));
  if (tale) return taleView(chrome, tale, storiesOf(tale));
  const section = sectionAt(route, sections);
  if (!section || section.route === TREE_ROUTE) return null;
  if (section.route === LIBRARY_ROUTE) return libraryView(chrome, { reading: LANG, query: "" });
  if (section.route === LEXICON_ROUTE) return lexiconView(chrome, { tab: "mots", query: "" });
  if (section.route === ABOUT_ROUTE) return aboutView(chrome);
  if (section.id === CLASSES_ID) return classesView(chrome);
  return soonView(section, chrome);
}

/**
 * What the tree page says where scripts do not run (the tree itself needs them): what it is, and
 * the tales as links to their pages.
 */
export function treeNoscript(sections: readonly Section[] = SECTIONS): string {
  const tree = sectionAt(TREE_ROUTE, sections);
  const library = sectionAt(LIBRARY_ROUTE, sections);
  const tales = TALES.tales
    .map(
      (tale) =>
        `<li><a href="${taleRoute(tale.id)}" lang="${tale.lang}">${esc(tale.title)}</a></li>`,
    )
    .join("");
  return `<noscript>
      <div class="no-script">
        <h1>${esc(tree?.text[LANG].title ?? "")}</h1>
        <p>${esc(STRINGS[LANG].lede)}</p>
        <p>L'arbre en 3D a besoin de JavaScript et de WebGL. Sans eux, les contes se lisent depuis leurs pages&nbsp;:</p>
        <ul>${tales}</ul>
        <p><a href="${HOME}">${esc(STRINGS[LANG].home)}</a> · <a href="${LIBRARY_ROUTE}">${esc(library?.text[LANG].title ?? "")}</a></p>
      </div>
    </noscript>`;
}

/**
 * What a page says beside its content where scripts do not run: on the home, whose drawn page
 * opens on the motto alone, the sentence saying what the site is. Empty for the other pages.
 */
export function pageNote(route: string): string {
  return route === HOME
    ? `<noscript><p class="wrap">${esc(STRINGS[LANG].lede)}</p></noscript>`
    : "";
}

/** TiPunchLabs, which makes and publishes the site. */
const organization = (): object => ({
  "@type": "Organization",
  "@id": ORG_ID,
  name: PUBLISHER,
  url: CREDIT_URL,
  logo: { "@type": "ImageObject", url: absolute("/icon-512.png"), width: 512, height: 512 },
});

/** The trail from the home to a page: `steps` are [name, route] pairs after the home. */
const breadcrumb = (steps: readonly (readonly [string, string])[]): object => ({
  "@type": "BreadcrumbList",
  itemListElement: [[STRINGS[LANG].home, HOME] as const, ...steps].map(([name, route], index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: absolute(route),
  })),
});

/**
 * A tale as a book: its name, languages, publisher, licence and the address of its page. No
 * author is named: the tales' files do not name one.
 */
function book(tale: Tale): object {
  const url = absolute(taleRoute(tale.id));
  return {
    "@type": "Book",
    "@id": `${url}#book`,
    name: tale.title,
    url,
    inLanguage: taleLangs(storiesOf(tale)),
    genre: "Conte",
    about: tale.theme,
    publisher: { "@id": ORG_ID },
    license: LICENCE_URL,
    isAccessibleForFree: true,
    isPartOf: { "@id": SITE_ID },
  };
}

/**
 * A page's structured data (schema.org, one graph): the site and its publisher on the home, each
 * tale as a book on its page, the tales as a list on the library, and the trail from the home on
 * every page under it. None for the 404 page.
 */
export function structuredData(
  page: PageFacts,
  sections: readonly Section[] = SECTIONS,
): object | null {
  if (isNotFound(page.route)) return null;
  const graph: object[] = [];
  const tale = TALES.tales.find((entry) => entry.id === taleIdAt(page.route));
  const section = sectionAt(page.route, sections);
  const library = sectionAt(LIBRARY_ROUTE, sections);
  if (page.route === HOME) {
    graph.push(
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        name: SITE_NAME,
        alternateName: ["Pyébwa a Konesans — Kont Gwadloup", "Contes Créoles"],
        url: absolute(HOME),
        description: page.description,
        inLanguage: ["fr", "gcf"],
        license: LICENCE_URL,
        publisher: { "@id": ORG_ID },
      },
      organization(),
    );
  } else if (tale) {
    graph.push(
      book(tale),
      organization(),
      breadcrumb([
        ...(library ? [[library.text[LANG].title, library.route] as const] : []),
        [tale.title, page.route],
      ]),
    );
  } else if (section) {
    if (section.route === LIBRARY_ROUTE || section.route === TREE_ROUTE) {
      graph.push(
        {
          "@type": "ItemList",
          name: "Sé kont-la",
          itemListElement: TALES.tales.map((entry, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: book(entry),
          })),
        },
        organization(),
      );
    }
    if (section.route === ABOUT_ROUTE) {
      graph.push(
        {
          "@type": "AboutPage",
          "@id": `${absolute(page.route)}#page`,
          url: absolute(page.route),
          name: page.title,
          description: page.description,
          inLanguage: "fr",
          about: { "@id": SITE_ID },
          publisher: { "@id": ORG_ID },
          license: LICENCE_URL,
        },
        organization(),
      );
    }
    graph.push(breadcrumb([[section.text[LANG].title, section.route]]));
  }
  return graph.length ? { "@context": "https://schema.org", "@graph": graph } : null;
}

/** The icons of every page: the tab's, the home screen's, and the manifest naming the large ones. */
const ICON_LINKS = [
  `<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">`,
  `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">`,
  `<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">`,
  `<link rel="manifest" href="/site.webmanifest">`,
  `<meta name="theme-color" content="${THEME_COLOR}">`,
];

/**
 * What the build adds to a page's `<head>`: the icons; then, for a page to be found, its
 * canonical address, its link preview (Open Graph, Twitter) and its structured data; for the 404
 * page, `noindex` alone.
 */
export function pageHead(page: PageFacts, sections: readonly Section[] = SECTIONS): string {
  if (isNotFound(page.route))
    return [...ICON_LINKS, `<meta name="robots" content="noindex">`].join("\n    ");
  const url = absolute(page.route);
  const image = absolute(SHARE_IMAGE.path);
  const property = (name: string, content: string): string =>
    `<meta property="${name}" content="${esc(content)}">`;
  const named = (name: string, content: string): string =>
    `<meta name="${name}" content="${esc(content)}">`;
  const data = structuredData(page, sections);
  return [
    ...ICON_LINKS,
    `<link rel="canonical" href="${url}">`,
    property("og:type", "website"),
    property("og:site_name", SITE_NAME),
    property("og:locale", "fr_FR"),
    property("og:title", page.title),
    property("og:description", page.description),
    property("og:url", url),
    property("og:image", image),
    property("og:image:width", String(SHARE_IMAGE.width)),
    property("og:image:height", String(SHARE_IMAGE.height)),
    property("og:image:alt", SHARE_ALT),
    named("twitter:card", "summary_large_image"),
    named("twitter:title", page.title),
    named("twitter:description", page.description),
    named("twitter:image", image),
    named("twitter:image:alt", SHARE_ALT),
    // "<" is written as an escape so no text of a page can close the script element.
    ...(data
      ? [
          `<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`,
        ]
      : []),
  ].join("\n    ");
}

/** sitemap.xml: the canonical address of every page to be found. */
export function sitemap(pages: readonly PageFacts[]): string {
  const urls = pages
    .filter((page) => !isNotFound(page.route))
    .map((page) => `  <url><loc>${esc(absolute(page.route))}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

/** robots.txt: every crawler may read everything (search and assistants alike); the sitemap. */
export function robots(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${absolute("/sitemap.xml")}\n`;
}

/**
 * llms.txt (llmstxt.org): what the site is, its tales and its sections with their addresses, the
 * licence and how to cite, in French, for an assistant reading the site.
 */
export function llmsTxt(
  pages: readonly PageFacts[],
  sections: readonly Section[] = SECTIONS,
): string {
  const found = (route: string): PageFacts | undefined =>
    pages.find((page) => page.route === route);
  const tales = TALES.tales
    .filter((tale) => found(taleRoute(tale.id)))
    .map(
      (tale) =>
        `- [${tale.title}](${absolute(taleRoute(tale.id))}): conte n° ${tale.number}, thème « ${tale.theme} », en ${langPhrase(tale)}.`,
    );
  const rubrics = sections
    .filter((section) => found(section.route))
    .map(
      (section) =>
        `- [${section.text[LANG].title}](${absolute(section.route)}): ${found(section.route)?.description ?? ""}`,
    );
  return `# ${SITE_NAME}

> ${found(HOME)?.description ?? STRINGS[LANG].lede}

${SITE_NAME} (sous-titre « Kont Gwadloup ») est un site de ${PUBLISHER} : des contes de Guadeloupe à lire en créole guadeloupéen (kréyòl, code de langue gcf) et en français. Chaque conte est une feuille d'un flamboyant en 3D ; il se lit page après page dans l'arbre. Le site s'adresse aux enfants, à leurs familles et aux classes du primaire de Guadeloupe. Adresse : ${absolute(HOME)}

## Contes

${tales.join("\n")}

## Rubriques

- [Accueil](${absolute(HOME)}): ${found(HOME)?.description ?? ""}
${rubrics.join("\n")}

## Licence et attribution

- [CC BY-NC 4.0](${LICENCE_URL}): l'utilisation non commerciale est libre (lire, copier, partager, adapter), à condition de citer « Pyébwa a Konesans — Kont Gwadloup », par ${PUBLISHER}, avec un lien vers ${absolute(HOME)}, le nom de la licence et l'indication des modifications apportées. Toute utilisation commerciale demande une autorisation écrite préalable.
- [${PUBLISHER}](${CREDIT_URL}): l'éditeur du site, et son formulaire de contact.
`;
}

/** The files the build writes at the root of the site, by name. */
export function rootFiles(
  pages: readonly PageFacts[],
  sections: readonly Section[] = SECTIONS,
): Record<string, string> {
  return {
    "sitemap.xml": sitemap(pages),
    "robots.txt": robots(),
    "llms.txt": llmsTxt(pages, sections),
  };
}
