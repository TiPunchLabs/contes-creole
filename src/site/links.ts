import { TALE_PARAM } from "@tree/slots";
import { TREE_ROUTE, type SiteLang } from "./sections";

/** The owner's existing contact form, on the TiPunchLabs site. */
/** The site of TiPunchLabs, which presents the tales. */
export const CREDIT_URL = "https://xgueret.tipunchlabs.fr/";
export const CONTACT_URL = `${CREDIT_URL}#tp-contact`;
/** The licence of the whole project, CC BY-NC 4.0 (LICENSE); `deed.fr` after it is its French summary. */
export const LICENCE_URL = "https://creativecommons.org/licenses/by-nc/4.0/";

/** Query parameter asking the tree page to open the tale, with the reading language as value. */
export const READ_PARAM = "lire";

/**
 * Link to the tree: plain, resting on a tale's card (`taleId`), or opening that tale to read it
 * in `read` (the tree dives into the book as a press on its card would).
 */
export function treeHref(taleId?: string, read?: SiteLang): string {
  if (!taleId) return TREE_ROUTE;
  const query = new URLSearchParams({ [TALE_PARAM]: taleId });
  if (read) query.set(READ_PARAM, read);
  return `${TREE_ROUTE}?${query}`;
}

/** The tale a tree-page URL asks to open and its reading language; null for any other URL. */
export function readRequest(search: string): { taleId: string; lang: SiteLang } | null {
  const query = new URLSearchParams(search);
  const taleId = query.get(TALE_PARAM);
  const lang = query.get(READ_PARAM);
  if (!taleId || lang === null) return null;
  return { taleId, lang: lang === "fr" ? "fr" : "gcf" };
}

/** `search` without the reading request, so a reload rests on the card instead of diving again. */
export function withoutRead(search: string): string {
  const query = new URLSearchParams(search);
  query.delete(READ_PARAM);
  const rest = query.toString();
  return rest ? `?${rest}` : "";
}

/**
 * The tale a tree link rests on: its id, null for the plain link, undefined for a link that asks
 * for more (to read a tale), which the tree page itself answers.
 */
export function taleOf(search: string): string | null | undefined {
  const query = new URLSearchParams(search);
  if ([...query.keys()].some((key) => key !== TALE_PARAM)) return undefined;
  return query.get(TALE_PARAM);
}
