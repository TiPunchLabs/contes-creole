import {
  LANGS,
  type BookManifest,
  type CoverDesign,
  type Lang,
  type OpeningPicture,
} from "@app/contract";
import { publishedBooks, registry } from "@app/registry";
import type { SiteLang } from "./sections";

/** A title and the language it is written in. */
export interface TaleTitle {
  text: string;
  lang: Lang;
}

/** A tale as the site pages list it. */
export interface Tale {
  id: string;
  /** Number shown to the reader, from 1, in editorial order. */
  number: number;
  /** Its title for each language of the site; the original one where it has no other. */
  titles: Record<SiteLang, TaleTitle>;
  /** Its theme for each language of the site. */
  themes: Record<SiteLang, string>;
  /** Searched, not shown. */
  sub: string;
  /** One sentence that makes one want to read it, where the owner has written it. */
  hooks?: Partial<Record<SiteLang, string>>;
  /** An original creation, not generated with AI: shown with its flag. */
  original?: boolean;
  cover: CoverDesign;
  opening?: OpeningPicture;
}

/** The binding of a book that has no cover of its own yet: plain cloth, its title in ink. */
export const PLAIN_COVER: CoverDesign = {
  cloth: "#e8dccb",
  ink: "#17432f",
  lettering: "serif",
  title: { left: 12, top: 14, width: 78, size: 11 },
};

/** How many tales the home page puts forward. */
export const LATEST_COUNT = 3;

/** What `value` gives for each language of the site. */
const each = <T>(value: (lang: SiteLang) => T): Record<SiteLang, T> =>
  Object.fromEntries(LANGS.map((lang) => [lang, value(lang)])) as Record<SiteLang, T>;

/** The published books in editorial order (`BookManifest.order`, unique): the one source of every list. */
export function taleList(books: readonly BookManifest[]): Tale[] {
  return publishedBooks(books).map((book, index) => {
    const { title, titles, lang = "gcf", theme, themes, sub, hooks, original } = book.card;
    const titleIn = (wanted: SiteLang): TaleTitle => {
      const own = titles?.[wanted];
      return own ? { text: own, lang: wanted } : { text: title, lang };
    };
    return {
      id: book.id,
      number: index + 1,
      titles: each(titleIn),
      themes: each((wanted) => themes?.[wanted] ?? theme),
      sub,
      ...(hooks ? { hooks } : {}),
      ...(original ? { original } : {}),
      cover: book.cover ?? PLAIN_COVER,
      ...(book.opening ? { opening: book.opening } : {}),
    };
  });
}

/**
 * The tales the home page puts forward: the last published ones, i.e. the end of the editorial
 * order (no publication date is recorded, `order` stands for it), the newest first.
 */
export const latestTales = (tales: readonly Tale[]): Tale[] => tales.slice(-LATEST_COUNT).reverse();

/** The site's tales. */
export const TALES: readonly Tale[] = taleList(registry.books);
