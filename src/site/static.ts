import { LANGS, type Stories } from "@app/contract";
import { registry } from "@app/registry";
import { BRAND_NAME } from "@shared/brand";
import { esc, type Chrome } from "./layout";
import { CREDIT_URL, LICENCE_URL } from "./links";
import { aboutView } from "./pages/about";
import { classesView } from "./pages/classes";
import { contactView, sentView } from "./pages/contact";
import { homeView } from "./pages/home";
import { proverbsView } from "./pages/proverbs";
import { libraryView } from "./pages/library";
import { notFoundView } from "./pages/notfound";
import { soonView } from "./pages/soon";
import { taleLangs, taleView } from "./pages/tale";
import {
  ABOUT_ROUTE,
  CLASSES_ID,
  HOME,
  PROVERBS_ROUTE,
  LIBRARY_ROUTE,
  NOT_FOUND_ROUTE,
  OLD_TREE_ROUTE,
  SENT_ROUTE,
  CONTACT_ROUTE,
  READER_ROUTE,
  SECTIONS,
  sectionAt,
  taleIdAt,
  taleRoute,
  type Section,
  type SiteLang,
} from "./sections";
import { STRINGS } from "./strings";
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
export const SITE_NAME = BRAND_NAME;
/** The picture of a shared link, 1200 x 630 (public/og/, made by art/brand/make_icons.py). */
export const SHARE_IMAGE = { path: "/og/pyebwa-a-konesans.jpg", width: 1200, height: 630 };
const SHARE_ALT =
  "Trois livres de contes côte à côte : Mila et le lambi qui avait perdu son chant, Mila et le calebassier magique, Mila et le cantique oublié.";
/** The ink of the header (edition.css `--encre`), as the browser's own colour around the pages. */
const THEME_COLOR = "#17432f";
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
    TALES.map(async (tale) => [tale.id, await registry.loadStories(tale.id)] as const),
  ),
);

/** A tale's stories, read at load. */
function storiesOf(tale: Tale): Stories {
  const stories = STORIES.get(tale.id);
  if (!stories) throw new Error(`tale "${tale.id}" has no story`);
  return stories;
}

const absolute = (route: string): string => `${ORIGIN}${route}`;

/** The languages as a French sentence names them. */
const LANG_IN_FRENCH: Record<SiteLang, string> = {
  gcf: "kréyòl",
  fr: "français",
  en: "anglais",
  es: "espagnol",
};

/** "kréyòl, en français et en anglais": the languages a tale is written in, as a French phrase. */
function langPhrase(tale: Tale): string {
  const names = taleLangs(storiesOf(tale)).map((lang) => LANG_IN_FRENCH[lang]);
  return names.join(", en ").replace(/, en (?!.*, en )/, " et en ");
}

/** The published tales' pages, in editorial order. */
export function talePages(): TalePage[] {
  return TALES.map((tale) => ({
    id: tale.id,
    route: taleRoute(tale.id),
    title: tale.titles[LANG].text,
    description: `« ${tale.titles[LANG].text} », un conte inspiré de la culture antillaise (${tale.themes[LANG]}) à lire en ${langPhrase(tale)}, page après page. ${SITE_NAME}.`,
  }));
}

/** Whether a page is the one unknown addresses get. */
export const isNotFound = (route: string): boolean => route === NOT_FOUND_ROUTE;

/**
 * Whether a page stays out of the search engines and the sitemap: the unknown addresses' page, the
 * reader (each tale has its own page to be found by), the former address of the tales and the
 * sections marked so.
 */
export const isUnlisted = (route: string): boolean =>
  isNotFound(route) ||
  route === READER_ROUTE ||
  route === OLD_TREE_ROUTE ||
  sectionAt(route)?.unlisted === true;

/**
 * The content of a site page as its view draws it, in French, for the page's `#page`; null for a
 * page the views do not draw: the reader, and the former address of the tales.
 */
export function pageBody(route: string, sections: readonly Section[] = SECTIONS): string | null {
  const chrome: Chrome = { lang: LANG, sections };
  if (route === HOME) return homeView(chrome);
  if (isNotFound(route)) return notFoundView(chrome);
  const tale = TALES.find((entry) => entry.id === taleIdAt(route));
  if (tale) return taleView(chrome, tale, storiesOf(tale));
  const section = sectionAt(route, sections);
  if (!section) return null;
  if (section.route === LIBRARY_ROUTE) return libraryView(chrome, { reading: LANG, query: "" });
  if (section.route === PROVERBS_ROUTE) return proverbsView(chrome);
  if (section.route === ABOUT_ROUTE) return aboutView(chrome);
  if (section.id === CLASSES_ID) return classesView(chrome);
  if (section.route === CONTACT_ROUTE) return contactView(chrome);
  if (section.route === SENT_ROUTE) return sentView(chrome);
  return soonView(section, chrome);
}

/**
 * What the reader says where scripts do not run (the tales' scenes need them): the tales as links
 * to their pages, which hold how each one opens.
 */
export function readerNoscript(): string {
  const tales = TALES.map((tale) => {
    const title = tale.titles[LANG];
    return `<li><a href="${taleRoute(tale.id)}" lang="${title.lang}">${esc(title.text)}</a></li>`;
  }).join("");
  return `<noscript>
      <h1>${esc(SITE_NAME)}</h1>
      <p>La lecture d'un conte a besoin de JavaScript. Sans lui, le début de chaque conte se lit sur sa page&nbsp;:</p>
      <ul>${tales}</ul>
    </noscript>`;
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
  const name = tale.titles[LANG].text;
  const others = new Set(Object.values(tale.titles).map((title) => title.text));
  others.delete(name);
  const alternate = others.size ? { alternateName: [...others] } : {};
  return {
    "@type": "Book",
    "@id": `${url}#book`,
    name,
    ...alternate,
    url,
    inLanguage: taleLangs(storiesOf(tale)),
    genre: "Conte",
    about: tale.themes[LANG],
    publisher: { "@id": ORG_ID },
    license: LICENCE_URL,
    isAccessibleForFree: true,
    isPartOf: { "@id": SITE_ID },
  };
}

/**
 * A page's structured data (schema.org, one graph): the site and its publisher on the home, each
 * tale as a book on its page, the tales as a list on the library, and the trail from the home on
 * every page under it. None for an unlisted page.
 */
export function structuredData(
  page: PageFacts,
  sections: readonly Section[] = SECTIONS,
): object | null {
  if (isUnlisted(page.route)) return null;
  const graph: object[] = [];
  const tale = TALES.find((entry) => entry.id === taleIdAt(page.route));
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
        inLanguage: LANGS,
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
        [tale.titles[LANG].text, page.route],
      ]),
    );
  } else if (section) {
    if (section.route === LIBRARY_ROUTE) {
      graph.push(
        {
          "@type": "ItemList",
          name: section.text[LANG].title,
          itemListElement: TALES.map((entry, index) => ({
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
    const parent = section.within ? sectionAt(section.within, sections) : undefined;
    graph.push(
      breadcrumb(
        [parent, section].flatMap((step) =>
          step ? [[step.text[LANG].title, step.route] as const] : [],
        ),
      ),
    );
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
 * canonical address, its link preview (Open Graph, Twitter) and its structured data; for an
 * unlisted page, `noindex` alone.
 */
export function pageHead(page: PageFacts, sections: readonly Section[] = SECTIONS): string {
  if (isUnlisted(page.route))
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
    .filter((page) => !isUnlisted(page.route))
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
  const tales = TALES.filter((tale) => found(taleRoute(tale.id))).map(
    (tale) =>
      `- [${tale.titles[LANG].text}](${absolute(taleRoute(tale.id))}): conte n° ${tale.number}, thème « ${tale.themes[LANG]} », en ${langPhrase(tale)}.`,
  );
  const rubrics = sections
    .filter((section) => found(section.route) && !isUnlisted(section.route))
    .map(
      (section) =>
        `- [${section.text[LANG].title}](${absolute(section.route)}): ${found(section.route)?.description ?? ""}`,
    );
  return `# ${SITE_NAME}

> ${found(HOME)?.description ?? STRINGS[LANG].lede}

${SITE_NAME} (sous-titre « Kont Gwadloup ») est un site de ${PUBLISHER} : des contes inspirés de la culture antillaise à lire en créole guadeloupéen (kréyòl, code de langue gcf), en français, en anglais et en espagnol. Les pages sont écrites en français et changent de langue sur place. Chaque conte est un livre de la bibliothèque ; il se lit page après page, dans son propre univers illustré. Le site s'adresse aux enfants, à leurs familles et aux classes du primaire et du collège de Guadeloupe. Adresse : ${absolute(HOME)}

## Contes

${tales.join("\n")}

## Rubriques

- [Accueil](${absolute(HOME)}): ${found(HOME)?.description ?? ""}
${rubrics.join("\n")}

## Licence et attribution

- [CC BY-NC 4.0](${LICENCE_URL}): l'utilisation non commerciale est libre (lire, copier, partager, adapter), à condition de citer « Pyébwa a Konesans — Kont Gwadloup », par ${PUBLISHER}, avec un lien vers ${absolute(HOME)}, le nom de la licence et l'indication des modifications apportées. Toute utilisation commerciale demande une autorisation écrite préalable.
- [${PUBLISHER}](${CREDIT_URL}): l'éditeur du site.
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
