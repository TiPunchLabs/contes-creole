import { describe, expect, it } from "vitest";
import type { Stories, Story } from "./contract";
import { readingLangs, storyFor } from "./languages";

const story = (lang: Story["lang"]): Story => ({ lang, title: "Liv", pages: [] });

describe("reading languages", () => {
  it("offers Kréyòl alone when there is no translation", () => {
    expect(readingLangs({ gcf: story("gcf") })).toEqual(["gcf"]);
  });

  it("offers one language per story file, in the order of the switch", () => {
    const stories: Stories = { gcf: story("gcf"), fr: story("fr"), en: story("en") };
    expect(readingLangs({ ...stories, es: story("es") })).toEqual(["gcf", "fr", "en", "es"]);
    expect(readingLangs(stories)).toEqual(["gcf", "fr", "en"]);
  });

  it("uses Kréyòl for any missing language", () => {
    const stories: Stories = { gcf: story("gcf"), fr: story("fr") };
    expect(storyFor(stories, "fr").lang).toBe("fr");
    expect(storyFor(stories, "en").lang).toBe("gcf");
  });
});
