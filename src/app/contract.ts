/**
 * The languages of the tales and of the site, one shown at a time: Guadeloupean Creole (ISO 639-3),
 * French, English, Spanish. In the order of the language switches.
 */
export type Lang = "gcf" | "fr" | "en" | "es";
export const LANGS: readonly Lang[] = ["gcf", "fr", "en", "es"];

export interface StoryBlock {
  kind: "text" | "dialogue";
  /** Plain text, Markdown markers removed. Dialogue keeps its leading "– ". */
  text: string;
  /** Escaped HTML with <em>/<strong> only. */
  html: string;
}

export interface StoryPage {
  id: string;
  label: string;
  title: string;
  blocks: StoryBlock[];
  summary?: string;
}

export interface Story {
  lang: Lang;
  title: string;
  pages: StoryPage[];
}

/** Every language file of a book; only Kréyòl is required. */
export interface Stories {
  gcf: Story;
  fr?: Story;
  en?: Story;
  es?: Story;
}

/** Plain text plus escaped HTML with <em>/<strong> only. */
export interface InlineText {
  text: string;
  html: string;
}

/** A sentence quoted from the tale, with its source page and translation. */
export interface LanguageExample {
  /** Id of the source page in story/gcf.md. */
  pageId: string;
  gcf: InlineText;
  translation: InlineText;
}

export interface LanguageNote {
  id: string;
  title: string;
  summary: InlineText[];
  examples: LanguageExample[];
  /** "Pou alé pli lwen" paragraphs; absent when the note has none. */
  more?: InlineText[];
  moreExamples?: LanguageExample[];
}

/** A book's `langue/<lang>.md`: language notes illustrated by the tale. */
export interface LanguageNotes {
  lang: Lang;
  title: string;
  /** Not yet validated by a Creole speaker. */
  draft: boolean;
  notes: LanguageNote[];
}

export interface ScreenAnchor {
  x: number;
  y: number;
  visible: boolean;
}

/** One run of a bilingual bubble line; the texts of a line's segments join to the full line. */
export interface BubbleSegment {
  lang: Lang;
  text: string;
}

/**
 * Shared speech bubble; `anchor` is polled every frame while the bubble is shown. A plain string
 * speaks the shell's current language; segments carry their own (bilingual lines).
 */
export interface Bubble {
  show(text: string | BubbleSegment[], anchor: () => ScreenAnchor): void;
  hide(): void;
}

export interface BookCard {
  /** The tale's title, in the language it was first published in (`lang`). */
  title: string;
  /**
   * Its title in another language, where the tale has one: the same as that story file's own title
   * (checked by books.test.ts). A language without an entry shows `title`.
   */
  titles?: Partial<Record<Lang, string>>;
  sub: string;
  /** Its theme in a few words, in French; `themes` has it in the other languages. */
  theme: string;
  themes?: Partial<Record<Lang, string>>;
  /** Language of `title`; Kréyòl when absent. */
  lang?: Lang;
  /** One sentence that makes one want to read the tale, for the site's lists; optional. */
  hooks?: Partial<Record<Lang, string>>;
  /** An original creation, not generated with AI: the site's lists and the tale's page flag it. */
  original?: boolean;
}

/** A picture at one width, in pixels. */
export interface SizedPicture {
  width: number;
  url: string;
}

/**
 * How a book is bound: the cloth, the drawing (no lettering in it) and how the title is set over
 * it, as real text in the reader's language. Sizes and places are shares of the cover's width and
 * height, so the volume is the same at every size.
 */
export interface CoverDesign {
  /** Colour of the cloth, under the drawing and on the edges. */
  cloth: string;
  /** Colour of the title. */
  ink: string;
  lettering: "brush" | "serif";
  /** The drawing, 4:5, narrowest first. */
  art?: readonly SizedPicture[];
  /** Title box (left, top, width) and type size, in % of the cover's width (top: of its height). */
  title: { left: number; top: number; width: number; size: number; tilt?: number };
}

/** The first scene of a tale as a picture: landscape and portrait. */
export interface OpeningPicture {
  wide: string;
  tall: string;
}

export interface BookContext {
  /** Story in the current reading language (Kréyòl when the tale has no such file). */
  story: Story;
  page: number;
  bubble: Bubble;
  /**
   * The world says how much of its files has arrived (0 to 1), for the reader's percentage; from 0
   * at once. Resolves when that is on the screen: awaited before a long build. A world with no file
   * of its own never calls it.
   */
  loading?(share: number): Promise<void>;
}

export interface BookHandle {
  /** Target page; the world animates towards it. */
  setPage(index: number): void;
  setStory(story: Story): void;
  /** The reading card was hidden ("scène seule") or shown again; a world framed around it may reframe. */
  setCardHidden?(hidden: boolean): void;
  /** Must stop the render loop and release GPU resources. */
  dispose(): void;
}

export interface BookWorld {
  mount(container: HTMLElement, ctx: BookContext): BookHandle | Promise<BookHandle>;
}

/** The tale in the reading language. */
export interface ImmersiveText {
  story: Story;
}

/** What the shell gives a world that brings its own reading interface. */
export interface ImmersiveContext {
  /** Leaves the tale, as the shell's own way back does. */
  exit(): void;
  /** The book's `story/*.md` in the shell's current reading language. */
  text: ImmersiveText;
}

export interface ImmersiveHandle {
  /** The reader switched language: same page, same scene, only the text changes. */
  setText(text: ImmersiveText): void;
  /** Must stop the render loop, timers, listeners and sound, and release GPU resources. */
  dispose(): void;
}

/**
 * A world that owns its page text, page controls and sound: the shell adds only the transitions,
 * Escape back to the library and its language switch, never the rest of its reading UI.
 */
export interface ImmersiveWorld {
  mount(container: HTMLElement, ctx: ImmersiveContext): ImmersiveHandle | Promise<ImmersiveHandle>;
}

export interface BookManifest {
  id: string;
  order: number;
  ready: boolean;
  card: BookCard;
  /** The bound volume shown on the shelves; a plain cloth one with the title when absent. */
  cover?: CoverDesign;
  /**
   * The tale's own first scene, without its text, for a landscape and a portrait screen: the page
   * the opening book ends on, then what covers the reader until the scene itself is drawn.
   */
  opening?: OpeningPicture;
  /** Lazy world module; its import also pulls the book's theme.css. Absent when !ready. */
  world?: () => Promise<{ default: BookWorld }>;
  /** Lazy world with its own reading interface, used instead of `world`; it still reads story/*.md. */
  immersive?: () => Promise<{ default: ImmersiveWorld }>;
}

/** Identity helper giving type checking to a book's `book.ts`. */
export function defineBook(manifest: BookManifest): BookManifest {
  return manifest;
}

/** Identity helper giving type checking to a book's world module. */
export function defineWorld(world: BookWorld): BookWorld {
  return world;
}

/** Identity helper giving type checking to an immersive world module. */
export function defineImmersive(world: ImmersiveWorld): ImmersiveWorld {
  return world;
}
