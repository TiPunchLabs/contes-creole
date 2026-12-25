// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TIMING, startReader, type ReaderDeps } from "./reader";
import { TITLE_MS } from "./veil";
import type {
  BookHandle,
  BookManifest,
  BookWorld,
  ImmersiveContext,
  ImmersiveHandle,
  ImmersiveWorld,
  Bubble,
  Stories,
} from "./contract";
import { parseNotes } from "./language/parse";
import { parseStory } from "./story/parse";
import { READER_STRINGS } from "./strings";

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
const OPEN_MS = TIMING.reveal + 200;
const CLOSE_MS = TIMING.leave + 100;

let root: HTMLElement;
let apps: ReturnType<typeof startReader>[] = [];
let onLeave: ReturnType<typeof vi.fn>;
let onLang: ReturnType<typeof vi.fn>;
let handle: { [K in keyof BookHandle]: ReturnType<typeof vi.fn> };
let world: BookWorld & { mount: ReturnType<typeof vi.fn> };

const manifest = (id: string, order: number, ready: boolean): BookManifest => ({
  id,
  order,
  ready,
  card: { title: id, sub: "", theme: "" },
  ...(ready ? { world: async () => ({ default: world }) } : {}),
});

/** Starts the app with fakes; `overrides` replaces any dependency. */
function start(overrides: Partial<ReaderDeps> = {}): void {
  apps.push(
    startReader(root, {
      books: [manifest("liv", 1, true), manifest("lock", 2, false)],
      loadStories: vi.fn(async () => STORIES),
      loadNotes: vi.fn(async () => null),
      onLeave: onLeave as unknown as ReaderDeps["onLeave"],
      onLang: onLang as unknown as ReaderDeps["onLang"],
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
  onLeave = vi.fn();
  onLang = vi.fn();
  handle = { setPage: vi.fn(), setStory: vi.fn(), dispose: vi.fn() };
  world = { mount: vi.fn(() => handle as unknown as BookHandle) };
  // happy-dom reports a cancelled animation as an unhandled rejection; browsers do not.
  vi.spyOn(Element.prototype, "animate").mockImplementation(
    () => ({ cancel: () => undefined }) as unknown as Animation,
  );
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

describe("reader on a smartphone", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** Opens the book on a smartphone and returns its reading card. */
  async function openOnPhone(): Promise<HTMLElement> {
    asPhone();
    start();
    void apps[apps.length - 1].open("liv");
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
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    drag($(".reading-next") as HTMLElement, [300, 700], [100, 700]);
    expect(handle.setPage).not.toHaveBeenCalled();
    $(".lang-burger")?.click();
    drag(root, [300, 400], [100, 400]);
    expect(handle.setPage).not.toHaveBeenCalled();
  });

  it("shows the swipe hint instead of the scroll hint", async () => {
    await openOnPhone();
    expect($(".reading-hint")?.textContent).toBe("Glisé pou kontinyé");
  });
});

describe("reader", () => {
  it("opens a ready book: mounts the world, shows page 1, tells the language", async () => {
    start();
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount).toHaveBeenCalledOnce();
    expect(world.mount.mock.calls[0][1]).toMatchObject({ page: 0, story: { lang: "gcf" } });
    expect(root.dataset.book).toBe("liv");
    expect($(".reading")?.hidden).toBe(false);
    expect($(".reading-title")?.textContent).toBe("Paj en");
  });

  it("opens a book on request in the asked language", async () => {
    start();
    void apps[0].open("liv", "fr");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount.mock.calls[0][1]).toMatchObject({ page: 0, story: { lang: "fr" } });
    expect($(".reading-title")?.textContent).toBe("Page un");
  });

  it("covers the screen with the opening's clouds, not a still picture, until its world is drawn", async () => {
    const book = { ...manifest("liv", 1, true), opening: { wide: "/w.webp", tall: "/t.webp" } };
    start({ books: [book] });
    void apps[0].open("liv");
    expect($(".app-veil.passage")?.hidden).toBe(false);
    expect(root.querySelectorAll(".app-veil .passage-nuage").length).toBeGreaterThan(0);
    expect($(".app-veil img")).toBeNull();
    expect($(".app-veil-house")?.textContent).toBe("Pyébwa a Konesans ka prézanté");
    expect($(".app-veil-tale")?.textContent).toBe(book.card.title);
    // The title stays long enough to be read, however soon the world is there.
    await vi.advanceTimersByTimeAsync(TITLE_MS - 100);
    expect($(".app-veil")?.classList.contains("is-waiting")).toBe(true);
    await vi.advanceTimersByTimeAsync(OPEN_MS + 100);
    expect($(".app-veil")?.hidden).toBe(true);
    expect($(".app-veil-picture")?.children.length).toBe(0);
  });

  it("covers the screen with the tale's own picture when less motion is asked for", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    const book = { ...manifest("liv", 1, true), opening: { wide: "/w.webp", tall: "/t.webp" } };
    start({ books: [book] });
    void apps[0].open("liv");
    expect($(".app-veil")?.hidden).toBe(false);
    expect($(".app-veil img")?.getAttribute("src")).toBe("/w.webp");
    expect($(".app-veil source")?.getAttribute("srcset")).toBe("/t.webp");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".app-veil")?.hidden).toBe(true);
  });

  it("tells the page every language chosen, for its address", async () => {
    start();
    void apps[0].open("liv", "fr");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    $('.reading-langs [data-lang="gcf"]')?.click();
    expect(onLang.mock.calls.map(([lang]) => lang)).toEqual(["fr", "gcf"]);
  });

  it("names the way back in the reading language", async () => {
    start();
    void apps[0].open("liv", "fr");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".reading-back")?.textContent).toBe("Bibliothèque");
    $('.reading-langs [data-lang="gcf"]')?.click();
    expect($(".reading-back")?.textContent).toBe("Bibliyotèk");
    expect($(".reading")?.lang).toBe("gcf");
  });

  it.each(["Escape", "back"])("leaves for the library on %s, the world released", async (way) => {
    start();
    void apps[0].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    if (way === "Escape") key("Escape");
    else $(".reading-back")?.click();
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(handle.dispose).toHaveBeenCalledOnce();
    expect(onLeave).toHaveBeenCalledExactlyOnceWith("liv");
    expect(root.dataset.book).toBeUndefined();
    expect($(".reading")?.hidden).toBe(true);
  });

  it("says when a tale fails to load, then retries or leaves for the library", async () => {
    const loadStories = vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue(STORIES);
    start({ loadStories });
    void apps[0].open("liv", "fr");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount).not.toHaveBeenCalled();
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-fallback-title")?.textContent).toBe(READER_STRINGS.fr.failure);
    expect($(".app-fallback")?.lang).toBe("fr");
    $(".app-fallback-leave")?.click();
    expect(onLeave).toHaveBeenCalledExactlyOnceWith("liv");
    $(".app-fallback-retry")?.click();
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".app-fallback")).toBeNull();
    expect($(".reading-title")?.textContent).toBe("Page un");
  });

  it("says so too when loadStories throws synchronously", async () => {
    start({
      loadStories: () => {
        throw new Error("sync");
      },
    });
    void apps[0].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".app-fallback-title")?.textContent).toBe(READER_STRINGS.gcf.failure);
  });

  it("still tells the tale, over its picture, when its world cannot be drawn", async () => {
    world.mount.mockImplementationOnce(() => {
      throw new Error("no WebGL");
    });
    start();
    void apps[0].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".app-fallback")).toBeNull();
    expect($(".app-book")?.childElementCount).toBe(0);
    expect(root.hasAttribute("data-still")).toBe(true);
    expect($(".app-veil")?.hidden).toBe(false);
    key("ArrowRight");
    expect($(".reading-title")?.textContent).toBe("Paj dé");
  });

  it("refuses a locked or unknown book", async () => {
    start();
    expect(await apps[0].open("lock", "fr")).toBe(false);
    expect(await apps[0].open("nope")).toBe(false);
    expect(world.mount).not.toHaveBeenCalled();
  });

  it("ignores repeated requests", async () => {
    start();
    void apps[apps.length - 1].open("liv");
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(handle.dispose).not.toHaveBeenCalled();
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
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount).toHaveBeenCalledOnce();
    expect($(".reading")?.hidden).toBe(true);
    key("Escape");
    await vi.advanceTimersByTimeAsync(50);
    expect(onLeave).toHaveBeenCalledExactlyOnceWith("liv");
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-book")?.childElementCount).toBe(0);
    expect(handle.dispose).not.toHaveBeenCalled();
    finish(handle as unknown as BookHandle);
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(handle.dispose).toHaveBeenCalledOnce();
    expect(root.dataset.book).toBeUndefined();
    expect($(".reading")?.hidden).toBe(true);
    expect($(".app-fallback")).toBeNull();
    key("ArrowRight");
    expect(handle.setPage).not.toHaveBeenCalled();
    // The tale opens again normally, once.
    void apps[apps.length - 1].open("liv");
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
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    key("Escape");
    await vi.advanceTimersByTimeAsync(50);
    fail(new Error("late 404"));
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".app-fallback")).toBeNull();
    expect(console.error).not.toHaveBeenCalled();
    expect(onLeave).toHaveBeenCalledOnce();
  });

  describe("dispose is terminal", () => {
    /** What must hold once the app is disposed and every pending step has run. */
    const expectGone = (): void => {
      expect(onLeave).not.toHaveBeenCalled();
      expect(root.childElementCount).toBe(0);
      expect(root.dataset.book).toBeUndefined();
      expect(console.error).not.toHaveBeenCalled();
    };

    it("cancels an opening disposed at once: nothing is mounted afterwards", async () => {
      start();
      void apps[apps.length - 1].open("liv");
      apps[0].dispose();
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).not.toHaveBeenCalled();
      expectGone();
    });

    it("cancels an opening disposed while its data loads: the late data mounts nothing", async () => {
      let deliver: (stories: Stories) => void = () => undefined;
      const loadStories = vi.fn(() => new Promise<Stories>((resolve) => void (deliver = resolve)));
      start({ loadStories });
      void apps[apps.length - 1].open("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).not.toHaveBeenCalled();
      apps[0].dispose();
      deliver(STORIES);
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).not.toHaveBeenCalled();
      expectGone();
    });

    it("disposes a world whose mount ends after the app was disposed", async () => {
      let finish: (h: BookHandle) => void = () => undefined;
      world.mount.mockImplementationOnce(
        () => new Promise<BookHandle>((resolve) => void (finish = resolve)),
      );
      start();
      void apps[apps.length - 1].open("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).toHaveBeenCalledOnce();
      apps[0].dispose();
      expect(handle.dispose).not.toHaveBeenCalled();
      finish(handle as unknown as BookHandle);
      await vi.advanceTimersByTimeAsync(OPEN_MS);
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
      void apps[apps.length - 1].open("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      apps[0].dispose();
      fail(new Error("late 404"));
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect($(".app-fallback")).toBeNull();
      expectGone();
    });

    it("answers nothing afterwards, and may be disposed again", async () => {
      start();
      apps[0].dispose();
      apps[0].dispose();
      expect(await apps[0].open("liv")).toBe(false);
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(world.mount).not.toHaveBeenCalled();
      expect(root.childElementCount).toBe(0);
    });

    it("releases an open book once, even disposed while it is being left", async () => {
      start();
      void apps[apps.length - 1].open("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      key("Escape");
      await vi.advanceTimersByTimeAsync(TIMING.leave / 2);
      apps[0].dispose();
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect(handle.dispose).toHaveBeenCalledOnce();
      expectGone();
    });
  });

  it("scrolls a long passage with the wheel or a swipe before turning the page", async () => {
    start();
    void apps[apps.length - 1].open("liv");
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
    void apps[apps.length - 1].open("liv");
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

  it("switches language in the world, the card and the lines to come", async () => {
    start();
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    const { bubble } = world.mount.mock.calls[0][1] as { bubble: Bubble };
    const anchor = () => ({ x: 0, y: 0, visible: true });
    bubble.show("Paj en tèks.", anchor);
    expect($(".app-bubble")?.lang).toBe("gcf");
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
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    const { bubble } = world.mount.mock.calls[0][1] as { bubble: Bubble };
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
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect($(".reading-card")?.hidden).toBe(false);
    expect($(".reading-toggle")?.getAttribute("aria-label")).toBe("Masquer le texte");
  });

  it("leaves Space to a focused button: no page turn, native activation kept", async () => {
    start();
    void apps[apps.length - 1].open("liv");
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

  it("falls back to Kréyòl when the next book has no translation", async () => {
    const solo: Stories = { gcf: STORIES.gcf };
    const loadStories = vi.fn(async (id: string) => (id === "solo" ? solo : STORIES));
    start({ loadStories, books: [manifest("liv", 1, true), manifest("solo", 2, true)] });
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    $('.reading-langs [data-lang="fr"]')?.click();
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    void apps[apps.length - 1].open("solo");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(world.mount.mock.calls[1][1]).toMatchObject({ story: { lang: "gcf" } });
    expect(root.querySelectorAll(".reading-langs button")).toHaveLength(1);
  });

  it("finishes leaving when the book dispose throws", async () => {
    handle.dispose.mockImplementationOnce(() => {
      throw new Error("dispose");
    });
    start();
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    key("Escape");
    await vi.advanceTimersByTimeAsync(CLOSE_MS);
    expect(onLeave).toHaveBeenCalledWith("liv");
    expect(root.dataset.book).toBeUndefined();
    expect($(".app-veil")?.style.opacity).toBe("1");
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
    expect(root.dataset.book).toBe("liv");
  });
});

describe("reader language panel", () => {
  const openBook = async (overrides: Partial<ReaderDeps> = {}): Promise<void> => {
    start({ loadNotes: vi.fn(async () => NOTES), ...overrides });
    void apps[apps.length - 1].open("liv");
    await vi.advanceTimersByTimeAsync(OPEN_MS);
  };

  it("shows the burger only inside a book that has notes", async () => {
    start({ loadNotes: vi.fn(async () => NOTES) });
    expect($(".lang-burger")?.hidden).toBe(true);
    void apps[apps.length - 1].open("liv");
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
    expect($(".app-fallback")).toBeNull();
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
      void apps[apps.length - 1].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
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
      void apps[apps.length - 1].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      const langButton = (lang: string): HTMLElement =>
        root.querySelector<HTMLElement>(`.reading-langs [data-lang="${lang}"]`) as HTMLElement;
      langButton("fr").click();
      expect(own.setText).toHaveBeenLastCalledWith({ story: STORIES.fr });
      expect(langButton("fr").getAttribute("aria-pressed")).toBe("true");
      expect(own.dispose).not.toHaveBeenCalled();
      key("Escape");
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect($(".reading")?.hidden).toBe(true);
      void apps[apps.length - 1].open("liv");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect($(".reading")?.classList.contains("is-langs-only")).toBe(false);
      expect($(".reading-title")?.textContent).toBe("Page un");
    });

    it("leaves on Escape or on its own exit, disposing the world and telling the page", async () => {
      startBoth();
      void apps[apps.length - 1].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      key("Escape");
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect(own.dispose).toHaveBeenCalledOnce();
      expect(onLeave).toHaveBeenCalledWith("mila");
      expect($(".app-book")?.hidden).toBe(true);
      expect(root.hasAttribute("data-immersive")).toBe(false);
      expect(root.dataset.book).toBeUndefined();

      void apps[apps.length - 1].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(ownWorld.mount).toHaveBeenCalledTimes(2);
      ownCtx?.exit();
      await vi.advanceTimersByTimeAsync(CLOSE_MS);
      expect(own.dispose).toHaveBeenCalledTimes(2);
      expect(onLeave).toHaveBeenCalledTimes(2);
    });

    it("cancels on the first Escape while its world loads and disposes the late world", async () => {
      let finish: (h: ImmersiveHandle) => void = () => undefined;
      ownWorld.mount.mockImplementationOnce(
        () => new Promise<ImmersiveHandle>((resolve) => void (finish = resolve)),
      );
      startBoth();
      void apps[apps.length - 1].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      key("Escape");
      await vi.advanceTimersByTimeAsync(50);
      expect(onLeave).toHaveBeenCalledExactlyOnceWith("mila");
      expect(root.dataset.book).toBeUndefined();
      expect(root.hasAttribute("data-immersive")).toBe(false);
      finish(own as unknown as ImmersiveHandle);
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(own.dispose).toHaveBeenCalledOnce();
      expect($(".reading")?.hidden).toBe(true);
      expect($(".app-fallback")).toBeNull();
    });

    it("mounts nothing when disposed at once, and disposes a world mounted after dispose", async () => {
      startBoth();
      void apps[apps.length - 1].open("mila");
      apps[0].dispose();
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(ownWorld.mount).not.toHaveBeenCalled();
      expect(onLeave).not.toHaveBeenCalled();

      let finish: (h: ImmersiveHandle) => void = () => undefined;
      ownWorld.mount.mockImplementationOnce(
        () => new Promise<ImmersiveHandle>((resolve) => void (finish = resolve)),
      );
      startBoth();
      void apps[apps.length - 1].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(ownWorld.mount).toHaveBeenCalledOnce();
      apps[1].dispose();
      finish(own as unknown as ImmersiveHandle);
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(own.dispose).toHaveBeenCalledOnce();
      expect(onLeave).not.toHaveBeenCalled();
      expect(root.hasAttribute("data-immersive")).toBe(false);
      expect(root.childElementCount).toBe(0);
    });

    it("says when its world fails to mount, and can retry", async () => {
      ownWorld.mount.mockImplementationOnce(() => {
        throw new Error("boom");
      });
      startBoth();
      void apps[0].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect($(".app-fallback-title")?.textContent).toBe(READER_STRINGS.gcf.failure);
      $(".app-fallback-retry")?.click();
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      expect(root.dataset.book).toBe("mila");
    });

    it("leaves page keys and wheel to the world", async () => {
      startBoth();
      void apps[apps.length - 1].open("mila");
      await vi.advanceTimersByTimeAsync(OPEN_MS);
      const wheel = new WheelEvent("wheel", { deltaY: 200, cancelable: true });
      root.dispatchEvent(wheel);
      key("ArrowRight");
      expect(wheel.defaultPrevented).toBe(false);
      expect(own.dispose).not.toHaveBeenCalled();
      expect(handle.setPage).not.toHaveBeenCalled();
    });
  });
});
