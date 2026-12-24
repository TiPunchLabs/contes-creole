/**
 * The publishing house's name as it signs every page, its titles and its shared links. This is the
 * only place to correct its spelling: addresses, storage keys, the licence's attribution line and
 * the texts of the pages do not depend on it.
 */
export const BRAND_NAME = "Pyébwa a Konesans";

/** The way back from a tale, in the reading language (the site's own names for the library). */
export const libraryLabel = (lang: string): string => LIBRARY[lang] ?? LIBRARY.gcf;

const LIBRARY: Record<string, string> = {
  gcf: "Bibliyotèk",
  fr: "Bibliothèque",
  en: "Library",
  es: "Biblioteca",
};
