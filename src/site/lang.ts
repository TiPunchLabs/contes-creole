import { LANGS } from "@app/contract";
import { forgetReading } from "./reading-lang";
import type { SiteLang } from "./sections";

/** localStorage key of the site-wide choice of language. */
export const LANG_KEY = "pyebwa:lang";
export const DEFAULT_LANG: SiteLang = "fr";

const listeners = new Set<(lang: SiteLang) => void>();
let current: SiteLang | null = null;

/** The stored choice, or the default when nothing valid is stored or storage is refused. */
function stored(): SiteLang {
  try {
    const value = localStorage.getItem(LANG_KEY);
    return LANGS.find((lang) => lang === value) ?? DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

/** The site's language; the first call reads the stored choice and sets `<html lang>`. */
export function getLang(): SiteLang {
  if (!current) {
    current = stored();
    document.documentElement.lang = current;
  }
  return current;
}

/** Changes the language everywhere: stored, set on `<html lang>`, and told to every listener. */
export function setLang(lang: SiteLang): void {
  // Choosing the site's language chooses the tales' too.
  forgetReading();
  if (lang === getLang()) return;
  current = lang;
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Private mode or blocked storage: the choice still holds for this page.
  }
  for (const listener of listeners) listener(lang);
}

/**
 * Reads the stored choice again and applies it when it differs: `<html lang>` and every listener.
 * For a page the browser shows again from its back/forward cache after the language was changed
 * on another page.
 */
export function syncLang(): void {
  const lang = stored();
  if (lang === getLang()) return;
  current = lang;
  document.documentElement.lang = lang;
  for (const listener of listeners) listener(lang);
}

/** Calls `listener` on every change; returns the way to stop. */
export function onLang(listener: (lang: SiteLang) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Forgets the language read so far, so the next `getLang` reads storage again (tests). */
export function resetLang(): void {
  current = null;
  listeners.clear();
}
