/** Interface languages of the site: Guadeloupean Creole (ISO 639-3) and French. */
export type SiteLang = "gcf" | "fr";

/** A section's texts in one language. */
export interface SectionText {
  /** Short name, in the menu and the footer. */
  nav: string;
  /** Full name: the home card's title and the section page's heading. */
  title: string;
  /** One sentence, on the home card and under the section page's heading. */
  description: string;
  /** The home card's closing link. */
  action: string;
}

/**
 * One section of the site. An entry here is all the menu, the home cards and the footer need; its
 * page is `<route>index.html`, which the build picks up from this list (see vite.config.ts).
 */
export interface Section {
  id: string;
  /** Absolute path with both slashes, e.g. "/contes/". */
  route: string;
  /** Inner markup of a 36 × 36 stroked SVG icon. */
  icon: string;
  /** The menu's one primary action, drawn as a button after the other links. */
  primary?: boolean;
  text: Record<SiteLang, SectionText>;
}

export const HOME = "/";
export const TREE_ROUTE = "/arbre/";
export const LIBRARY_ROUTE = "/contes/";
export const ABOUT_ROUTE = "/a-propos/";
/** "Les contes des classes": a section of the home page, and its address. */
export const CLASSES_ID = "contes-des-classes";
export const CLASSES_HREF = `${HOME}#${CLASSES_ID}`;
/** The address that section had as a page of its own; it now redirects to the section. */
export const CLASSES_OLD_ROUTE = "/contes-des-classes/";

export const SECTIONS: readonly Section[] = [
  {
    id: "arbre",
    route: TREE_ROUTE,
    primary: true,
    icon: '<ellipse cx="18" cy="12" rx="14" ry="6"/><path d="M18 18V33M18 24l-6-6M18 24l6-6"/>',
    text: {
      fr: {
        nav: "L'arbre",
        title: "L'arbre des contes",
        description:
          "L'animation 3D en plein écran. Tournez autour du flamboyant pour trouver votre conte.",
        action: "Entrer dans l'arbre",
      },
      gcf: {
        nav: "Pyébwa-la",
        title: "Pyébwa a kont-la",
        description:
          "Animasyon 3D-la asi tout ékran-la. Tounen alantou flanbwayan-la pou touvé kont a-zòt.",
        action: "Antré adan pyébwa-la",
      },
    },
  },
  {
    id: "contes",
    route: LIBRARY_ROUTE,
    icon: '<path d="M18 9C14 6 8 6 4 8V29C8 27 14 27 18 30C22 27 28 27 32 29V8C28 6 22 6 18 9ZM18 9V30"/>',
    text: {
      fr: {
        nav: "Contes",
        title: "Bibliothèque de contes",
        description: "Tous les contes en liste, à lire en kréyòl ou en français.",
        action: "Parcourir les contes",
      },
      gcf: {
        nav: "Kont",
        title: "Bibliyotèk a kont",
        description: "Tout sé kont-la an lis, pou li an kréyòl oben an fransé.",
        action: "Gadé sé kont-la",
      },
    },
  },
  {
    id: "lexique",
    route: "/lexique/",
    icon: '<path d="M5 7H31V25H17L10 31V25H5ZM11 13H25M11 19H20"/>',
    text: {
      fr: {
        nav: "Lexique",
        title: "Lexique et proverbes",
        description: "Les mots et les expressions kréyòl croisés dans les contes.",
        action: "Ouvrir le lexique",
      },
      gcf: {
        nav: "Mo",
        title: "Mo é pwovèb",
        description: "Sé mo é sé pawòl kréyòl-la nou ka kontré adan sé kont-la.",
        action: "Gadé sé mo-la",
      },
    },
  },
  {
    id: "a-propos",
    route: ABOUT_ROUTE,
    icon: '<path d="M8 30L26 6M26 6C30 10 30 16 24 20L14 22M8 30H28"/>',
    text: {
      fr: {
        nav: "À propos",
        title: "À propos et contribuer",
        description:
          "Le projet, tipunchlabs, et comment votre classe peut écrire le prochain conte.",
        action: "Découvrir le projet",
      },
      gcf: {
        nav: "Pwojé-la",
        title: "Pwojé-la, é jan pou patisipé",
        description: "Pwojé-la, tipunchlabs, é kijan klas a-zòt pé maké pwochen kont-la.",
        action: "Dékouvè pwojé-la",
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
