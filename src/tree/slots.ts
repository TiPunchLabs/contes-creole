import type { BookManifest } from "@app/contract";

/** Query parameter naming the slot the tree opens on: `/arbre/?conte=<id>`. */
export const TALE_PARAM = "conte";

/** Index of the slot a URL's query asks for, or -1 when it names none. */
export function askedSlot(slots: readonly BookManifest[], search: string): number {
  const id = new URLSearchParams(search).get(TALE_PARAM);
  return id ? slots.findIndex((slot) => slot.id === id) : -1;
}

/**
 * The slots the tree shows: the published books, in order. Pending books stay in the repo but are
 * not shown.
 */
export function treeSlots(books: readonly BookManifest[]): BookManifest[] {
  return books.filter((book) => book.ready);
}
