import type { Lang } from "../app/contract.ts";

/** Interface languages of the site: the tales' own. */
export type SiteLang = Lang;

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
  /** Shown in the top menu; the footer has the others. */
  menu?: boolean;
  /** The route of the section this page belongs to: it is then in neither the menu nor the footer. */
  within?: string;
  /** Kept out of the search engines and the sitemap. */
  unlisted?: boolean;
  text: Record<SiteLang, SectionText>;
}

export const HOME = "/";
/** The reader: one tale, "/lire/?conte=<id>&lire=<lang>" (links.ts). */
export const READER_ROUTE = "/lire/";
/** Where the tales were read before; it sends each of its links to the reader (old-tree.entry.ts). */
export const OLD_TREE_ROUTE = "/arbre/";
export const LIBRARY_ROUTE = "/contes/";
export const PROVERBS_ROUTE = "/proverbes/";
export const ABOUT_ROUTE = "/a-propos/";
/** "En classe": the invitation to teachers ("Les contes des classes"), a page of its own. */
export const CLASSES_ID = "en-classe";
export const CLASSES_ROUTE = "/en-classe/";
/** The form to write to the house, and the page shown once it is sent. */
export const CONTACT_ROUTE = "/contact/";
export const SENT_ROUTE = "/contact/merci/";
/** The address the classes' page had first; it redirects to `CLASSES_ROUTE`. */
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
        description:
          "Tous les contes en liste, à lire en kréyòl, en français, en anglais ou en espagnol.",
      },
      gcf: {
        nav: "Bibliyotèk",
        title: "Bibliyotèk",
        description:
          "Tout sé kont-la an lis, pou li an kréyòl, an fransé, an anglé oben an èspanyòl.",
      },
      en: {
        nav: "Library",
        title: "Library",
        description: "All the tales in one list, to read in Kréyòl, French, English or Spanish.",
      },
      es: {
        nav: "Biblioteca",
        title: "Biblioteca",
        description:
          "Todos los cuentos en una lista, para leer en kréyòl, en francés, en inglés o en español.",
      },
    },
  },
  {
    id: "proverbes",
    route: PROVERBS_ROUTE,
    menu: true,
    text: {
      fr: {
        nav: "Proverbes",
        title: "Proverbes",
        description: "Des proverbes kréyòl, leur traduction mot à mot et ce qu’ils veulent dire.",
      },
      gcf: {
        nav: "Pwovèb",
        title: "Pwovèb",
        description: "Pwovèb kréyòl, mo pou mo, épi sans a-yo.",
      },
      en: {
        nav: "Proverbs",
        title: "Proverbs",
        description: "Kréyòl proverbs, word for word, and what they mean.",
      },
      es: {
        nav: "Proverbios",
        title: "Proverbios",
        description: "Proverbios en kréyòl, palabra por palabra, y lo que quieren decir.",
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
          "Et si le prochain conte du Pyébwa a Konesans venait de votre classe ? Une invitation aux enseignants du primaire et du collège de Guadeloupe.",
      },
      gcf: {
        nav: "An klas",
        title: "Kont a sé klas-la",
        description: "Kont a sé klas-la : kijan pou patisipé",
      },
      en: {
        nav: "In class",
        title: "Tales from the classroom",
        description:
          "What if the next tale of the Pyébwa a Konesans came from your class? An invitation to primary and lower secondary school teachers.",
      },
      es: {
        nav: "En clase",
        title: "Los cuentos de las clases",
        description:
          "¿Y si el próximo cuento del Pyébwa a Konesans viniera de su clase? Una invitación a los docentes de primaria y secundaria.",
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
      en: {
        nav: "About",
        title: "About the project",
        description: "The project, tipunchlabs, and how your class can write the next tale.",
      },
      es: {
        nav: "Acerca de",
        title: "Acerca del proyecto",
        description: "El proyecto, tipunchlabs, y cómo su clase puede escribir el próximo cuento.",
      },
    },
  },
  {
    id: "contact",
    route: CONTACT_ROUTE,
    menu: true,
    text: {
      fr: {
        nav: "Contact",
        title: "Nous écrire",
        description:
          "Proposer un projet de classe, signaler une correction ou poser une question : le formulaire de contact du site.",
      },
      gcf: {
        nav: "Ékri nou",
        title: "Ékri nou",
        description: "Ékri nou pou on pwojé a klas, on koreksyon oben on kèsyon.",
      },
      en: {
        nav: "Contact",
        title: "Write to us",
        description:
          "Propose a class project, report a correction or ask a question: the contact form of the site.",
      },
      es: {
        nav: "Contacto",
        title: "Escríbanos",
        description:
          "Proponer un proyecto de clase, señalar una corrección o hacer una pregunta: el formulario de contacto del sitio.",
      },
    },
  },
  {
    id: "merci",
    route: SENT_ROUTE,
    within: CONTACT_ROUTE,
    unlisted: true,
    text: {
      fr: {
        nav: "Merci",
        title: "Merci pour votre message",
        description: "Votre message est envoyé.",
      },
      gcf: { nav: "Mèsi", title: "Mèsi", description: "Nou risivwè mésaj a-w." },
      en: {
        nav: "Thank you",
        title: "Thank you for your message",
        description: "Your message has been sent.",
      },
      es: {
        nav: "Gracias",
        title: "Gracias por su mensaje",
        description: "Su mensaje se ha enviado.",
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
