import { BRAND } from "@shared/brand";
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
  /** What the project is, in one sentence, on the home. */
  intro: string;
  /** The home page's heading for one, two or three tales, and for none yet. */
  latest: readonly [none: string, one: string, two: string, three: string];
  allTales: string;
  licence: string;
  footerNav: string;
  taleNumber: string;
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
  noResult: string;
  nextKicker: string;
  nextTitle: string;
  nextText: string;
  propose: string;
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
    intro: `${BRAND.name} réunit des contes de Guadeloupe à lire en kréyòl et en français, pour les enfants, leurs familles et les classes.`,
    latest: [
      "Bientôt",
      "Le dernier conte",
      "Les deux derniers contes",
      "Les trois derniers contes",
    ],
    allTales: "Voir toute la bibliothèque",
    licence: "Licence",
    footerNav: "Rubriques du site",
    taleNumber: "Conte n°",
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
    noResult: "Aucun conte ne correspond à cette recherche.",
    nextKicker: "Et s'il venait de votre classe ?",
    nextTitle: "Le prochain conte",
    nextText: "Histoire à inventer. Proposez-la.",
    propose: "Proposer un conte",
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
    intro: "Kont Gwadloup pou li an kréyòl é an fransé.",
    latest: ["Talè", "Dènyé kont-la", "Sé dé dènyé kont-la", "Sé twa dènyé kont-la"],
    allTales: "Vwè tout bibliyotèk-la",
    licence: "Lisans",
    footerNav: "Ribrik a sit-la",
    taleNumber: "Kont n°",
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
    noResult: "Nou pa touvé pon kont.",
    nextKicker: "É si i té ka sòti an klas a-zòt ?",
    nextTitle: "Pwochen kont-la",
    nextText: "On istwa pou envanté. Pwopozé-y.",
    propose: "Pwopozé on kont",
    soon: "Talè",
    soonText: "Ribrik-lasa ka vin talè. Annatandan, sé kont-la ja la.",
    home: "Lakèy",
  },
};
