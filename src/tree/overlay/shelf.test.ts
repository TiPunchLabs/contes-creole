// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import type { BookManifest } from "@app/contract";
import { createShelf } from "./shelf";

const book = (id: string, title: string): BookManifest => ({
  id,
  order: 1,
  ready: true,
  card: { title, sub: "Dlo · L'eau", theme: "Kont pou lékòl" },
});
const BOOKS = [book("a", "Ti Kannot"), book("b", "Mila")];

describe("createShelf", () => {
  /** Mounts the list in a fresh container, with spied handlers. */
  function mount() {
    const parent = document.createElement("div");
    document.body.replaceChildren(parent);
    const handlers = { onFocus: vi.fn(), onBlur: vi.fn(), onEnter: vi.fn() };
    const shelf = createShelf(parent, BOOKS, "Antré adan kont-la", handlers);
    const buttons = [...parent.querySelectorAll<HTMLButtonElement>("button")];
    return { parent, shelf, buttons, handlers };
  }

  it("is a list of the tales that is read and focusable, not shown", () => {
    const { parent, buttons } = mount();
    const nav = parent.querySelector("nav");
    expect(nav?.classList.contains("tree-sr")).toBe(true);
    expect(nav?.getAttribute("aria-label")).toBe("Les contes de l'arbre");
    expect(buttons.map((b) => b.textContent)).toEqual([
      "Ti Kannot — Antré adan kont-la",
      "Mila — Antré adan kont-la",
    ]);
    expect(buttons.every((b) => b.tabIndex === 0 && !b.hidden)).toBe(true);
  });

  it("gives each title its language, Kréyòl unless the tale says otherwise", () => {
    const parent = document.createElement("div");
    const french = { ...book("b", "Mila"), card: { ...book("b", "Mila").card, lang: "fr" } };
    createShelf(parent, [book("a", "Ti Kannot"), french as BookManifest], "Antré", {
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onEnter: vi.fn(),
    });
    const titles = [...parent.querySelectorAll("button > span:first-child")];
    expect(titles.map((t) => t.getAttribute("lang"))).toEqual(["gcf", "fr"]);
  });

  it("turns the tree to a tale when its entry takes the focus, and enters it on a press", () => {
    const { buttons, handlers } = mount();
    buttons[1].focus();
    expect(handlers.onFocus).toHaveBeenCalledWith(1);
    buttons[1].click();
    expect(handlers.onEnter).toHaveBeenCalledWith(1);
    buttons[1].blur();
    expect(handlers.onBlur).toHaveBeenCalled();
  });

  it("marks the entry of the tale the view rests on", () => {
    const { shelf, buttons } = mount();
    shelf.setNear(1);
    expect(buttons.map((b) => b.getAttribute("aria-current"))).toEqual(["false", "true"]);
    shelf.setNear(-1);
    expect(buttons.map((b) => b.getAttribute("aria-current"))).toEqual(["false", "false"]);
  });

  it("writes titles as text, never as markup", () => {
    const parent = document.createElement("div");
    createShelf(parent, [book("x", "<img src=x onerror=alert(1)>")], "Antré", {
      onFocus: vi.fn(),
      onBlur: vi.fn(),
      onEnter: vi.fn(),
    });
    expect(parent.querySelector("img")).toBeNull();
  });

  it("removes itself on dispose", () => {
    const { parent, shelf } = mount();
    shelf.dispose();
    expect(parent.querySelector("nav")).toBeNull();
  });
});
