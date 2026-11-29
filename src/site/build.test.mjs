import { build } from "vite";
import { describe, expect, it } from "vitest";
import { createConfig } from "../../vite.config.ts";
import { SECTIONS } from "./sections.ts";

/** A section that exists only as a configuration entry: no file of its own anywhere. */
const DEMO = {
  id: "demo",
  route: "/demo/",
  icon: '<path d="M4 4H32V32H4Z"/>',
  text: {
    fr: {
      nav: "Démo",
      title: "Rubrique démo",
      description: 'Une "phrase" & plus.',
      action: "Ouvrir",
    },
    gcf: { nav: "Démo", title: "Ribrik démo", description: "On fraz.", action: "Ouvè" },
  },
};

/** Builds the site for a section list, in memory; returns the emitted files by name. */
async function emitted(sections) {
  const { output } = await build({
    ...createConfig(sections),
    configFile: false,
    logLevel: "silent",
    build: { write: false },
  });
  return new Map(output.map((file) => [file.fileName, file]));
}

describe("production build", () => {
  it("gives a section added to the list alone a working page", async () => {
    const files = await emitted([...SECTIONS, DEMO]);
    const page = files.get("demo/index.html");
    expect(page).toBeDefined();
    const html = String(page.source);
    expect(html).toContain("<title>Rubrique démo — Pyébwa a Konesans</title>");
    expect(html).toContain('content="Une &quot;phrase&quot; &amp; plus."');
    // The page loads the shared section script and styles, the same as the other sections do.
    const script = /<script type="module"[^>]* src="\/([^"]+)"/.exec(html)?.[1];
    expect(script && files.has(script)).toBe(true);
    expect(html).toMatch(/<link rel="stylesheet"[^>]* href="\/assets\/[^"]+\.css"/);
    expect(html).toBe(
      String(files.get("lexique/index.html").source)
        .replace("Lexique et proverbes", "Rubrique démo")
        .replace(
          "Les mots et les expressions kréyòl croisés dans les contes.",
          "Une &quot;phrase&quot; &amp; plus.",
        ),
    );
  }, 60000);

  it("emits one page per route and nothing of the shared template itself", async () => {
    const files = await emitted(SECTIONS);
    const pages = [...files.keys()].filter((name) => name.endsWith(".html")).sort();
    expect(pages).toEqual([
      "a-propos/index.html",
      "arbre/index.html",
      "contes-des-classes/index.html",
      "contes/index.html",
      "index.html",
      "lexique/index.html",
    ]);
    expect(String(files.get("a-propos/index.html").source)).not.toContain("__SECTION_");
  }, 60000);
});
