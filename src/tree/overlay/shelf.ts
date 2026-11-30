import type { BookManifest } from "@app/contract";

/**
 * "Sé kont-la": every tale of the tree as a list that is read and reached by keyboard, not shown
 * (the owner removed the bar from the 3D view). Focusing an entry turns the tree to that tale's
 * card (`onFocus`, then `onBlur`), which is what a sighted keyboard user sees; pressing it enters
 * the book (`onEnter`). `enterLabel` (Kréyòl) ends each entry's name.
 */
export function createShelf(
  parent: HTMLElement,
  books: BookManifest[],
  enterLabel: string,
  handlers: { onFocus(index: number): void; onBlur(): void; onEnter(index: number): void },
): { setNear(index: number): void; dispose(): void } {
  const nav = document.createElement("nav");
  nav.className = "tree-shelf tree-sr";
  nav.setAttribute("aria-label", "Les contes de l'arbre");
  nav.lang = "fr";

  const buttons = books.map((book, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tree-shelf-book";
    const title = document.createElement("span");
    title.lang = book.card.lang ?? "gcf";
    title.textContent = book.card.title;
    const action = document.createElement("span");
    action.lang = "gcf";
    action.textContent = enterLabel;
    button.append(title, " — ", action);
    button.addEventListener("focus", () => handlers.onFocus(i));
    button.addEventListener("blur", () => handlers.onBlur());
    button.addEventListener("click", () => handlers.onEnter(i));
    nav.append(button);
    return button;
  });

  const setNear = (index: number): void => {
    buttons.forEach((button, i) => {
      const current = i === index;
      button.setAttribute("aria-current", current ? "true" : "false");
      button.classList.toggle("is-near", current);
    });
  };
  setNear(-1);
  parent.append(nav);

  return {
    setNear,
    dispose() {
      nav.remove();
    },
  };
}
