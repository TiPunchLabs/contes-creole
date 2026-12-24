import { BRAND_NAME } from "@shared/brand";
import type { SiteLang } from "./sections";

/** Interface texts of the site pages, in the two languages of the site. */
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
}

/** The language switch's own labels: each language names itself. */
export const LANG_LABELS: Record<SiteLang, string> = { gcf: "Kréyòl", fr: "Français" };

export const STRINGS: Record<SiteLang, Strings> = {
  fr: {
    skip: "Aller au contenu",
    mainNav: "Navigation principale",
    siteNav: "Navigation du site",
    language: "Langue",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    lede: "Des contes de Guadeloupe à lire en kréyòl et en français.",
    promise: "Des contes qui s'animent",
    intro: `${BRAND_NAME} réunit des contes de Guadeloupe à lire en kréyòl et en français, pour les enfants, leurs familles et les classes.`,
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
  },
  gcf: {
    skip: "Alé an kontni-la",
    mainNav: "Meni prensipal",
    siteNav: "Meni a sit-la",
    language: "Lang",
    openMenu: "Ouvè meni-la",
    closeMenu: "Fèmé meni-la",
    lede: "Kont Gwadloup pou li an kréyòl é an fransé.",
    promise: "Kont ka boujé",
    intro: `${BRAND_NAME} ka prézanté kont Gwadloup pou li an kréyòl é an fransé, pou timoun, fanmi a-yo é klas.`,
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
  },
};
