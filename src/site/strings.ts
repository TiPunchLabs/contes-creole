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
  sectionsTitle: string;
  footerNav: string;
  featuredTitle: string;
  featuredText: string;
  taleNumber: string;
  readInCreole: string;
  readInFrench: string;
  seeInTree: string;
  hookMissing: string;
  section: string;
  libraryLede: string;
  search: string;
  searchHint: string;
  readingLanguage: string;
  readTale: string;
  inTree: string;
  noResult: string;
  nextKicker: string;
  nextTitle: string;
  nextText: string;
  propose: string;
  strollTitle: string;
  strollText: string;
  soon: string;
  soonText: string;
  aboutMissing: string;
  classesLink: string;
  home: string;
  listView: string;
  growHere: string;
}

/** The language switch's own labels: each language names itself. */
export const LANG_LABELS: Record<SiteLang, string> = { gcf: "Kréyòl", fr: "Français" };

/** Shown where the owner's text is still to come; the brackets mark it as a placeholder. */
const HOOK_MISSING = "[Phrase d'accroche à fournir]";
const ABOUT_MISSING = "[Texte de présentation du projet à fournir]";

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
    sectionsTitle: "Par où voulez-vous entrer ?",
    footerNav: "Rubriques du site",
    featuredTitle: "Un conte pour commencer",
    featuredText: "Pas envie de choisir ? Voici le premier conte de l'arbre.",
    taleNumber: "Conte n°",
    readInCreole: "Lire en kréyòl",
    readInFrench: "Lire en français",
    seeInTree: "Le voir dans l'arbre",
    hookMissing: HOOK_MISSING,
    section: "Rubrique",
    libraryLede:
      "Tous les contes, à lire en kréyòl ou en français. Chacun a aussi sa feuille dans l'arbre.",
    search: "Chercher un conte",
    searchHint: "Titre, personnage, thème…",
    readingLanguage: "Langue de lecture",
    readTale: "Lire le conte",
    inTree: "Dans l'arbre",
    noResult: "Aucun conte ne correspond à cette recherche.",
    nextKicker: "Et s'il venait de votre classe ?",
    nextTitle: "Le prochain conte",
    nextText: "Histoire à inventer. Proposez-la : elle deviendra une nouvelle feuille de l'arbre.",
    propose: "Proposer un conte",
    strollTitle: "Envie de vous promener plutôt ?",
    strollText: "Les mêmes contes, accrochés aux branches du flamboyant en 3D.",
    soon: "Bientôt",
    soonText: "Cette rubrique est en préparation. En attendant, les contes sont déjà là.",
    aboutMissing: ABOUT_MISSING,
    classesLink: "Les contes des classes : comment participer",
    home: "Accueil",
    listView: "Voir en liste",
    growHere: "Une nouvelle rubrique ? Elle pousse ici, comme une branche de plus.",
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
    sectionsTitle: "Pa ki koté zòt vlé antré ?",
    footerNav: "Ribrik a sit-la",
    featuredTitle: "On kont pou koumansé",
    featuredText: "Ou pa anvi chwazi ? Mi prèmyé kont a pyébwa-la.",
    taleNumber: "Kont n°",
    readInCreole: "Li an kréyòl",
    readInFrench: "Li an fransé",
    seeInTree: "Vwè-y adan pyébwa-la",
    hookMissing: HOOK_MISSING,
    section: "Ribrik",
    libraryLede:
      "Tout sé kont-la, pou li an kréyòl oben an fransé. Chak kont ni fèy a-y adan pyébwa-la osi.",
    search: "Chèché on kont",
    searchHint: "Tit, pèsonaj, tèm…",
    readingLanguage: "Lang pou li",
    readTale: "Li kont-la",
    inTree: "Adan pyébwa-la",
    noResult: "Nou pa touvé pon kont.",
    nextKicker: "É si i té ka sòti an klas a-zòt ?",
    nextTitle: "Pwochen kont-la",
    nextText: "On istwa pou envanté. Pwopozé-y : i ké vin on nouvo fèy a pyébwa-la.",
    propose: "Pwopozé on kont",
    strollTitle: "Zòt simyé pwonmné ?",
    strollText: "Menm sé kont-la, pann asi branch a flanbwayan-la an 3D.",
    soon: "Talè",
    soonText: "Ribrik-lasa ka vin talè. Annatandan, sé kont-la ja la.",
    aboutMissing: ABOUT_MISSING,
    classesLink: "Kont a sé klas-la : kijan pou patisipé",
    home: "Lakèy",
    listView: "Vwè an lis",
    growHere: "On nouvo ribrik ? I ka pousé isi, kon on branch anplis.",
  },
};
