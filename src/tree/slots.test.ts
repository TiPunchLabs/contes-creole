import { describe, expect, it } from "vitest";
import type { BookManifest } from "@app/contract";
import { askedSlot, treeSlots } from "./slots";

const book = (id: string, ready: boolean): BookManifest => ({
  id,
  order: 1,
  ready,
  card: { title: id, sub: "", theme: "" },
});

describe("treeSlots", () => {
  it("keeps the published books in order, and nothing else", () => {
    const a = book("a", true);
    const b = book("b", true);
    expect(treeSlots([a, book("zanba", false), b])).toEqual([a, b]);
  });

  it("leaves the books it is given untouched", () => {
    const books = [book("a", true), book("b", false)];
    treeSlots(books);
    expect(books.map((b) => b.id)).toEqual(["a", "b"]);
  });
});

describe("askedSlot", () => {
  const slots = treeSlots([book("a", true), book("b", true)]);

  it("finds the slot a link names", () => {
    expect(askedSlot(slots, "?conte=b")).toBe(1);
    expect(askedSlot(slots, "?lite=1&conte=a")).toBe(0);
  });

  it("names none for an unknown tale, the old invitation included, or no query", () => {
    expect(askedSlot(slots, "?conte=invitation")).toBe(-1);
    expect(askedSlot(slots, "?conte=zanba")).toBe(-1);
    expect(askedSlot(slots, "")).toBe(-1);
  });
});
