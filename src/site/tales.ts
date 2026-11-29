import type { BookManifest, Lang } from "@app/contract";
import { registry } from "@app/registry";
import { isInvitation, treeSlots } from "@tree/invitation";

/** A tale as the site pages list it. */
export interface Tale {
  id: string;
  /** Number shown to the reader, from 1, in the tree's order. */
  number: number;
  title: string;
  /** Language of the title. */
  lang: Lang;
  /** "Kréyòl · Français", or one French label. */
  theme: string;
  /** The tale's existing subtitle on its tree card; searched, not shown. */
  sub: string;
  /** One sentence that makes one want to read it; absent until the owner writes it. */
  hook?: string;
  /** Colour of the library thumbnail. */
  tint: string;
}

/** The "story still to invent" entry closing every tale list. */
export interface NextTale {
  id: string;
  title: string;
  theme: string;
}

export interface TaleList {
  tales: Tale[];
  next: NextTale;
}

const TINTS = ["#9CC3D5", "#E7AFB3", "#A9C77E"];

/**
 * The tale list of the site pages, from the same slots the tree's "Sé kont-la" bar shows
 * (`treeSlots`): the published books in order, then the invitation.
 */
export function taleList(books: readonly BookManifest[]): TaleList {
  const slots = treeSlots(books);
  const invitation = slots.find(isInvitation);
  if (!invitation) throw new Error("the tree slots end with the invitation");
  const tales = slots
    .filter((slot) => !isInvitation(slot))
    .map((book, index) => ({
      id: book.id,
      number: index + 1,
      title: book.card.title,
      lang: book.card.lang ?? "gcf",
      theme: book.card.theme,
      sub: book.card.sub,
      ...(book.card.hook ? { hook: book.card.hook } : {}),
      tint: TINTS[index % TINTS.length],
    }));
  return {
    tales,
    next: { id: invitation.id, title: invitation.card.title, theme: invitation.card.theme },
  };
}

/** The site's tales: the registry's books, the one source shared with the tree. */
export const TALES: TaleList = taleList(registry.books);
