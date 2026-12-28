import { build } from "vite";
import { describe, expect, it } from "vitest";
import { createConfig } from "../../vite.config.ts";
import { BRAND_NAME } from "../shared/brand.ts";
import { SECTIONS } from "./sections.ts";

/** A section that exists only as a configuration entry: no file of its own anywhere. */
const DEMO = {
  id: "demo",
  route: "/demo/",
  text: {
    fr: {
      nav: "Démo",
      title: "Rubrique démo",
      description: 'Une "phrase" & plus.',
    },
    gcf: { nav: "Démo", title: "Ribrik démo", description: "On fraz." },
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
    expect(html).toContain(`<title>Rubrique démo — ${BRAND_NAME}</title>`);
    expect(html).toContain('content="Une &quot;phrase&quot; &amp; plus."');
    // The page loads the shared section script and styles, the same as the other sections do.
    const script = /<script type="module"[^>]* src="\/([^"]+)"/.exec(html)?.[1];
    expect(script && files.has(script)).toBe(true);
    expect(html).toMatch(/<link rel="stylesheet"[^>]* href="\/assets\/[^"]+\.css"/);
    // Its content is written into the page as built, and its head names its own address.
    expect(html).toContain(
      '<link rel="canonical" href="https://contes-creoles.tipunchlabs.fr/demo/">',
    );
    expect(html).toMatch(/<div id="page">[\s\S]*<h1>Rubrique démo<\/h1>/);
    expect(String(files.get("sitemap.xml").source)).toContain(
      "<loc>https://contes-creoles.tipunchlabs.fr/demo/</loc>",
    );
  }, 60000);

  it("emits one page per route and nothing of the shared template itself", async () => {
    const files = await emitted(SECTIONS);
    const pages = [...files.keys()].filter((name) => name.endsWith(".html")).sort();
    expect(pages).toEqual([
      "404.html",
      "a-propos/index.html",
      "arbre/index.html",
      "contact/index.html",
      "contact/merci/index.html",
      "contes/index.html",
      "contes/marchande-vents/index.html",
      "contes/mila-calebassier/index.html",
      "contes/mila-nwel/index.html",
      "contes/mila/index.html",
      "contes/ti-kannot/index.html",
      "en-classe/index.html",
      "index.html",
      "lire/index.html",
      "proverbes/index.html",
    ]);
    expect(String(files.get("a-propos/index.html").source)).not.toContain("__SECTION_");
    expect(String(files.get("contes/mila/index.html").source)).not.toContain("__TALE_");

    // The files fetched while a book opens: all there, its world among them, no other tale's cover.
    for (const id of ["marchande-vents", "mila", "mila-calebassier", "mila-nwel", "ti-kannot"]) {
      const list = JSON.parse(String(files.get(`contes/${id}/fichiers.json`).source));
      expect(list.filter((name) => !files.has(name.slice(1)))).toEqual([]);
      expect(list.some((name) => /\/world-[^/]+\.js$/.test(name))).toBe(true);
      expect(list.filter((name) => /\/(360|720|wide|tall)-/.test(name))).toEqual([]);
    }
  }, 60000);

  it("delivers every page readable and findable before any script runs", async () => {
    const files = await emitted(SECTIONS);
    const html = (name) => String(files.get(name).source);
    const pages = [...files.keys()].filter((name) => name.endsWith(".html"));
    const unlisted = [
      "404.html",
      "arbre/index.html",
      "contact/merci/index.html",
      "lire/index.html",
    ];
    const indexable = pages.filter((name) => !unlisted.includes(name));
    const heads = indexable.map((name) => ({
      name,
      title: /<title>([^<]*)<\/title>/.exec(html(name))?.[1],
      description: /<meta\s+name="description"\s+content="([^"]*)"/.exec(html(name))?.[1],
      canonical: /<link rel="canonical" href="([^"]*)">/.exec(html(name))?.[1],
    }));
    expect(new Set(heads.map((head) => head.title)).size).toBe(indexable.length);
    expect(new Set(heads.map((head) => head.description)).size).toBe(indexable.length);
    for (const head of heads)
      expect(head.canonical).toBe(
        `https://contes-creoles.tipunchlabs.fr/${head.name.replace(/index\.html$/, "")}`,
      );
    for (const name of pages) {
      const page = html(name);
      expect(page).toContain('<link rel="icon" href="/favicon.ico"');
      expect(page).toContain('<link rel="apple-touch-icon"');
      expect(page).toContain('<link rel="manifest" href="/site.webmanifest">');
      // No address of the source tree is left in a page written at build time.
      expect(page).not.toContain("/src/");
      expect(page).not.toContain("%BRAND%");
      const h1 = page.match(/<h1[\s>]/g) ?? [];
      expect(h1).toHaveLength(name === "arbre/index.html" ? 0 : 1);
    }
    for (const name of indexable) {
      const page = html(name);
      expect(page).toContain(
        'property="og:image" content="https://contes-creoles.tipunchlabs.fr/og/',
      );
      expect(page).toContain('name="twitter:card" content="summary_large_image"');
      const data = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(page)?.[1];
      expect(() => JSON.parse(data)).not.toThrow();
    }

    // The 404 page: out of the search engines and the sitemap, every address absolute.
    const notFound = html("404.html");
    expect(notFound).toContain('<meta name="robots" content="noindex">');
    expect(notFound).not.toContain('rel="canonical"');
    expect(notFound).not.toContain("application/ld+json");
    expect(notFound.match(/(?:href|src)="(?!\/|https:\/\/|#)[^"]*"/g)).toBeNull();

    // The sitemap lists the pages to be found, as built.
    const locs = [...String(files.get("sitemap.xml").source).matchAll(/<loc>([^<]*)<\/loc>/g)];
    expect(locs.map((loc) => loc[1]).sort()).toEqual(heads.map((head) => head.canonical).sort());
    expect(String(files.get("robots.txt").source)).toContain(
      "Sitemap: https://contes-creoles.tipunchlabs.fr/sitemap.xml",
    );
    expect(String(files.get("llms.txt").source)).toMatch(new RegExp(`^# ${BRAND_NAME}\n`));

    // Netlify registers a form from the page as built.
    expect(html("contact/index.html")).toMatch(
      /<form[^>]* name="contact"[^>]* data-netlify="true"/,
    );
    // The home says what the site is, before its books and any script.
    expect(html("index.html")).toMatch(
      /réunit des contes inspirés de la culture antillaise[\s\S]*class="shelf"/,
    );
    // The reader needs scripts: its text is there for a reader without them.
    expect(html("lire/index.html")).toMatch(/<noscript>[\s\S]*href="\/contes\/ti-kannot\/"/);
    for (const name of unlisted) {
      expect(html(name)).toContain('<meta name="robots" content="noindex">');
      expect(html(name)).not.toContain('rel="canonical"');
    }
    // A tale's page carries its title and how it opens, in every language.
    const tale = html("contes/ti-kannot/index.html");
    expect(tale).toMatch(/<h1 lang="gcf">/);
    for (const lang of ["gcf", "fr", "en", "es"])
      expect(tale).toContain(`<section class="tale-opening" lang="${lang}"`);
    expect(tale).toContain('"@type":"Book"');
  }, 60000);

  it("ships nothing of the former 3D tree, and a light page at its address", async () => {
    const files = await emitted(SECTIONS);
    const names = [...files.keys()].join("\n");
    expect(names).not.toMatch(/hero|konteur|bricolage|figtree/i);
    /** Every script a page loads before anything is asked of it. */
    const scripts = (page) =>
      [...String(files.get(page).source).matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map(
        (match) => match[1],
      );
    const size = (page) =>
      scripts(page).reduce((sum, name) => sum + files.get(name).code.length, 0);
    expect(size("arbre/index.html")).toBeLessThan(8000);
    // No site page loads Three.js, before or after a click: only the reader's worlds do.
    for (const page of ["index.html", "contes/index.html"])
      for (const name of scripts(page)) expect(files.get(name).code).not.toContain("WebGLRenderer");
  }, 60000);
});
