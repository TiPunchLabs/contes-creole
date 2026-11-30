import type { SiteLang } from "./sections";

/** Interface texts of the site pages. The motto, "Sé kont-la" and the footer line stay Kréyòl. */
export interface Strings {
  skip: string;
  mainNav: string;
  siteNav: string;
  language: string;
  openMenu: string;
  closeMenu: string;
  lede: string;
  exploreTree: string;
  readATale: string;
  sections: string;
  footerNav: string;
  taleNumber: string;
  libraryLede: string;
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
  inTree: string;
  noResult: string;
  nextKicker: string;
  nextTitle: string;
  nextText: string;
  propose: string;
  strollTitle: string;
  soon: string;
  soonText: string;
  home: string;
  listView: string;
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
    lede: "Des contes de Guadeloupe à lire en kréyòl et en français, accrochés aux branches d'un flamboyant que l'on peut explorer en 3D.",
    exploreTree: "Explorer l'arbre en 3D",
    readATale: "Lire un conte",
    sections: "Rubriques",
    footerNav: "Rubriques du site",
    taleNumber: "Conte n°",
    libraryLede:
      "Tous les contes, à lire en kréyòl ou en français. Chacun a aussi sa feuille dans l'arbre.",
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
    inTree: "Dans l'arbre",
    noResult: "Aucun conte ne correspond à cette recherche.",
    nextKicker: "Et s'il venait de votre classe ?",
    nextTitle: "Le prochain conte",
    nextText: "Histoire à inventer. Proposez-la : elle deviendra une nouvelle feuille de l'arbre.",
    propose: "Proposer un conte",
    strollTitle: "Envie de vous promener plutôt ?",
    soon: "Bientôt",
    soonText: "Cette rubrique est en préparation. En attendant, les contes sont déjà là.",
    home: "Accueil",
    listView: "Voir en liste",
  },
  gcf: {
    skip: "Alé an kontni-la",
    mainNav: "Meni prensipal",
    siteNav: "Meni a sit-la",
    language: "Lang",
    openMenu: "Ouvè meni-la",
    closeMenu: "Fèmé meni-la",
    lede: "Kont Gwadloup pou li an kréyòl é an fransé. Yo pann asi branch a on flanbwayan ou pé dékouvè an 3D.",
    exploreTree: "Dékouvè pyébwa-la an 3D",
    readATale: "Li on kont",
    sections: "Ribrik",
    footerNav: "Ribrik a sit-la",
    taleNumber: "Kont n°",
    libraryLede:
      "Tout sé kont-la, pou li an kréyòl oben an fransé. Chak kont ni fèy a-y adan pyébwa-la osi.",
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
    inTree: "Adan pyébwa-la",
    noResult: "Nou pa touvé pon kont.",
    nextKicker: "É si i té ka sòti an klas a-zòt ?",
    nextTitle: "Pwochen kont-la",
    nextText: "On istwa pou envanté. Pwopozé-y : i ké vin on nouvo fèy a pyébwa-la.",
    propose: "Pwopozé on kont",
    strollTitle: "Zòt simyé pwonmné ?",
    soon: "Talè",
    soonText: "Ribrik-lasa ka vin talè. Annatandan, sé kont-la ja la.",
    home: "Lakèy",
    listView: "Vwè an lis",
  },
};
