import { LANGS, type Lang, type Stories, type Story } from "./contract";

/** Language a tale is read in: one at a time. */
export type ReadingLang = Lang;

/** Each language names itself. */
export const LANG_NAMES: Record<Lang, string> = {
  gcf: "Kréyòl",
  fr: "Français",
  en: "English",
  es: "Español",
};

/** What stands for a name in the switch of a narrow screen. */
export const LANG_CODES: Record<Lang, string> = { gcf: "KR", fr: "FR", en: "EN", es: "ES" };

/** Languages a tale is written in, in the order of the switch. */
export const readingLangs = (stories: Stories): ReadingLang[] =>
  LANGS.filter((lang) => stories[lang]);

/** The tale in `lang`; in Kréyòl, which every tale has, when that translation is missing. */
export const storyFor = (stories: Stories, lang: ReadingLang): Story =>
  stories[lang] ?? stories.gcf;
