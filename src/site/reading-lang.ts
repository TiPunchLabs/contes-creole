import type { ReadingLang } from "@app/languages";

/** sessionStorage key of the language the last tale was read in. */
export const READING_KEY = "pyebwa:lecture";
const KEPT: readonly ReadingLang[] = ["gcf", "bi", "fr", "en"];

/** Keeps the language a tale is read in: the next one opens in it, for this visit. */
export function keepReading(lang: ReadingLang): void {
  try {
    sessionStorage.setItem(READING_KEY, lang);
  } catch {
    // Private mode or blocked storage: the next tale opens in the site's language.
  }
}

/** The language of the last reading of this visit; null when there is none. */
export function keptReading(): ReadingLang | null {
  try {
    const value = sessionStorage.getItem(READING_KEY);
    return KEPT.find((lang) => lang === value) ?? null;
  } catch {
    return null;
  }
}

/** Follows the site's language again. */
export function forgetReading(): void {
  try {
    sessionStorage.removeItem(READING_KEY);
  } catch {
    // Nothing was kept.
  }
}
