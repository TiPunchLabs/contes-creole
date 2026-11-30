// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOAD_ERROR, TIMING, startApp, type AppDeps } from "./app";
import type {
  BookHandle,
  BookManifest,
  BookWorld,
  ImmersiveContext,
  ImmersiveHandle,
  ImmersiveWorld,
  Stories,
  TreeContext,
  TreeHandle,
} from "./contract";
import { parseNotes } from "./language/parse";
import { parseStory } from "./story/parse";

const story = (lang: "gcf" | "fr", titles: string[]): string =>
  `---\nlang: ${lang}\ntitle: Liv\n---\n\n` +
  titles.map((t, i) => `## ${t} {#p${i}}\n\n<!-- label: L${i} -->\n\n${t} tèks.\n`).join("\n");

const STORIES: Stories = {
  gcf: parseStory(story("gcf", ["Paj en", "Paj dé", "Paj twa"]), "gcf.md"),
  fr: parseStory(story("fr", ["Page un", "Page deux", "Page trois"]), "fr.md"),
};
const NOTES = parseNotes(
  "---\nlang: fr\ntitle: Lang kréyòl\n---\n\n## Not {#not}\n\nRézimé.\n\n> Paj dé tèks. {p1}\n> Page deux.\n",
  "langue/fr.md",
);
const OPEN_MS = TIMING.dive + TIMING.fade + 100;
const CLOSE_MS = TIMING.rise + TIMING.fade + 100;

let root: HTMLElement;
let apps: ReturnType<typeof startApp>[] = [];
let tree: { [K in keyof TreeHandle]: ReturnType<typeof vi.fn> };
let treeCtx: TreeContext;
let handle: { [K in keyof BookHandle]: ReturnType<typeof vi.fn> };
let world: BookWorld & { mount: ReturnType<typeof vi.fn> };

const manifest = (id: string, order: number, ready: boolean): BookManifest => ({
  id,
  order,
  ready,
  card: { title: id, sub: "", theme: "" },
  ...(ready ? { cover: () => undefined, world: async () => ({ default: world }) } : {}),
});

/** Starts the app with fakes; `overrides` replaces any dependency. */
function start(overrides: Partial<AppDeps> = {}): void {
  apps.push(
    startApp(root, {
      mountTree: (_container, ctx) => {
        treeCtx = ctx;
        return tree as unknown as TreeHandle;
      },
      books: [manifest("liv", 1, true), manifest("lock", 2, false)],
      loadStories: vi.fn(async () => STORIES),
      loadNotes: vi.fn(async () => null),
      ...overrides,
    }),
  );
}

const $ = (sel: string): HTMLElement | null => root.querySelector<HTMLElement>(sel);
const key = (k: string): void => {
  window.dispatchEvent(new KeyboardEvent("keydown", { key: k }));
};

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '<div id="app"></div>';
  root = document.querySelector<HTMLElement>("#app") as HTMLElement;
  tree = {
    dive: vi.fn(async () => undefined),
    pause: vi.fn(),
    resume: vi.fn(),
    setAmbient: vi.fn(),
    rest: vi.fn(),
    dispose: vi.fn(),
  };
  handle = { setPage: vi.fn(), setStory: vi.fn(), dispose: vi.fn() };
  world = { mount: vi.fn(() => handle as unknown as BookHandle) };
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  apps.forEach((app) => app.dispose());
  apps = [];
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Makes the page a smartphone: a touch screen of 390 × 844. */
function asPhone(): void {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(any-pointer: coarse)" }));
  vi.spyOn(screen, "width", "get").mockReturnValue(390);
  vi.spyOn(screen, "height", "get").mockReturnValue(844);
}

/** One finger from `from` to `to` on `el`, as pointer events. */
function drag(el: Element, from: [number, number], to: [number, number]): void {
  const fire = (type: string, [x, y]: [number, number]): void => {
    el.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        pointerId: 1,
        isPrimary: true,
        pointerType: "touch",
        clientX: x,
        clientY: y,
      }),
    );
  };
  fire("pointerdown", from);
  fire("pointermove", [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]);
  fire("pointermove", to);
  fire("pointerup", to);
}

describe("app on a smartphone", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Opens the book on a smartphone and returns its reading card. */
  async function openOnPhone(): Promise<HTMLElement> {
    asPhone();
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    return $(".reading-card") as HTMLElement;
  }

  it("turns one page per horizontal swipe, like the page buttons, and stops at both ends", async () => {
    const card = await openOnPhone();
    expect(root.hasAttribute("data-phone")).toBe(true);
    drag(card, [300, 400], [40, 410]);
    expect(handle.setPage).toHaveBeenLastCalledWith(1);
    $(".reading-next")?.click();
    expect(handle.setPage).toHaveBeenLastCalledWith(2);
    drag(card, [300, 400], [100, 400]);
    expect(handle.setPage).toHaveBeenCalledTimes(2);
    expect($(".reading")?.hidden).toBe(false);
    drag(card, [100, 400], [300, 400]);
    expect(handle.setPage).toHaveBeenLastCalledWith(1);
    expect($(".reading-title")?.textContent).toBe("Paj dé");
    drag(card, [100, 400], [300, 400]);
    drag(card, [100, 400], [300, 400]);
    expect(handle.setPage).toHaveBeenLastCalledWith(0);
    expect(handle.setPage).toHaveBeenCalledTimes(4);
  });

  it("keeps the page on a vertical move, which scrolls a long passage", async () => {
    const card = await openOnPhone();
    drag(card, [200, 600], [205, 200]);
    expect(handle.setPage).not.toHaveBeenCalled();
    Object.defineProperty(card, "scrollHeight", { configurable: true, value: 900 });
    Object.defineProperty(card, "clientHeight", { configurable: true, value: 400 });
    drag(card, [200, 600], [200, 400]);
    expect(card.scrollTop).toBe(200);
    expect(handle.setPage).not.toHaveBeenCalled();
  });

  it("leaves swipes that start on a control or under the language panel alone", async () => {
    asPhone();
    start({ loadNotes: vi.fn(async () => NOTES) });
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    drag($(".reading-next") as HTMLElement, [300, 700], [100, 700]);
    expect(handle.setPage).not.toHaveBeenCalled();
    $(".lang-burger")?.click();
    drag(root, [300, 400], [100, 400]);
    expect(handle.setPage).not.toHaveBeenCalled();
  });

  it("shows the swipe hint instead of the scroll hint", async () => {
    await openOnPhone();
    expect($(".reading-hint")?.textContent).toBe("Glissez pour continuer");
  });
});

describe("app", () => {
  it("enters a ready book: dives, pauses the tree, mounts the world, shows page 1", async () => {
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.dive).toHaveBeenCalledWith("liv");
    expect(tree.pause).toHaveBeenCalledOnce();
    expect(world.mount).toHaveBeenCalledOnce();
    expect(world.mount.mock.calls[0][1]).toMatchObject({ page: 0, story: { lang: "gcf" } });
    expect(root.dataset.book).toBe("liv");
    expect($(".app-tree")?.hidden).toBe(true);
    expect($(".reading")?.hidden).toBe(false);
    expect($(".reading-title")?.textContent).toBe("Paj en");
  });

  it("opens a book on request in the asked language, as a press on its card would", async () => {
    start();
    void apps[0].open("liv", "fr");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.dive).toHaveBeenCalledWith("liv");
    expect(world.mount.mock.calls[0][1]).toMatchObject({ page: 0, story: { lang: "fr" } });
    expect($(".reading-title")?.textContent).toBe("Page un");
  });

  it("ignores a request for a locked or unknown book", async () => {
    start();
    await apps[0].open("lock", "fr");
    await apps[0].open("nope");
    expect(tree.dive).not.toHaveBeenCalled();
  });

  it("ignores locked books and repeated entries", async () => {
    start();
    treeCtx.onEnter("lock");
    treeCtx.onEnter("liv");
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.dive).toHaveBeenCalledOnce();
    expect(tree.dive).toHaveBeenCalledWith("liv");
    expect(handle.dispose).not.toHaveBeenCalled();
  });

  it("cancels the opening on the first Escape during the dive: tree back, nothing mounted", async () => {
    start();
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(500);
    key("Escape");
    await vi.advanceTimersByTimeAsync(TIMING.cancel + 50);
    expect(tree.resume).toHaveBeenCalledExactlyOnceWith("liv");
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-tree")?.hidden).toBe(false);
    expect(document.activeElement).toBe(opener);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount).not.toHaveBeenCalled();
    expect(tree.pause).not.toHaveBeenCalled();
    expect($(".reading")?.hidden).toBe(true);
    expect($(".app-notice")).toBeNull();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("cancels on the first Escape while the world loads; the late world is disposed, not shown", async () => {
    let finish: (h: BookHandle) => void = () => undefined;
    world.mount.mockImplementationOnce(
      (container: HTMLElement) =>
        new Promise<BookHandle>((resolve) => {
          container.append(document.createElement("canvas"));
          finish = resolve;
        }),
    );
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount).toHaveBeenCalledOnce();
    expect($(".reading")?.hidden).toBe(true);
    key("Escape");
    await vi.advanceTimersByTimeAsync(TIMING.cancel + 50);
    expect(tree.resume).toHaveBeenCalledExactlyOnceWith("liv");
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-book")?.childElementCount).toBe(0);
    expect(handle.dispose).not.toHaveBeenCalled();
    finish(handle as unknown as BookHandle);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(handle.dispose).toHaveBeenCalledOnce();
    expect(root.dataset.book).toBeUndefined();
    expect($(".reading")?.hidden).toBe(true);
    expect($(".app-tree")?.hidden).toBe(false);
    expect($(".app-notice")).toBeNull();
    key("ArrowRight");
    expect(handle.setPage).not.toHaveBeenCalled();
    // The tale opens again normally, once.
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount).toHaveBeenCalledTimes(2);
    expect(root.dataset.book).toBe("liv");
    expect($(".reading-title")?.textContent).toBe("Paj en");
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(handle.dispose).toHaveBeenCalledTimes(2);
  });

  it("stays quiet when a world cancelled while loading fails later", async () => {
    let fail: (err: Error) => void = () => undefined;
    world.mount.mockImplementationOnce(
      () => new Promise<BookHandle>((_resolve, reject) => void (fail = reject)),
    );
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    key("Escape");
    await vi.advanceTimersByTimeAsync(TIMING.cancel + 50);
    fail(new Error("late 404"));
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".app-notice")).toBeNull();
    expect(console.error).not.toHaveBeenCalled();
    expect(tree.resume).toHaveBeenCalledOnce();
  });

  describe("dispose is terminal", () => {
    /** What must hold once the app is disposed and every pending step has run. */
    const expectGone = (): void => {
      expect(tree.dispose).toHaveBeenCalledOnce();
      expect(tree.resume).not.toHaveBeenCalled();
      expect(root.childElementCount).toBe(0);
      expect(root.dataset.book).toBeUndefined();
      expect(console.error).not.toHaveBeenCalled();
    };

    it("cancels an opening disposed during the dive: nothing is mounted afterwards", async () => {
      start();
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(100);
      apps[0].dispose();
      await vi.advanceTimersByTimeAsync(OPEN_MS + TIMING.cancel);
      expect(world.mount).not.toHaveBeenCalled();
      expect(tree.pause).not.toHaveBeenCalled();
      expectGone();
    });

    it("cancels an opening disposed while its data loads: the late data mounts nothing", async () => {
      let deliver: (stories: Stories) => void = () => undefined;
      const loadStories = vi.fn(() => new Promise<Stories>((resolve) => void (deliver = resolve)));
      start({ loadStories });
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).not.toHaveBeenCalled();
      apps[0].dispose();
      deliver(STORIES);
      await vi.advanceTimersByTimeAsync(OPEN_MS + TIMING.cancel);
      expect(world.mount).not.toHaveBeenCalled();
      expectGone();
    });

    it("disposes a world whose mount ends after the app was disposed", async () => {
      let finish: (h: BookHandle) => void = () => undefined;
      world.mount.mockImplementationOnce(
        () => new Promise<BookHandle>((resolve) => void (finish = resolve)),
      );
      start();
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).toHaveBeenCalledOnce();
      apps[0].dispose();
      expect(handle.dispose).not.toHaveBeenCalled();
      finish(handle as unknown as BookHandle);
      await vi.advanceTimersByTimeAsync(OPEN_MS + TIMING.cancel);
      expect(handle.dispose).toHaveBeenCalledOnce();
      expect(handle.setPage).not.toHaveBeenCalled();
      expectGone();
    });

    it("stays quiet when a mount pending at dispose fails later", async () => {
      let fail: (err: Error) => void = () => undefined;
      world.mount.mockImplementationOnce(
        () => new Promise<BookHandle>((_resolve, reject) => void (fail = reject)),
      );
      start();
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      apps[0].dispose();
      fail(new Error("late 404"));
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect($(".app-notice")).toBeNull();
      expectGone();
    });

    it("releases an open book once, even disposed while it is being left", async () => {
      start();
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      key("Escape");
      await vi.advanceTimersByTimeAsync(TIMING.rise / 2);
      apps[0].dispose();
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect(handle.dispose).toHaveBeenCalledOnce();
      expectGone();
    });

    it("answers nothing afterwards, and may be disposed again", async () => {
      start();
      const app = apps[0];
      app.dispose();
      app.dispose();
      expect(tree.dispose).toHaveBeenCalledOnce();
      await app.open("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(tree.dive).not.toHaveBeenCalled();
      expect(world.mount).not.toHaveBeenCalled();
      expect(app.setAmbient(true)).toBe(false);
      app.rest("liv");
      app.sleep(true);
      expect(tree.rest).not.toHaveBeenCalled();
      expect(tree.pause).not.toHaveBeenCalled();
    });
  });

  it("scrolls a long passage with the wheel or a swipe before turning the page", async () => {
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    const card = $(".reading-card");
    if (!card) throw new Error("no reading card");
    Object.defineProperty(card, "scrollHeight", { configurable: true, value: 600 });
    Object.defineProperty(card, "clientHeight", { configurable: true, value: 400 });
    const wheel = new WheelEvent("wheel", { deltaY: 120, cancelable: true, bubbles: true });
    card.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(false);
    const down = new PointerEvent("pointerdown", { bubbles: true, clientY: 300 });
    Object.defineProperty(down, "pointerType", { value: "touch" });
    card.dispatchEvent(down);
    card.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientY: 250 }));
    expect(card.scrollTop).toBe(50);
    expect(handle.setPage).not.toHaveBeenCalled();
    // The same swipe reaching the end does not turn the page; the next swipe does.
    card.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientY: 100 }));
    expect(card.scrollTop).toBe(200);
    card.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientY: -100 }));
    expect(handle.setPage).not.toHaveBeenCalled();
    card.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    const again = new PointerEvent("pointerdown", { bubbles: true, clientY: 300 });
    Object.defineProperty(again, "pointerType", { value: "touch" });
    card.dispatchEvent(again);
    card.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientY: 200 }));
    expect(handle.setPage).toHaveBeenLastCalledWith(1);
  });

  it("pages with keys and wheel, clamped, one turn per gesture", async () => {
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    key("ArrowLeft");
    expect(handle.setPage).not.toHaveBeenCalled();
    key("ArrowRight");
    expect(handle.setPage).toHaveBeenLastCalledWith(1);
    expect($(".reading-title")?.textContent).toBe("Paj dé");
    root.dispatchEvent(new WheelEvent("wheel", { deltaY: 30, cancelable: true }));
    root.dispatchEvent(new WheelEvent("wheel", { deltaY: 40, cancelable: true }));
    expect(handle.setPage).toHaveBeenLastCalledWith(2);
    root.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, cancelable: true }));
    expect(handle.setPage).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(800);
    key("ArrowDown");
    expect(handle.setPage).toHaveBeenCalledTimes(2);
  });

  it("switches language: Bileng keeps Kréyòl in the world and adds French underneath", async () => {
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    const { bubble } = world.mount.mock.calls[0][1] as { bubble: TreeContext["bubble"] };
    const anchor = () => ({ x: 0, y: 0, visible: true });
    bubble.show("Paj en tèks.", anchor);
    expect($(".app-bubble")?.lang).toBe("gcf");
    $('.reading-langs [data-lang="bi"]')?.click();
    expect(handle.setStory).toHaveBeenLastCalledWith(STORIES.gcf);
    expect($(".reading-gloss")?.textContent).toContain("Page un tèks.");
    $('.reading-langs [data-lang="fr"]')?.click();
    expect(handle.setStory).toHaveBeenLastCalledWith(STORIES.fr);
    expect($(".reading-title")?.textContent).toBe("Page un");
    // The Kréyòl line still on screen keeps gcf; the next line speaks French.
    expect($(".app-bubble")?.lang).toBe("gcf");
    bubble.show("Page un texte.", anchor);
    expect($(".app-bubble")?.lang).toBe("fr");
    expect($(".app-bubble")?.textContent).toBe("Page un texte.");
    expect($(".app-bubble")?.children).toHaveLength(0);
    // A bilingual line tags each segment and keeps its exact text, whatever the reading language.
    bubble.show(
      [
        { lang: "gcf", text: "Mwen sé Konpè Lapen !\n" },
        { lang: "fr", text: "Je suis Compère Lapin !" },
      ],
      anchor,
    );
    const spans = () => [...($(".app-bubble")?.children ?? [])] as HTMLElement[];
    expect(spans().map((s) => [s.lang, s.textContent])).toEqual([
      ["gcf", "Mwen sé Konpè Lapen !\n"],
      ["fr", "Je suis Compère Lapin !"],
    ]);
    expect($(".app-bubble")?.textContent).toBe("Mwen sé Konpè Lapen !\nJe suis Compère Lapin !");
    $('.reading-langs [data-lang="gcf"]')?.click();
    expect(spans().map((s) => s.lang)).toEqual(["gcf", "fr"]);
  });

  it("scène seule: hides the card and the bubble, keeps page and language, resets on reopen", async () => {
    handle.setCardHidden = vi.fn();
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    const { bubble } = world.mount.mock.calls[0][1] as { bubble: TreeContext["bubble"] };
    const anchor = () => ({ x: 0, y: 0, visible: true });
    $('.reading-langs [data-lang="fr"]')?.click();
    key("ArrowRight");
    bubble.show("Page deux texte.", anchor);
    $(".reading-toggle")?.click();
    expect($(".reading-card")?.hidden).toBe(true);
    expect(root.hasAttribute("data-scene-only")).toBe(true);
    expect(handle.setCardHidden).toHaveBeenLastCalledWith(true);
    expect($(".app-bubble")?.style.opacity).toBe("0");
    bubble.show("Page deux texte.", anchor);
    expect($(".app-bubble")?.style.opacity).toBe("0");
    key("ArrowRight");
    expect(handle.setPage).toHaveBeenLastCalledWith(2);
    $(".reading-toggle")?.click();
    expect($(".reading-card")?.hidden).toBe(false);
    expect(handle.setCardHidden).toHaveBeenLastCalledWith(false);
    expect($(".reading-title")?.textContent).toBe("Page trois");
    expect($('.reading-langs [data-lang="fr"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(world.mount).toHaveBeenCalledOnce();
    bubble.show("Page trois texte.", anchor);
    expect($(".app-bubble")?.style.opacity).toBe("1");
    $(".reading-toggle")?.click();
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(root.hasAttribute("data-scene-only")).toBe(false);
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".reading-card")?.hidden).toBe(false);
    expect($(".reading-toggle")?.getAttribute("aria-label")).toBe("Masquer le texte");
  });

  it("leaves Space to a focused button: no page turn, native activation kept", async () => {
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    const toggle = $(".reading-toggle") as HTMLButtonElement;
    for (const hidden of [true, false]) {
      toggle.focus();
      const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
      toggle.dispatchEvent(space);
      expect(space.defaultPrevented).toBe(false);
      toggle.click();
      expect($(".reading-card")?.hidden).toBe(hidden);
    }
    expect(handle.setPage).not.toHaveBeenCalled();
    key(" ");
    expect(handle.setPage).toHaveBeenLastCalledWith(1);
  });

  it("rises back to the tree at the book's card on Escape", async () => {
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(handle.dispose).toHaveBeenCalledOnce();
    expect(tree.resume).toHaveBeenCalledWith("liv");
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-tree")?.hidden).toBe(false);
    expect($(".reading")?.hidden).toBe(true);
  });

  it("returns to the tree with a notice when a book fails to load, and can retry", async () => {
    const loadStories = vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue(STORIES);
    start({ loadStories });
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.resume).toHaveBeenCalledWith("liv");
    expect(world.mount).not.toHaveBeenCalled();
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-notice")?.textContent).toBe(LOAD_ERROR);
    expect($(".app-notice")?.lang).toBe("gcf");
    await vi.advanceTimersByTimeAsync(4000);
    expect($(".app-notice")).toBeNull();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(root.dataset.book).toBe("liv");
  });

  it("cleans up when the world throws while mounting", async () => {
    world.mount.mockImplementationOnce(() => {
      throw new Error("mount failed");
    });
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.resume).toHaveBeenCalledWith("liv");
    expect($(".app-book")?.childElementCount).toBe(0);
    expect($(".app-notice")?.textContent).toBe(LOAD_ERROR);
  });

  it("falls back to Kréyòl when the next book has no translation", async () => {
    const solo: Stories = { gcf: STORIES.gcf };
    const loadStories = vi.fn(async (id: string) => (id === "solo" ? solo : STORIES));
    start({ loadStories, books: [manifest("liv", 1, true), manifest("solo", 2, true)] });
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    $('.reading-langs [data-lang="fr"]')?.click();
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    treeCtx.onEnter("solo");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount.mock.calls[1][1]).toMatchObject({ story: { lang: "gcf" } });
    expect(root.querySelectorAll(".reading-langs button")).toHaveLength(1);
  });

  it("retries the tree mount 5 times, 1.2 s apart, then shows the fallback", async () => {
    const mountTree = vi.fn(() => {
      throw new Error("no WebGL");
    });
    start({ mountTree });
    await vi.advanceTimersByTimeAsync(TIMING.retryDelay * 5);
    expect(mountTree).toHaveBeenCalledTimes(5);
    expect($(".app-fallback")?.textContent).toContain("Pyébwa-la ka dòmi…");
  });

  it("recovers when loadStories throws synchronously", async () => {
    start({
      loadStories: () => {
        throw new Error("sync");
      },
    });
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.resume).toHaveBeenCalledWith("liv");
    expect($(".app-notice")?.textContent).toBe(LOAD_ERROR);
    expect($(".app-flash")?.style.opacity).toBe("0");
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.dive).toHaveBeenCalledTimes(2);
  });

  it("recovers when the tree dive rejects", async () => {
    tree.dive.mockRejectedValueOnce(new Error("dive"));
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(tree.resume).toHaveBeenCalledWith("liv");
    expect($(".app-notice")?.textContent).toBe(LOAD_ERROR);
    expect($(".app-flash")?.style.opacity).toBe("0");
    expect($(".app-tree")?.hidden).toBe(false);
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(root.dataset.book).toBe("liv");
  });

  it("finishes leaving when the book dispose throws", async () => {
    handle.dispose.mockImplementationOnce(() => {
      throw new Error("dispose");
    });
    start();
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(tree.resume).toHaveBeenCalledWith("liv");
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-tree")?.hidden).toBe(false);
    expect($(".app-flash")?.style.opacity).toBe("0");
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(root.dataset.book).toBe("liv");
  });
});

describe("app language panel", () => {
  const openBook = async (overrides: Partial<AppDeps> = {}): Promise<void> => {
    start({ loadNotes: vi.fn(async () => NOTES), ...overrides });
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
  };

  it("shows the burger only inside a book that has notes", async () => {
    start({ loadNotes: vi.fn(async () => NOTES) });
    expect($(".lang-burger")?.hidden).toBe(true);
    treeCtx.onEnter("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".lang-burger")?.hidden).toBe(false);
  });

  it("shows no burger for a book without notes", async () => {
    await openBook({ loadNotes: vi.fn(async () => null) });
    expect(root.dataset.book).toBe("liv");
    expect($(".lang-burger")?.hidden).toBe(true);
  });

  it("opens the book without a burger when its notes fail to load", async () => {
    await openBook({ loadNotes: vi.fn().mockRejectedValue(new Error("bad notes")) });
    expect(root.dataset.book).toBe("liv");
    expect($(".app-notice")).toBeNull();
    expect($(".lang-burger")?.hidden).toBe(true);
    expect(console.error).toHaveBeenCalled();
  });

  it("leaves the tale untouched while open: no paging from keys, wheel or swipe", async () => {
    await openBook();
    $(".lang-burger")?.click();
    key("ArrowRight");
    key(" ");
    key("PageDown");
    const wheel = new WheelEvent("wheel", { deltaY: 120, cancelable: true });
    root.dispatchEvent(wheel);
    root.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", clientY: 400 }));
    root.dispatchEvent(new PointerEvent("pointermove", { pointerType: "touch", clientY: 100 }));
    root.dispatchEvent(new PointerEvent("pointerup", { pointerType: "touch" }));
    expect(wheel.defaultPrevented).toBe(false);
    expect(handle.setPage).not.toHaveBeenCalled();
    expect($(".reading")?.hasAttribute("inert")).toBe(true);
    expect($(".app-book")?.hasAttribute("inert")).toBe(true);
    expect($(".reading-title")?.textContent).toBe("Paj en");
  });

  it("closes only the panel on Escape; a second Escape leaves the book", async () => {
    await openBook();
    $(".lang-burger")?.click();
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect($(".lang-panel")?.hidden).toBe(true);
    expect(handle.dispose).not.toHaveBeenCalled();
    expect(root.dataset.book).toBe("liv");
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(handle.dispose).toHaveBeenCalledOnce();
  });

  it("pages again once the panel is closed, from the same page", async () => {
    await openBook();
    $(".lang-burger")?.click();
    $(".lang-close")?.click();
    key("ArrowRight");
    expect(handle.setPage).toHaveBeenLastCalledWith(1);
    expect($(".reading-title")?.textContent).toBe("Paj dé");
  });

  it("closes the panel and hides the burger when the book closes", async () => {
    await openBook();
    $(".lang-burger")?.click();
    $(".reading-back")?.click();
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(root.dataset.book).toBeUndefined();
    expect($(".lang-panel")?.hidden).toBe(true);
    expect($(".lang-burger")?.hidden).toBe(true);
  });

  describe("immersive book", () => {
    let own: { setText: ReturnType<typeof vi.fn>; dispose: ReturnType<typeof vi.fn> };
    let ownCtx: ImmersiveContext | null;
    let ownWorld: ImmersiveWorld & { mount: ReturnType<typeof vi.fn> };

    const immersive = (id: string, order: number): BookManifest => ({
      id,
      order,
      ready: true,
      card: { title: id, sub: "", theme: "", lang: "fr" },
      cover: () => undefined,
      immersive: async () => ({ default: ownWorld }),
    });

    beforeEach(() => {
      own = { setText: vi.fn(), dispose: vi.fn() };
      ownCtx = null;
      ownWorld = {
        mount: vi.fn((container: HTMLElement, ctx: ImmersiveContext) => {
          ownCtx = ctx;
          container.append(Object.assign(document.createElement("div"), { className: "own" }));
          return own as unknown as ImmersiveHandle;
        }),
      };
    });

    /** Starts the app with one shell book and one immersive book. */
    const startBoth = (): void =>
      start({ books: [manifest("liv", 1, true), immersive("mila", 2)] });

    it("mounts its world with its stories and only the shell's language switch", async () => {
      const loadStories = vi.fn(async () => STORIES);
      const loadNotes = vi.fn(async () => NOTES);
      start({ books: [immersive("mila", 1)], loadStories, loadNotes });
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(tree.dive).toHaveBeenCalledWith("mila");
      expect(ownWorld.mount).toHaveBeenCalledOnce();
      expect(loadStories).toHaveBeenCalledWith("mila");
      expect(loadNotes).not.toHaveBeenCalled();
      expect(ownCtx?.text).toEqual({ story: STORIES.gcf });
      expect($(".app-book .own")).not.toBeNull();
      expect($(".reading")?.hidden).toBe(false);
      expect($(".reading")?.classList.contains("is-langs-only")).toBe(true);
      expect($(".reading-hint")?.hidden).toBe(true);
      expect(root.dataset.book).toBe("mila");
      expect(root.hasAttribute("data-immersive")).toBe(true);
    });

    it("passes the reader's language to the world and keeps it for the next book", async () => {
      startBoth();
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      const langButton = (lang: string): HTMLElement =>
        root.querySelector<HTMLElement>(`.reading-langs [data-lang="${lang}"]`) as HTMLElement;
      langButton("bi").click();
      expect(own.setText).toHaveBeenLastCalledWith({ story: STORIES.gcf, gloss: STORIES.fr });
      langButton("fr").click();
      expect(own.setText).toHaveBeenLastCalledWith({ story: STORIES.fr });
      expect(langButton("fr").getAttribute("aria-pressed")).toBe("true");
      expect(own.dispose).not.toHaveBeenCalled();
      key("Escape");
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect($(".reading")?.hidden).toBe(true);
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect($(".reading")?.classList.contains("is-langs-only")).toBe(false);
      expect($(".reading-title")?.textContent).toBe("Page un");
    });

    it("leaves on Escape or on its own exit, disposing the world and resuming the tree", async () => {
      startBoth();
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      key("Escape");
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect(own.dispose).toHaveBeenCalledOnce();
      expect(tree.resume).toHaveBeenCalledWith("mila");
      expect($(".app-book")?.hidden).toBe(true);
      expect(root.hasAttribute("data-immersive")).toBe(false);
      expect(root.dataset.book).toBeUndefined();

      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(ownWorld.mount).toHaveBeenCalledTimes(2);
      ownCtx?.exit();
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect(own.dispose).toHaveBeenCalledTimes(2);
      expect(tree.resume).toHaveBeenCalledTimes(2);
    });

    it("cancels on the first Escape while its world loads and disposes the late world", async () => {
      let finish: (h: ImmersiveHandle) => void = () => undefined;
      ownWorld.mount.mockImplementationOnce(
        () => new Promise<ImmersiveHandle>((resolve) => void (finish = resolve)),
      );
      startBoth();
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      key("Escape");
      await vi.advanceTimersByTimeAsync(TIMING.cancel + 50);
      expect(tree.resume).toHaveBeenCalledExactlyOnceWith("mila");
      expect(root.dataset.book).toBeUndefined();
      expect(root.hasAttribute("data-immersive")).toBe(false);
      finish(own as unknown as ImmersiveHandle);
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(own.dispose).toHaveBeenCalledOnce();
      expect($(".reading")?.hidden).toBe(true);
      expect($(".app-notice")).toBeNull();
    });

    it("mounts nothing when disposed during its dive, and disposes a world mounted after dispose", async () => {
      startBoth();
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(100);
      apps[0].dispose();
      await vi.advanceTimersByTimeAsync(OPEN_MS + TIMING.cancel);
      expect(ownWorld.mount).not.toHaveBeenCalled();
      expect(tree.resume).not.toHaveBeenCalled();

      let finish: (h: ImmersiveHandle) => void = () => undefined;
      ownWorld.mount.mockImplementationOnce(
        () => new Promise<ImmersiveHandle>((resolve) => void (finish = resolve)),
      );
      startBoth();
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(ownWorld.mount).toHaveBeenCalledOnce();
      apps[1].dispose();
      finish(own as unknown as ImmersiveHandle);
      await vi.advanceTimersByTimeAsync(OPEN_MS + TIMING.cancel);
      expect(own.dispose).toHaveBeenCalledOnce();
      expect(tree.resume).not.toHaveBeenCalled();
      expect(root.hasAttribute("data-immersive")).toBe(false);
      expect(root.childElementCount).toBe(0);
    });

    it("leaves page keys and wheel to the world", async () => {
      startBoth();
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      const wheel = new WheelEvent("wheel", { deltaY: 200, cancelable: true });
      root.dispatchEvent(wheel);
      key("ArrowRight");
      expect(wheel.defaultPrevented).toBe(false);
      expect(own.dispose).not.toHaveBeenCalled();
      expect(handle.setPage).not.toHaveBeenCalled();
    });

    it("gives the focus back to the control that opened the book", async () => {
      startBoth();
      const opener = document.createElement("button");
      document.body.append(opener);
      opener.focus();
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      (root.querySelector(".app-book") as HTMLElement).tabIndex = -1;
      (root.querySelector(".app-book") as HTMLElement).focus();
      key("Escape");
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect(document.activeElement).toBe(opener);
    });

    it("returns to the tree with the load notice when its world fails to mount", async () => {
      startBoth();
      ownWorld.mount.mockImplementation(() => {
        throw new Error("boom");
      });
      treeCtx.onEnter("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(tree.resume).toHaveBeenCalledWith("mila");
      expect($(".app-tree")?.hidden).toBe(false);
      expect($(".app-notice")?.textContent).toBe(LOAD_ERROR);
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).toHaveBeenCalledOnce();
    });
  });

  describe("quiet show (the tree in the home page's hero)", () => {
    it("turns the tree to a tale's card when asked, on the tree only", () => {
      start({ ambient: true });
      apps[0].setAmbient(false);
      apps[0].rest("liv");
      expect(tree.rest).toHaveBeenCalledExactlyOnceWith("liv");
    });

    it("starts the tree as the show when asked, and as the visitor's tree otherwise", () => {
      start({ ambient: true });
      expect(treeCtx.ambient).toBe(true);
      expect(root.hasAttribute("data-ambient")).toBe(true);
      start();
      expect(treeCtx.ambient).toBe(false);
    });

    it("opens no book during the show, then hands the tree to the visitor", async () => {
      start({ ambient: true });
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(tree.dive).not.toHaveBeenCalled();
      expect(apps[0].setAmbient(false)).toBe(true);
      expect(tree.setAmbient).toHaveBeenCalledWith(false);
      expect(root.hasAttribute("data-ambient")).toBe(false);
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).toHaveBeenCalledOnce();
    });

    it("refuses to go back to the show while a book is open", async () => {
      start();
      treeCtx.onEnter("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(apps[0].setAmbient(true)).toBe(false);
      expect(tree.setAmbient).not.toHaveBeenCalled();
      expect(root.hasAttribute("data-ambient")).toBe(false);
    });

    it("stops drawing the tree out of sight and draws it again, once each", () => {
      start({ ambient: true });
      apps[0].sleep(true);
      apps[0].sleep(true);
      expect(tree.pause).toHaveBeenCalledOnce();
      apps[0].sleep(false);
      expect(tree.resume).toHaveBeenCalledOnce();
    });
  });
});
