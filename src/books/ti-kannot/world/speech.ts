import type { Lang, Story } from "@app/contract";

export type CharacterName = "bird" | "crab";

/** What each one says on a page that gives it no line. */
const CALLS: Record<Lang, Record<CharacterName, string>> = {
  gcf: { crab: "Grrr…", bird: "Tchip tchip !" },
  fr: { crab: "Grrr…", bird: "Tchip tchip !" },
  en: { crab: "Grrr…", bird: "Tweet tweet!" },
  es: { crab: "Grrr…", bird: "¡Pío, pío!" },
};

/** Dialogue lines of a page, without their leading dash. */
export function dialogueLines(story: Story, page: number): string[] {
  return (story.pages[page]?.blocks ?? [])
    .filter((b) => b.kind === "dialogue")
    .map((b) => b.text.replace(/^–\s*/, ""));
}

/** v13 rule: Gwo Rako speaks first when present and Ti Kannot answers; otherwise their call. */
export function lineFor(name: CharacterName, lines: string[], lang: Lang): string {
  return lines[name === "crab" ? 0 : 1] ?? lines[0] ?? CALLS[lang][name];
}
