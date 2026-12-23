/**
 * The publishing house's name as it signs every page, its titles and its shared links. This is the
 * only place to correct its spelling: addresses, storage keys, the licence's attribution line and
 * the texts of the pages do not depend on it.
 */
export const BRAND = { name: "Pyébbwa a Konesans", suffix: "Édition" } as const;

/** The full name, on one line. */
export const BRAND_NAME = `${BRAND.name} ${BRAND.suffix}`;

/** The way back from a tale, in the reading language (the site's own names for the library). */
export const libraryLabel = (lang: string): string =>
  lang === "fr" ? "Bibliothèque" : "Bibliyotèk";
