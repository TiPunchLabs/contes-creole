import { createBackdrop } from "./backdrop";
import { createBubble } from "./bubble";
import type {
  BookHandle,
  BookManifest,
  Bubble,
  ImmersiveHandle,
  ImmersiveText,
  LanguageNotes,
  Stories,
} from "./contract";
import { showLoadFailure } from "./fallback";
import { createLanguagePanel } from "./language-panel/language-panel";
import { readingLangs, storyFor, type ReadingLang } from "./languages";
import { bindSwipe, isPhone } from "@shared/gesture";
import { clampPage, createPager } from "@shared/paging";
import { drawn, smooth } from "./frames";
import { createReadingUI } from "./reading-ui/reading-ui";
import { createVeil } from "./veil";

/** The scene appears from its picture once it runs smoothly (`settle` at the latest), then the words after `words`; the way out is shorter. */
export const TIMING = { settle: 1500, reveal: 1900, words: 1000, leave: 1100 } as const;
/**
 * Where the percentage of a tale being opened stands (of 100) once each step is done: its text, its
 * world's code, its world's files, its world built. Its first frames make the rest.
 */
const READY = { text: 10, code: 35, files: 70, built: 92 } as const;
const NEXT_KEYS = ["ArrowRight", "ArrowDown", " ", "PageDown"];
const PREV_KEYS = ["ArrowLeft", "ArrowUp", "PageUp"];
/** Rest after the wheel scrolled a long passage before the wheel may turn the page. */
const WHEEL_REST_MS = 400;

export interface ReaderDeps {
  books: readonly BookManifest[];
  loadStories(bookId: string): Promise<Stories>;
  /** The book's language notes; null when it has none. */
  loadNotes(bookId: string): Promise<LanguageNotes | null>;
  /** The reader is done with this tale (the way back, Escape): the page goes to the library. */
  onLeave(bookId: string): void;
  /** The reading language, once the tale is open and on every change. */
  onLang?(lang: ReadingLang): void;
}

type Mode = "idle" | "opening" | "book" | "leaving";

/**
 * Settles as `promise`, unless the opening is cancelled first: it then rejects at once and whatever
 * `promise` gives later is ignored. The listener is removed as soon as either happens.
 */
function unlessCancelled<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const onAbort = (): void => reject(new Error("opening cancelled"));
    if (signal.aborted) return onAbort();
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}

/** Disposes a world whose mount ends after its opening was cancelled; its failure is its own. */
function discardLate(mounting: Promise<{ dispose(): void }> | null): void {
  mounting?.then(
    (late) => {
      try {
        late.dispose();
      } catch (err) {
        console.error("Book dispose failed", err);
      }
    },
    () => undefined,
  );
}

interface OpenBook {
  id: string;
  stories: Stories;
  handle: BookHandle;
}

/** A book with its own reading interface: the shell keeps the way back and the language switch. */
interface OpenImmersive {
  id: string;
  stories: Stories;
  handle: ImmersiveHandle;
}

/** What a tale is read with when its world cannot be drawn: the text over the tale's picture. */
const NO_WORLD: BookHandle = {
  setPage: () => undefined,
  setStory: () => undefined,
  dispose: () => undefined,
};

/**
 * The reader: opens one tale in `root`, on its own, and owns the reading UI, the language panel
 * and the input while it is read. The tale's picture (`BookManifest.opening`) covers the screen
 * from the first moment until the world is drawn.
 */
export function startReader(
  root: HTMLElement,
  deps: ReaderDeps,
): {
  /** Opens a published book in `readingLang` when it has it. False when there is no such book. */
  open(bookId: string, readingLang?: ReadingLang): Promise<boolean>;
  dispose(): void;
} {
  root.classList.add("app");
  const bookLayer = document.createElement("div");
  bookLayer.className = "app-layer app-book";
  bookLayer.hidden = true;
  root.append(bookLayer);
  createBackdrop(root);
  /** On a smartphone the pages turn with horizontal swipes; a vertical move only scrolls a text. */
  const phone = isPhone();
  root.toggleAttribute("data-phone", phone);
  const reading = createReadingUI(
    root,
    {
      onPage: (index) => goPage(index),
      onLang: (lang) => setLang(lang),
      onBack: () => void leave(),
      onToggleText: () => toggleText(),
    },
    { swipe: phone },
  );
  const panel = createLanguagePanel(root);
  const bubble = createBubble(root);
  const veil = createVeil(root);
  const pager = createPager();

  let mode: Mode = "idle";
  let book: OpenBook | null = null;
  let immersive: OpenImmersive | null = null;
  /** The opening in progress (loading, mount): Escape aborts it. */
  let opening: AbortController | null = null;
  let failure: HTMLElement | null = null;
  let page = 0;
  let lang: ReadingLang = "gcf";
  let textHidden = false;
  let scrolled = false;
  let touchY: number | null = null;
  /** The current swipe has scrolled a long passage: it never turns the page as well. */
  let swipeScrolled = false;
  /** Time the wheel last scrolled a long passage; the page turns only once it has rested. */
  let wheelScrolledAt = -Infinity;
  /** Set by `dispose`, for good: nothing is mounted or shown again after it. */
  let disposed = false;
  /** The book's bubble stays silent in "scène seule": its lines come from the hidden text. */
  const bookBubble: Bubble = {
    show: (text, anchor) => {
      if (!textHidden) bubble.show(text, anchor);
    },
    hide: () => bubble.hide(),
  };

  /** Loads a book's language notes; a broken file only costs the burger, never the tale. */
  async function loadNotes(bookId: string): Promise<LanguageNotes | null> {
    try {
      return await deps.loadNotes(bookId);
    } catch (err) {
      console.error(`Language notes of "${bookId}" failed to load`, err);
      return null;
    }
  }

  function render(): void {
    const showHint = !immersive && page === 0 && !scrolled;
    reading.render({ page, lang, showHint, textHidden });
  }

  /** What an immersive world shows in the current language. */
  const textFor = (stories: Stories): ImmersiveText => ({ story: storyFor(stories, lang) });

  /** Removes the open book, if any, and everything it set on the shell. */
  function closeBook(): void {
    try {
      book?.handle.dispose();
      immersive?.handle.dispose();
    } catch (err) {
      console.error("Book dispose failed", err);
    }
    book = null;
    immersive = null;
    textHidden = false;
    bubble.hide();
    bubble.setLang("gcf");
    panel.detach();
    reading.close();
    bookLayer.replaceChildren();
    bookLayer.hidden = true;
    for (const key of ["book", "immersive", "sceneOnly", "still", "bare"]) delete root.dataset[key];
  }

  /** A world's files are arriving; the last one leaves the way to the build. */
  async function filesLoaded(share: number, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return;
    const done = READY.code + (READY.files - READY.code) * share;
    veil.reach(done, share < 1 ? READY.files : READY.built);
    await drawn();
  }

  /** Mounts a book's world with the shell's reading UI around it; `mounting` hears of the mount. */
  async function openBook(
    manifest: BookManifest,
    stories: Stories,
    signal: AbortSignal,
    mounting: (mount: Promise<{ dispose(): void }>) => void,
  ): Promise<void> {
    const [loaded, notes] = await unlessCancelled(
      Promise.all([
        Promise.resolve()
          .then(() => manifest.world?.())
          .catch((err: unknown) => void console.error("Book world failed to load", err)),
        loadNotes(manifest.id),
      ]),
      signal,
    );
    veil.reach(READY.code, READY.built);
    await unlessCancelled(drawn(), signal);
    const story = storyFor(stories, lang);
    bubble.setLang(story.lang);
    let handle = NO_WORLD;
    try {
      if (!loaded) throw new Error(`Book "${manifest.id}" has no world`);
      const mount = Promise.resolve(
        loaded.default.mount(bookLayer, {
          story,
          page,
          bubble: bookBubble,
          loading: (share) => filesLoaded(share, signal),
        }),
      );
      mounting(mount);
      handle = await unlessCancelled(mount, signal);
    } catch (err) {
      if (signal.aborted) throw err;
      // No WebGL, or a world that breaks: the tale is still read, over its picture.
      console.error(`The world of "${manifest.id}" cannot be drawn`, err);
      bookLayer.replaceChildren();
      root.dataset.still = "";
    }
    book = { id: manifest.id, stories, handle };
    reading.open(stories);
    if (notes) panel.attach(notes, stories.gcf);
  }

  /** Mounts a book that brings its own reading interface. */
  async function openImmersive(
    manifest: BookManifest,
    stories: Stories,
    signal: AbortSignal,
    mounting: (mount: Promise<{ dispose(): void }>) => void,
  ): Promise<void> {
    const loaded = await unlessCancelled(Promise.resolve(manifest.immersive?.()), signal);
    if (!loaded) throw new Error(`Book "${manifest.id}" has no world`);
    veil.reach(READY.code, READY.built);
    await unlessCancelled(drawn(), signal);
    root.dataset.immersive = "";
    const mount = Promise.resolve(
      loaded.default.mount(bookLayer, { exit: () => void leave(), text: textFor(stories) }),
    );
    mounting(mount);
    const handle = await unlessCancelled(mount, signal);
    immersive = { id: manifest.id, stories, handle };
    reading.open(stories, { langsOnly: true });
  }

  async function open(bookId: string, readingLang?: ReadingLang): Promise<boolean> {
    const manifest = deps.books.find((b) => b.id === bookId);
    if (disposed || !manifest?.ready || !(manifest.world || manifest.immersive)) return false;
    if (mode !== "idle") return true;
    if (readingLang) lang = readingLang;
    failure?.remove();
    failure = null;
    mode = "opening";
    page = 0;
    scrolled = false;
    pager.reset();
    veil.show(manifest, lang);
    veil.reach(0, READY.text);
    const cancel = new AbortController();
    opening = cancel;
    let mount: Promise<{ dispose(): void }> | null = null;
    try {
      const loading = Promise.resolve().then(() => deps.loadStories(bookId));
      const stories = await unlessCancelled(loading, cancel.signal);
      veil.reach(READY.text, READY.code);
      // Building a world holds the page: its picture is there, and moving, before that.
      await unlessCancelled(drawn(), cancel.signal);
      if (!readingLangs(stories).includes(lang)) lang = "gcf";
      root.dataset.book = bookId;
      root.dataset.bare = "";
      bookLayer.hidden = false;
      const openIn = manifest.immersive ? openImmersive : openBook;
      await openIn(manifest, stories, cancel.signal, (mounting) => (mount = mounting));
      opening = null;
      veil.reach(READY.built, 100);
      render();
      mode = "book";
      deps.onLang?.(lang);
      await Promise.all([smooth(TIMING.settle), veil.titleRead()]);
      // Left, or disposed, meanwhile: the veil is not this opening's any more.
      if (disposed || mode !== "book" || (book ?? immersive)?.id !== bookId) return true;
      veil.reach(100);
      setTimeout(() => {
        if (mode === "book") delete root.dataset.bare;
      }, TIMING.words);
      await veil.lift(TIMING.reveal, {
        keepPicture: "still" in root.dataset,
        book: manifest,
      });
    } catch (err) {
      opening = null;
      if (cancel.signal.aborted) discardLate(mount);
      if (disposed) return true;
      closeBook();
      veil.stop(manifest);
      if (cancel.signal.aborted) {
        mode = "leaving";
        deps.onLeave(bookId);
        mode = "idle";
        return true;
      }
      console.error(`Book "${bookId}" failed to open`, err);
      mode = "idle";
      failure = showLoadFailure(root, lang, {
        onRetry: () => void open(bookId, lang),
        onLeave: () => deps.onLeave(bookId),
      });
    }
    return true;
  }

  /** Covers the screen (veil.ts), releases the tale, then hands over to the page. */
  async function leave(): Promise<void> {
    const bookId = book?.id ?? immersive?.id;
    if (mode !== "book" || !bookId) return;
    mode = "leaving";
    bubble.hide();
    root.dataset.bare = "";
    await veil.cover(
      TIMING.leave,
      deps.books.find((b) => b.id === bookId),
    );
    // Disposed while the screen was being covered: the book is already released.
    if (disposed) return;
    closeBook();
    mode = "idle";
    deps.onLeave(bookId);
  }

  function goPage(index: number): void {
    if (mode !== "book" || !book) return;
    const next = clampPage(index, book.stories.gcf.pages.length);
    if (next === page) return;
    page = next;
    scrolled = true;
    bubble.hide();
    book.handle.setPage(page);
    render();
  }

  function setLang(next: ReadingLang): void {
    if (mode !== "book" || next === lang) return;
    if (immersive) {
      lang = next;
      immersive.handle.setText(textFor(immersive.stories));
      render();
      deps.onLang?.(lang);
      return;
    }
    if (!book) return;
    lang = next;
    const story = storyFor(book.stories, lang);
    bubble.setLang(story.lang);
    book.handle.setStory(story);
    render();
    deps.onLang?.(lang);
  }

  /** "Scène seule" on or off: same book, page and language; the next book opens with its text. */
  function toggleText(): void {
    if (mode !== "book" || !book) return;
    textHidden = !textHidden;
    root.toggleAttribute("data-scene-only", textHidden);
    if (textHidden) bubble.hide();
    book.handle.setCardHidden?.(textHidden);
    render();
  }

  const step = (dy: number): void => {
    const direction = pager.step(dy, Date.now());
    if (direction !== 0) goPage(page + direction);
  };
  /**
   * The reading card under `target` when a vertical move of `dy` can still scroll it (a long passage):
   * the move then scrolls the text, and only turns the page once the text has reached that edge.
   */
  const scrollableCard = (target: EventTarget | null, dy: number): HTMLElement | null => {
    const card = target instanceof Element ? target.closest<HTMLElement>(".reading-card") : null;
    if (!card || card.scrollHeight <= card.clientHeight + 1) return null;
    const room =
      dy > 0 ? card.scrollHeight - card.clientHeight - card.scrollTop > 1 : card.scrollTop > 1;
    return room ? card : null;
  };
  const onWheel = (e: WheelEvent): void => {
    if (mode !== "book" || !book || panel.isOpen) return;
    if (scrollableCard(e.target, e.deltaY)) {
      wheelScrolledAt = e.timeStamp;
      return;
    }
    e.preventDefault();
    // The wheel that just brought a passage to its end rests before it may turn the page.
    if (e.timeStamp - wheelScrolledAt < WHEEL_REST_MS) return;
    step(e.deltaY);
  };
  const onPointerDown = (e: PointerEvent): void => {
    touchY = e.pointerType === "mouse" || phone ? null : e.clientY;
    swipeScrolled = false;
  };
  const onPointerMove = (e: PointerEvent): void => {
    if (mode !== "book" || !book || touchY === null || panel.isOpen) return;
    const dy = touchY - e.clientY;
    touchY = e.clientY;
    // The app takes every touch (touch-action: none), so a long passage is scrolled by hand.
    const card = scrollableCard(e.target, dy);
    if (card) {
      card.scrollTop += dy;
      swipeScrolled = true;
    } else if (!swipeScrolled) step(dy * 2.2);
  };
  const onPointerUp = (): void => {
    touchY = null;
  };
  const onKey = (e: KeyboardEvent): void => {
    // A book still opening (loading, mount) is cancelled by the first Escape.
    if (mode === "opening" && e.key === "Escape") opening?.abort();
    if (mode !== "book") return;
    if (immersive) {
      if (e.key === "Escape") void leave();
      return;
    }
    if (panel.isOpen) {
      if (e.key === "Escape") panel.close();
      return;
    }
    // Space activates a focused button (text toggle, page buttons) instead of turning the page.
    if (e.key === " " && e.target instanceof HTMLButtonElement) return;
    if (NEXT_KEYS.includes(e.key)) {
      e.preventDefault();
      goPage(page + 1);
    } else if (PREV_KEYS.includes(e.key)) {
      e.preventDefault();
      goPage(page - 1);
    } else if (e.key === "Escape") {
      void leave();
    }
  };

  root.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("pointermove", onPointerMove);
  root.addEventListener("pointerup", onPointerUp);
  window.addEventListener("keydown", onKey);
  const unbindSwipe = phone
    ? bindSwipe(root, {
        ignore: (target) =>
          mode !== "book" ||
          !book ||
          panel.isOpen ||
          (target instanceof Element && target.closest("button, a") !== null),
        onSwipe: (direction) => goPage(page + direction),
        // Where the card does not scroll by itself (no native pan), the finger scrolls it.
        onVertical: (dy, e) => {
          const card = scrollableCard(e.target, dy);
          if (card) card.scrollTop += dy;
        },
      })
    : null;

  return {
    open,
    dispose() {
      if (disposed) return;
      disposed = true;
      // A book still opening is cancelled: its continuation mounts nothing, and a world whose
      // mount ends later is disposed as it arrives.
      opening?.abort();
      opening = null;
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKey);
      unbindSwipe?.();
      closeBook();
      veil.stop();
      bubble.dispose();
      panel.dispose();
      root.replaceChildren();
    },
  };
}
