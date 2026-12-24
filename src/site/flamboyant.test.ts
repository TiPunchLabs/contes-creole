// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mountPage, page } from "./layout";
import { homeView } from "./pages/home";

let root: HTMLElement;
let appear: () => void;
const animate = vi.fn(() => ({ finished: Promise.resolve() }));
const petals = (where: string): number => root.querySelectorAll(`${where} .petales i`).length;

/** A browser where things move, unless `reduced`; `appear` brings the footer into sight. */
function browser(reduced: boolean): void {
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(seen: (entries: { isIntersecting: boolean }[]) => void) {
        appear = () => seen([{ isIntersecting: true }]);
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
  Element.prototype.animate = animate as unknown as Element["animate"];
}

beforeEach(() => {
  animate.mockClear();
  document.body.innerHTML = '<div id="page"></div>';
  root = document.querySelector("#page")!;
});

describe("the tree in flower", () => {
  it("draws its flowers in the page itself, said to no one", () => {
    root.innerHTML = page({ lang: "fr" }, "proverbes", "", "");
    const drawings = [...root.querySelectorAll(".fleurs")];
    expect(drawings).toHaveLength(2);
    for (const drawing of drawings) expect(drawing.getAttribute("aria-hidden")).toBe("true");
    expect(root.querySelectorAll("#fleur")).toHaveLength(1);
  });

  it("blows the header's petals on arriving at the home, then clears them", async () => {
    browser(false);
    mountPage(root, (chrome) => homeView(chrome));
    expect(animate).toHaveBeenCalled();
    expect(root.querySelector("[data-arrivee]")).toBeNull();
    await vi.waitFor(() => expect(petals(".site-head")).toBe(0));
  });

  it("keeps the header still on the other pages until the mouse comes to the signature", () => {
    browser(false);
    mountPage(root, (chrome) => page(chrome, "proverbes", "", ""));
    expect(animate).not.toHaveBeenCalled();
    const enter = new Event("pointerenter");
    Object.assign(enter, { pointerType: "mouse" });
    root.querySelector(".signature")!.dispatchEvent(enter);
    expect(animate).toHaveBeenCalled();
  });

  it("lets the footer's petals fall once, and finds them on the ground when drawn again", () => {
    browser(false);
    const mounted = mountPage(root, (chrome) => page(chrome, "proverbes", "", ""));
    expect(petals(".site-footer")).toBe(0);
    appear();
    expect(petals(".site-footer")).toBeGreaterThan(0);
    const lying = root.querySelector(".petales")!.innerHTML;
    animate.mockClear();
    mounted.render();
    expect(root.querySelector(".petales")!.innerHTML).toBe(lying);
    expect(petals(".site-footer")).toBeGreaterThan(0);
    expect(root.querySelector(".footer-tree")!.hasAttribute("data-fleuri")).toBe(true);
    expect(animate).not.toHaveBeenCalled();
  });

  it("shows the still picture to a reader who asked for less motion", () => {
    browser(true);
    mountPage(root, (chrome) => homeView(chrome));
    expect(animate).not.toHaveBeenCalled();
    expect(petals(".site-head")).toBe(0);
    expect(petals(".site-footer")).toBeGreaterThan(0);
  });
});
