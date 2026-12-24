import { LANG_CODES, LANG_NAMES } from "@app/languages";
import { BRAND_NAME } from "@shared/brand";
import type { SiteLang } from "./sections";

/** Interface texts of the site pages, in the languages of the site; the longer pages have theirs in texts/. */
export interface Strings {
  skip: string;
  mainNav: string;
  siteNav: string;
  language: string;
  openMenu: string;
  closeMenu: string;
  lede: string;
  /** The home's opening: its heading, what the project is, what a tale does once open. */
  promise: string;
  intro: string;
  animated: string;
  /** How a tale is read: a heading, three steps, what it takes. */
  how: string;
  steps: readonly { title: string; text: string }[];
  free: string;
  /** The home page's heading for one, two or three tales, and for none yet. */
  latest: readonly [none: string, one: string, two: string, three: string];
  allTales: string;
  licence: string;
  /** The licence's summary in this language, after its address. */
  deed: string;
  /** Said after a link that opens a new tab. */
  newTab: string;
  footerNav: string;
  /** The link from a tale on the library's shelf to its own page. */
  taleDetails: string;
  search: string;
  searchWord: string;
  words: string;
  proverbs: string;
  allWords: string;
  noWord: string;
  proverbsSoon: string;
  /** Labels of a proverb's two lines: what it says word for word, what it means. */
  proverbLiteral: string;
  proverbMoral: string;
  readingLanguage: string;
  readTale: string;
  /** The discreet line on the page of a tale generated with AI. */
  madeWithAi: string;
  /** The flag of a tale that is an original creation. */
  original: string;
  /** Said of a tale's length, after a number. */
  pages: string;
  /** The heading over the other tales, on a tale's page. */
  otherTales: string;
  noResult: string;
  nextKicker: string;
  nextTitle: string;
  nextText: string;
  propose: string;
  /** The closing invitation to classes, under the tales' pages and the lexicon. */
  classesInvite: string;
  soon: string;
  soonText: string;
  home: string;
  /** The page of an unknown address: its heading and its sentence. */
  notFound: string;
  notFoundText: string;
}

/** Each language names itself; the header's switch shows its short name. */
export const LANG_LABELS = LANG_NAMES;
export { LANG_CODES };

export const STRINGS: Record<SiteLang, Strings> = {
  fr: {
    skip: "Aller au contenu",
    mainNav: "Navigation principale",
    siteNav: "Navigation du site",
    language: "Langue",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    lede: "Des contes de Guadeloupe à lire en kréyòl, en français, en anglais et en espagnol.",
    promise: "Des contes qui s'animent",
    intro: `${BRAND_NAME} réunit des contes de Guadeloupe à lire en kréyòl, en français, en anglais et en espagnol, pour les enfants, leurs familles et les classes.`,
    animated:
      "Ici, chaque livre s'ouvre sur un monde animé. Le décor prend vie, les personnages bougent, et la scène change au fil des pages.",
    how: "Comment lire un conte\u00a0?",
    steps: [
      { title: "Choisissez un livre", text: "Touchez sa couverture\u00a0: il s'ouvre." },
      {
        title: "Tournez les pages",
        text: "Utilisez les boutons. Sur téléphone, vous pouvez aussi glisser le doigt.",
      },
      {
        title: "Changez de langue",
        text: "Quand vous voulez, même au milieu de l'histoire.",
      },
    ],
    free: "C'est gratuit, sans compte ni application à installer, sur ordinateur, tablette ou téléphone.",
    latest: [
      "Bientôt",
      "Le dernier conte",
      "Les deux derniers contes",
      "Les trois derniers contes",
    ],
    allTales: "Voir toute la bibliothèque",
    licence: "Licence",
    deed: "deed.fr",
    newTab: "(s'ouvre dans un nouvel onglet)",
    footerNav: "Rubriques du site",
    taleDetails: "Voir les détails",
    search: "Rechercher un conte",
    searchWord: "Rechercher un mot",
    words: "Mots",
    proverbs: "Proverbes",
    allWords: "Voir tous les mots",
    noWord: "Aucun mot ne correspond à cette recherche.",
    proverbsSoon: "Les proverbes arrivent bientôt.",
    proverbLiteral: "Traduction littérale",
    proverbMoral: "Morale",
    readingLanguage: "Langue de lecture",
    readTale: "Lire le conte",
    madeWithAi: "Ce conte a été généré par intelligence artificielle (IA).",
    original: "Création originale",
    pages: "pages",
    otherTales: "Les autres contes",
    noResult: "Aucun conte ne correspond à cette recherche.",
    nextKicker: "Et s'il venait de votre classe ?",
    nextTitle: "Le prochain conte",
    nextText: "Histoire à inventer. Proposez-la.",
    propose: "Proposer un conte",
    classesInvite: "Et si le prochain conte venait de votre classe\u00a0?",
    soon: "Bientôt",
    soonText: "Cette rubrique est en préparation. En attendant, les contes sont déjà là.",
    home: "Accueil",
    notFound: "Page introuvable",
    notFoundText: "Cette adresse ne mène à aucune page du site. Les contes, eux, sont toujours là.",
  },
  gcf: {
    skip: "Alé an kontni-la",
    mainNav: "Meni prensipal",
    siteNav: "Meni a sit-la",
    language: "Lang",
    openMenu: "Ouvè meni-la",
    closeMenu: "Fèmé meni-la",
    lede: "Kont Gwadloup pou li an kréyòl, an fransé, an anglé é an èspanyòl.",
    promise: "Kont ka boujé",
    intro: `${BRAND_NAME} ka prézanté kont Gwadloup pou li an kréyòl, an fransé, an anglé é an èspanyòl, pou timoun, fanmi a-yo é klas.`,
    animated:
      "Isidan, chak liv ka ouvè asi on monn ka boujé. Sé pèsonnaj-la ka pwan vi, é paj apré paj, péyizaj-la ka chanjé.",
    how: "Ki jan pou li on kont\u00a0?",
    steps: [
      { title: "Chwazi on liv", text: "Touché kouvèti-la\u00a0: i ka ouvè." },
      {
        title: "Tounen sé paj-la",
        text: "Sèvi épi sé bouton-la. Asi téléfòn, ou pé glisé dwèt a-w osi.",
      },
      { title: "Chanjé lang", text: "Lè ou vlé, menm anmitan istwa-la." },
    ],
    free: "Sa gratis. Ou pa bizwen enskri-w ni enstalé ayen, asi òwdinatè, tablèt oben téléfòn.",
    latest: ["Talè", "Dènyé kont-la", "Sé dé dènyé kont-la", "Sé twa dènyé kont-la"],
    allTales: "Vwè tout bibliyotèk-la",
    licence: "Lisans",
    deed: "deed.fr",
    newTab: "(ka ouvè adan on lòt onglé)",
    footerNav: "Ribrik a sit-la",
    taleDetails: "Plis asi kont-la",
    search: "Chèché on kont",
    searchWord: "Chèché on mo",
    words: "Mo",
    proverbs: "Pwovèb",
    allWords: "Vwè tout sé mo-la",
    noWord: "Nou pa touvé pon mo.",
    proverbsSoon: "Sé pwovèb-la ka vin talè.",
    proverbLiteral: "Mo pou mo",
    proverbMoral: "Sans a-y",
    readingLanguage: "Lang pou li",
    readTale: "Li kont-la",
    madeWithAi: "Kont-lasa fèt épi entélijans artifisyèl (IA).",
    original: "Kréyasyon orijinal",
    pages: "paj",
    otherTales: "Dòt kont",
    noResult: "Nou pa touvé pon kont.",
    nextKicker: "É si i té ka sòti an klas a-zòt ?",
    nextTitle: "Pwochen kont-la",
    nextText: "On istwa pou envanté. Pwopozé-y.",
    propose: "Pwopozé on kont",
    classesInvite: "É si pwochen kont-la té ka sòti an klas a-zòt\u00a0?",
    soon: "Talè",
    soonText: "Ribrik-lasa ka vin talè. Annatandan, sé kont-la ja la.",
    home: "Lakèy",
    notFound: "Nou pa touvé paj-la",
    notFoundText: "Adrès-lasa pa ka mennen asi pon paj a sit-la. Sé kont-la, yo, toujou la.",
  },
  en: {
    skip: "Skip to content",
    mainNav: "Main navigation",
    siteNav: "Site navigation",
    language: "Language",
    openMenu: "Open the menu",
    closeMenu: "Close the menu",
    lede: "Tales from Guadeloupe to read in Kréyòl, French, English and Spanish.",
    promise: "Tales that come to life",
    intro: `${BRAND_NAME} brings together tales from Guadeloupe to read in Kréyòl, French, English and Spanish, for children, their families and schools.`,
    animated:
      "Here, every book opens onto a moving world. The scenery comes alive, the characters move, and the scene changes from page to page.",
    how: "How do you read a tale?",
    steps: [
      { title: "Choose a book", text: "Touch its cover: it opens." },
      {
        title: "Turn the pages",
        text: "Use the buttons. On a phone, you can also swipe.",
      },
      { title: "Change language", text: "Whenever you like, even in the middle of the story." },
    ],
    free: "It is free, with no account and no app to install, on a computer, tablet or phone.",
    latest: ["Coming soon", "The latest tale", "The two latest tales", "The three latest tales"],
    allTales: "See the whole library",
    licence: "Licence",
    deed: "deed.en",
    newTab: "(opens in a new tab)",
    footerNav: "Site sections",
    taleDetails: "See the details",
    search: "Search for a tale",
    searchWord: "Search for a word",
    words: "Words",
    proverbs: "Proverbs",
    allWords: "See all the words",
    noWord: "No word matches this search.",
    proverbsSoon: "The proverbs are coming soon.",
    proverbLiteral: "Word for word",
    proverbMoral: "Moral",
    readingLanguage: "Reading language",
    readTale: "Read the tale",
    madeWithAi: "This tale was generated with artificial intelligence (AI).",
    original: "Original creation",
    pages: "pages",
    otherTales: "The other tales",
    noResult: "No tale matches this search.",
    nextKicker: "What if it came from your class?",
    nextTitle: "The next tale",
    nextText: "A story waiting to be invented. Tell us yours.",
    propose: "Propose a tale",
    classesInvite: "What if the next tale came from your class?",
    soon: "Coming soon",
    soonText: "This section is on its way. In the meantime, the tales are already here.",
    home: "Home",
    notFound: "Page not found",
    notFoundText: "This address does not lead to any page of the site. The tales are still here.",
  },
  es: {
    skip: "Ir al contenido",
    mainNav: "Navegación principal",
    siteNav: "Navegación del sitio",
    language: "Idioma",
    openMenu: "Abrir el menú",
    closeMenu: "Cerrar el menú",
    lede: "Cuentos de Guadalupe para leer en kréyòl, en francés, en inglés y en español.",
    promise: "Cuentos que cobran vida",
    intro: `${BRAND_NAME} reúne cuentos de Guadalupe para leer en kréyòl, en francés, en inglés y en español, para los niños, sus familias y las clases.`,
    animated:
      "Aquí, cada libro se abre a un mundo animado. El paisaje cobra vida, los personajes se mueven y la escena cambia con cada página.",
    how: "¿Cómo se lee un cuento?",
    steps: [
      { title: "Elija un libro", text: "Toque su portada: se abre." },
      {
        title: "Pase las páginas",
        text: "Use los botones. En el teléfono, también puede deslizar el dedo.",
      },
      {
        title: "Cambie de idioma",
        text: "Cuando quiera, incluso en mitad de la historia.",
      },
    ],
    free: "Es gratis, sin cuenta ni aplicación que instalar, en ordenador, tableta o teléfono.",
    latest: [
      "Próximamente",
      "El último cuento",
      "Los dos últimos cuentos",
      "Los tres últimos cuentos",
    ],
    allTales: "Ver toda la biblioteca",
    licence: "Licencia",
    deed: "deed.es",
    newTab: "(se abre en una pestaña nueva)",
    footerNav: "Secciones del sitio",
    taleDetails: "Ver los detalles",
    search: "Buscar un cuento",
    searchWord: "Buscar una palabra",
    words: "Palabras",
    proverbs: "Proverbios",
    allWords: "Ver todas las palabras",
    noWord: "Ninguna palabra coincide con esta búsqueda.",
    proverbsSoon: "Los proverbios llegarán pronto.",
    proverbLiteral: "Palabra por palabra",
    proverbMoral: "Moraleja",
    readingLanguage: "Idioma de lectura",
    readTale: "Leer el cuento",
    madeWithAi: "Este cuento se ha generado con inteligencia artificial (IA).",
    original: "Creación original",
    pages: "páginas",
    otherTales: "Los otros cuentos",
    noResult: "Ningún cuento coincide con esta búsqueda.",
    nextKicker: "¿Y si viniera de su clase?",
    nextTitle: "El próximo cuento",
    nextText: "Una historia por inventar. Propóngala.",
    propose: "Proponer un cuento",
    classesInvite: "¿Y si el próximo cuento viniera de su clase?",
    soon: "Próximamente",
    soonText: "Esta sección está en preparación. Mientras tanto, los cuentos ya están aquí.",
    home: "Inicio",
    notFound: "Página no encontrada",
    notFoundText: "Esta dirección no lleva a ninguna página del sitio. Los cuentos siguen aquí.",
  },
};
