/** Interface languages of the site: Guadeloupean Creole (ISO 639-3) and French. */
export type SiteLang = "gcf" | "fr";

/** A section's texts in one language. */
export interface SectionText {
  /** Short name, in the menu and the footer. */
  nav: string;
  /** Full name: the section page's heading. */
  title: string;
  /** One sentence, under the section page's heading and in its description. */
  description: string;
}

/**
 * One section of the site. An entry here is all the menu and the footer need; its page is
 * `<route>index.html`, which the build picks up from this list (see vite.config.ts).
 */
export interface Section {
  id: string;
  /** Absolute path with both slashes, e.g. "/contes/". */
  route: string;
  /** Shown in the top menu; every section is in the footer. */
  menu?: boolean;
  text: Record<SiteLang, SectionText>;
}

export const HOME = "/";
/** The reader: one tale, "/lire/?conte=<id>&lire=<lang>" (links.ts). */
export const READER_ROUTE = "/lire/";
/** Where the tales were read before; it sends each of its links to the reader (old-tree.entry.ts). */
export const OLD_TREE_ROUTE = "/arbre/";
export const LIBRARY_ROUTE = "/contes/";
export const LEXICON_ROUTE = "/lexique/";
export const ABOUT_ROUTE = "/a-propos/";
/** "En classe": the invitation to teachers ("Les contes des classes"), a page of its own. */
export const CLASSES_ID = "en-classe";
export const CLASSES_ROUTE = "/en-classe/";
/** The address that page had first; it redirects to `CLASSES_ROUTE`. */
export const CLASSES_OLD_ROUTE = "/contes-des-classes/";
/** The page the host answers an unknown address with (status 404), at the root of the site. */
export const NOT_FOUND_ROUTE = "/404.html";

/** The page presenting one tale, under the library: "/contes/<id>/". */
export const taleRoute = (taleId: string): string => `${LIBRARY_ROUTE}${taleId}/`;

/** The tale a path presents, with or without its closing slash; undefined for any other path. */
export function taleIdAt(pathname: string): string | undefined {
  const path = pathname.replace(/\/?(index\.html)?$/, "/");
  if (!path.startsWith(LIBRARY_ROUTE)) return undefined;
  const id = path.slice(LIBRARY_ROUTE.length, -1);
  return id && !id.includes("/") ? id : undefined;
}

export const SECTIONS: readonly Section[] = [
  {
    id: "contes",
    route: LIBRARY_ROUTE,
    menu: true,
    text: {
      fr: {
        nav: "Bibliothèque",
        title: "Bibliothèque",
        description: "Tous les contes en liste, à lire en kréyòl ou en français.",
      },
      gcf: {
        nav: "Bibliyotèk",
        title: "Bibliyotèk",
        description: "Tout sé kont-la an lis, pou li an kréyòl oben an fransé.",
      },
    },
  },
  {
    id: "lexique",
    route: LEXICON_ROUTE,
    menu: true,
    text: {
      fr: {
        nav: "Lexique",
        title: "Lexique et proverbes",
        description: "Les mots et les expressions kréyòl croisés dans les contes.",
      },
      gcf: {
        nav: "Mo",
        title: "Mo é pwovèb",
        description: "Sé mo é sé pawòl kréyòl-la nou ka kontré adan sé kont-la.",
      },
    },
  },
  {
    id: CLASSES_ID,
    route: CLASSES_ROUTE,
    menu: true,
    text: {
      fr: {
        nav: "En classe",
        title: "Les contes des classes",
        description:
          "Et si le prochain conte du Pyébwa a Konesans venait de votre classe ? Une invitation aux enseignants du primaire de Guadeloupe.",
      },
      gcf: {
        nav: "An klas",
        title: "Kont a sé klas-la",
        description: "Kont a sé klas-la : kijan pou patisipé",
      },
    },
  },
  {
    id: "a-propos",
    route: ABOUT_ROUTE,
    text: {
      fr: {
        nav: "À propos",
        title: "À propos du projet",
        description:
          "Le projet, tipunchlabs, et comment votre classe peut écrire le prochain conte.",
      },
      gcf: {
        nav: "Pwojé-la",
        title: "Pwojé-la, é jan pou patisipé",
        description: "Pwojé-la, tipunchlabs, é kijan klas a-zòt pé maké pwochen kont-la.",
      },
    },
  },
];

/** The section served at `pathname`, with or without its closing slash. */
export function sectionAt(
  pathname: string,
  sections: readonly Section[] = SECTIONS,
): Section | undefined {
  const path = pathname.replace(/\/?(index\.html)?$/, "/");
  return sections.find((section) => section.route === path);
}
