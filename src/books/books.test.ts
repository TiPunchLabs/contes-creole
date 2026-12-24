import { parseNotes } from "@app/language/parse";
import { LANGS, type LanguageNotes, type Stories, type Story } from "@app/contract";
import { registry } from "@app/registry";
import { describe, expect, it } from "vitest";
import tiKannotNotes from "../../docs/explanations/ti-kannot/langue/fr.md?raw";
import calebassierBrief from "../../docs/missions/2026-11-23-mila-calebassier/brief/data/story.fr.json";
import nwelGcf from "./mila-nwel/story/gcf.md?raw";
import calebassierGcf from "./mila-calebassier/story/gcf.md?raw";

const storyFolders = new Set(
  Object.keys(import.meta.glob("./*/story/gcf.md")).map((p) => p.split("/")[1]),
);
const stagings = import.meta.glob<{ STAGING: Record<string, unknown> }>("./*/staging.ts", {
  eager: true,
});
const notesFolders = new Set(
  Object.keys(import.meta.glob("./*/langue/fr.md")).map((p) => p.split("/")[1]),
);

/** Folds spacing (incl. no-break spaces) and apostrophes so quotes compare on words only. */
const normalize = (text: string): string => text.replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

describe("books", () => {
  it("have unique ids and order values", () => {
    const { books } = registry;
    expect(new Set(books.map((b) => b.id)).size).toBe(books.length);
    expect(new Set(books.map((b) => b.order)).size).toBe(books.length);
  });

  describe.each(registry.books.map((b) => [b.id, b] as const))("%s", (id, book) => {
    it("is enterable only with a world, a cover, a story and a staging", () => {
      if (!book.ready || book.immersive) return;
      expect(book.world).toBeTypeOf("function");
      expect(book.cover).toBeDefined();
      expect(storyFolders.has(id)).toBe(true);
      expect(stagings[`./${id}/staging.ts`]).toBeDefined();
    });

    it("brings its own reading interface with a cover and a story, without a staging", () => {
      if (!book.ready || !book.immersive) return;
      expect(book.immersive).toBeTypeOf("function");
      expect(book.cover).toBeDefined();
      expect(book.world).toBeUndefined();
      expect(storyFolders.has(id)).toBe(true);
      expect(stagings[`./${id}/staging.ts`]).toBeUndefined();
    });

    it("shares its page ids across languages and labels every Kréyòl page of the shared card", async () => {
      if (!storyFolders.has(id)) return;
      const stories = await registry.loadStories(id);
      const ids = stories.gcf.pages.map((p) => p.id);
      for (const translation of [stories.fr, stories.en, stories.es]) {
        if (translation) expect(translation.pages.map((p) => p.id)).toEqual(ids);
      }
      // Labels are the shared reading card's kicker; a book with its own interface has none.
      if (!book.immersive) expect(stories.gcf.pages.every((p) => p.label !== "")).toBe(true);
      const staging = stagings[`./${id}/staging.ts`];
      if (staging) expect(Object.keys(staging.STAGING).sort()).toEqual([...ids].sort());
    });

    it("tells the same tale in the four languages, paragraph for paragraph", async () => {
      if (!book.ready) return;
      const stories = await registry.loadStories(id);
      /** A page as the kinds of its paragraphs. */
      const shape = (story?: Story): string[] =>
        (story?.pages ?? []).map((page) => `${page.id} ${page.blocks.map((b) => b.kind).join()}`);
      for (const lang of LANGS) expect(stories[lang]?.lang, lang).toBe(lang);
      expect(shape(stories.en), "en").toEqual(shape(stories.fr));
      expect(shape(stories.es), "es").toEqual(shape(stories.fr));
    });

    it("quotes its language examples verbatim from its Kréyòl pages", async () => {
      if (!notesFolders.has(id)) return;
      const [stories, notes] = await Promise.all([
        registry.loadStories(id),
        registry.loadNotes(id),
      ]);
      expect(notes).not.toBeNull();
      expectQuoted(stories, notes);
    });
  });
});

/** Every Kréyòl example of `notes` appears word for word on its source page of the tale. */
function expectQuoted(stories: Stories, notes: LanguageNotes | null): void {
  const pages = new Map(
    stories.gcf.pages.map((p) => [
      p.id,
      normalize([p.title, p.label, ...p.blocks.map((b) => b.text)].join(" ")),
    ]),
  );
  for (const note of notes?.notes ?? []) {
    for (const example of [...note.examples, ...(note.moreExamples ?? [])]) {
      const page = pages.get(example.pageId);
      expect(page, `${note.id}: unknown page "${example.pageId}"`).toBeDefined();
      expect(page, `${note.id}: "${example.gcf.text}"`).toContain(normalize(example.gcf.text));
    }
  }
}

describe("ti-kannot", () => {
  it("keeps no language notes inside the tale (TKP-EDU)", () => {
    expect(notesFolders.has("ti-kannot")).toBe(false);
  });

  it("keeps its archived language notes quoted verbatim from the tale", async () => {
    const notes = parseNotes(tiKannotNotes, "docs/explanations/ti-kannot/langue/fr.md");
    expect(notes.draft).toBe(false);
    expect(notes.notes.length).toBeGreaterThan(0);
    expectQuoted(await registry.loadStories("ti-kannot"), notes);
  });
});

describe("mila", () => {
  it("tells its twelve pages in Kréyòl (owner's working translation) and in the prototype's French", async () => {
    const stories = await registry.loadStories("mila");
    expect(stories.gcf.pages.map((p) => p.title)).toEqual([
      "Koté vag-la ka pran sonmèy",
      "Vwa-la adan espiral-la",
      "Swa-la lanmè-la pé bouch a-y",
      "Chimen-la ponmoun pa té ka vwè",
      "Son a sé ti pa-la",
      "Douvan dlo-la",
      "Jaden-la ou pa ka pòté ay",
      "Séla ki ka najé ansanm",
      "Pèl a dèmen",
      "Finèt a lalin",
      "Twa vwa pou on lanmè",
      "Sa Mila pòté wouvin",
    ]);
    expect(stories.fr?.pages.map((p) => p.title)).toEqual([
      "Là où la vague s'endort",
      "La voix dans la spirale",
      "Le soir où la mer se tut",
      "Le chemin que personne ne voyait",
      "Le bruit des petits pas",
      "Le seuil de l'eau",
      "Le jardin qu'on n'emporte pas",
      "Ceux qui nagent ensemble",
      "La perle de demain",
      "La fenêtre de lune",
      "Trois voix pour une mer",
      "Ce que Mila rapporta",
    ]);
  });
});

describe("mila-calebassier", () => {
  it("tells the owner's French text word for word, twelve pages in order", async () => {
    const stories = await registry.loadStories("mila-calebassier");
    const french = stories.fr;
    expect(french?.title).toBe(calebassierBrief.title);
    expect(french?.pages.map((p) => p.id)).toEqual(calebassierBrief.pages.map((p) => p.id));
    expect(french?.pages.map((p) => p.title)).toEqual(calebassierBrief.pages.map((p) => p.title));
    expect(french?.pages.map((p) => p.blocks.map((b) => b.text))).toEqual(
      calebassierBrief.pages.map((p) => p.paragraphs),
    );
  });

  it("carries no draft marker, in the file or on any page", async () => {
    const stories = await registry.loadStories("mila-calebassier");
    expect(calebassierGcf).not.toMatch(/^draft:/m);
    expect(calebassierGcf).not.toMatch(/bwouyon|à valider/i);
    expect(stories.gcf.pages).toHaveLength(12);
    for (const page of stories.gcf.pages) expect(page.label).toBe(stories.gcf.title);
  });
});

describe("mila-nwel", () => {
  const spoken = (stories: Stories, lang: "gcf" | "fr"): string[] =>
    (stories[lang]?.pages ?? []).map((p) => p.blocks.map((b) => b.text).join("\n"));

  it("tells the owner's French text, unchanged, twelve pages in order", async () => {
    const { fr } = await registry.loadStories("mila-nwel");
    expect(fr?.pages.map((p) => p.id)).toEqual(
      Array.from({ length: 12 }, (_, i) => `p${String(i + 1).padStart(2, "0")}`),
    );
    const text = (fr?.pages ?? [])
      .map((p) => [p.title, ...p.blocks.map((b) => b.text)].join("\n"))
      .join("\n\n");
    const bytes = new TextEncoder().encode(text);
    const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    expect(digest).toBe("c49a6341b18a3b9b1a8b8473a6f5becd554b16fcb843e9b1691aa49b9dc06614");
  });

  it("sings the same words on every page, in both languages", async () => {
    const stories = await registry.loadStories("mila-nwel");
    for (const [lang, line, answer] of [
      ["fr", "Dans la nuit de Noël, une voix m’appelle", "— J’arrive !"],
      ["gcf", "Adan lannuit a Nwèl, on vwa ka kriyé-mwen", "— An ka vin !"],
    ] as const) {
      const pages = spoken(stories, lang);
      expect(pages.flatMap((p, i) => (p.includes(line) ? [i + 1] : []))).toEqual([7, 11]);
      expect(pages.flatMap((p, i) => (p.includes(answer) ? [i + 1] : []))).toEqual([8, 11]);
    }
  });

  it("puts the star on a letter its Kréyòl verse really has, and carries no draft marker", async () => {
    const pages = spoken(await registry.loadStories("mila-nwel"), "gcf");
    expect(pages[10]).toContain("Vin sizé");
    expect(pages[11]).toContain("pwen a i-la, adan « sizé »");
    expect(pages[11].endsWith("— Sizé.")).toBe(true);
    expect(nwelGcf).not.toMatch(/^draft:|bwouyon|à valider/im);
  });
});
