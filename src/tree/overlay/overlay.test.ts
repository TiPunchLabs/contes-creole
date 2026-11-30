// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BookManifest } from "@app/contract";
import { cardBox, createTreeOverlay, tellerBox } from "./overlay";

const mila: BookManifest = {
  id: "mila",
  order: 4,
  ready: true,
  card: { title: "Mila et le lambi qui avait perdu son chant", sub: "", theme: "", lang: "fr" },
};

/** Mounts the overlay with spied handlers. */
function mount(swipe = false) {
  const container = document.createElement("div");
  document.body.append(container);
  const handlers = {
    swipe,
    onEnter: vi.fn(),
    onShelfFocus: vi.fn(),
    onCardFocus: vi.fn(),
    onTeller: vi.fn(),
    onTellerFocus: vi.fn(),
  };
  const overlay = createTreeOverlay(container, [mila], handlers);
  return { container, handlers, overlay };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("cardBox and tellerBox", () => {
  it("covers the 1.5 × 2.1 card around its projected centre", () => {
    // 1.25 units = 125 px: one unit is 100 px
    expect(cardBox({ x: 500, y: 525, cy: 400 })).toEqual({
      left: 425,
      top: 295,
      width: 150,
      height: 210,
    });
  });

  it("covers the storyteller from head to feet", () => {
    expect(tellerBox({ x: 300, top: 400, bottom: 600 })).toEqual({
      left: 240,
      top: 400,
      width: 120,
      height: 200,
    });
  });
});

describe("tree overlay", () => {
  it("has no floating fiche, leader line or duplicated title any more", () => {
    const { container } = mount();
    expect(container.querySelector(".tree-label, .tree-filet, .tree-enter")).toBeNull();
  });

  it("makes the near book a focusable entry point named after its tale", () => {
    const { container, handlers, overlay } = mount();
    overlay.update({ index: 0, x: 500, y: 525, cy: 400, opacity: 1, book: mila }, 0, null);
    const card = container.querySelector<HTMLButtonElement>("button.tree-book");
    expect(card?.hidden).toBe(false);
    expect(card?.textContent).toContain(mila.card.title);
    expect(card?.textContent).toContain("Antré adan kont-la");
    expect(card?.querySelector("[lang=fr]")?.textContent).toBe(mila.card.title);
    expect(card?.style.width).toBe("150px");
    card?.focus();
    expect(handlers.onCardFocus).toHaveBeenLastCalledWith(true);
    card?.click();
    expect(handlers.onEnter).toHaveBeenCalledWith("mila");
  });

  it("keeps the page's heading for screen readers, without the intro block or its hint", () => {
    const { container } = mount();
    const heading = container.querySelector("h1");
    expect(heading?.textContent).toBe("Pyébwa a Konesans");
    expect(heading?.classList.contains("tree-sr")).toBe(true);
    expect(container.querySelector("[class*=tree-intro]")).toBeNull();
    expect(container.textContent).not.toContain("Chak fèy sé on kont");
  });

  it("has no invitation link: no way to the old classes page", () => {
    const { container } = mount();
    expect(container.querySelector("a")).toBeNull();
  });

  it("hides the card's entry point when no card is near", () => {
    const { container, overlay } = mount();
    overlay.update(null, -1, null);
    expect(container.querySelector<HTMLButtonElement>("button.tree-book")?.hidden).toBe(true);
  });

  it("gives the storyteller a named entry point while he is on screen", () => {
    const { container, handlers, overlay } = mount();
    overlay.setTeller("Cliquez ici pour accéder à un conte au hasard.", true);
    overlay.update(null, -1, { x: 300, top: 400, bottom: 600 });
    const teller = container.querySelector<HTMLButtonElement>(".tree-teller");
    expect(teller?.hidden).toBe(false);
    expect(teller?.textContent).toBe("Cliquez ici pour accéder à un conte au hasard.");
    expect(teller?.getAttribute("aria-disabled")).toBe("false");
    teller?.click();
    expect(handlers.onTeller).toHaveBeenCalledTimes(1);
    overlay.update(null, -1, null);
    expect(teller?.hidden).toBe(true);
  });
});

describe("the tales' list", () => {
  it("is read and reached by keyboard, not shown: no bar of tales over the scene", () => {
    const { container } = mount();
    const list = container.querySelector(".tree-shelf");
    expect(list?.classList.contains("tree-sr")).toBe(true);
    expect(list?.querySelectorAll("button")).toHaveLength(1);
  });

  it("turns the tree to a tale on focus, lights its card, and enters it on a press", () => {
    const { container, handlers } = mount();
    const entry = container.querySelector<HTMLButtonElement>(".tree-shelf button")!;
    entry.focus();
    expect(handlers.onShelfFocus).toHaveBeenCalledWith(0);
    expect(handlers.onCardFocus).toHaveBeenCalledWith(true);
    entry.click();
    expect(handlers.onEnter).toHaveBeenCalledWith("mila");
    entry.blur();
    expect(handlers.onCardFocus).toHaveBeenLastCalledWith(false);
  });
});

describe("smartphone HUD", () => {
  it("marks the HUD of smartphones, by its class", () => {
    expect(mount(true).container.querySelector(".tree-overlay.is-phone")).not.toBeNull();
    expect(mount().container.querySelector(".tree-overlay.is-phone")).toBeNull();
  });

  it("draws no bar of the turn round the tree", () => {
    const { container } = mount();
    expect(container.querySelector(".tree-climb, .tree-climb-thumb")).toBeNull();
  });
});
