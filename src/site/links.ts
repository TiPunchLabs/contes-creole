import type { ReadingLang } from "@app/languages";
import { LIBRARY_ROUTE, READER_ROUTE } from "./sections";

/** The site of TiPunchLabs, which presents the tales. */
export const CREDIT_URL = "https://xgueret.tipunchlabs.fr/";
/** The owner's existing contact form, on the TiPunchLabs site. */
export const CONTACT_URL = `${CREDIT_URL}#tp-contact`;
/** The licence of the whole project, CC BY-NC 4.0 (LICENSE); `deed.fr` after it is its French summary. */
export const LICENCE_URL = "https://creativecommons.org/licenses/by-nc/4.0/";

/** Query parameters of a reading link: the tale, and the language it opens in. */
export const TALE_PARAM = "conte";
export const READ_PARAM = "lire";
/** Set on the library's address when a link named a tale that is not there. */
export const MISSING_PARAM = "introuvable";

const READING: readonly ReadingLang[] = ["gcf", "bi", "fr", "en"];

/** Link that opens a tale at its first page, in `read`. */
export function readHref(taleId: string, read: ReadingLang): string {
  return `${READER_ROUTE}?${new URLSearchParams({ [TALE_PARAM]: taleId, [READ_PARAM]: read })}`;
}

/**
 * The tale a reading link asks for and its language; null when it names no tale. A link without a
 * language, or with an unknown one, opens in Kréyòl, as the tales always have.
 */
export function readRequest(search: string): { taleId: string; lang: ReadingLang } | null {
  const query = new URLSearchParams(search);
  const taleId = query.get(TALE_PARAM);
  if (!taleId) return null;
  const asked = query.get(READ_PARAM);
  return { taleId, lang: READING.find((lang) => lang === asked) ?? "gcf" };
}

/** `search` asking for `lang`, its other parameters kept: a reload keeps the reader's choice. */
export function withLang(search: string, lang: ReadingLang): string {
  const query = new URLSearchParams(search);
  query.set(READ_PARAM, lang);
  return `?${query}`;
}

/**
 * Where a link made for the former 3D tree leads now: the reader when it names a tale, the library
 * otherwise. Every parameter and the fragment are kept.
 */
export function oldTreeTarget(search: string, hash = ""): string {
  const route = readRequest(search) ? READER_ROUTE : LIBRARY_ROUTE;
  return `${route}${search}${hash}`;
}

/** The tale a reading link leads to; undefined for any other address. */
export const taleOf = (href: string): string | undefined =>
  readRequest(href.slice(href.indexOf("?") + 1 || href.length))?.taleId;
