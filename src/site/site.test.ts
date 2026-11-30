// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { registry } from "@app/registry";
import { treeSlots } from "@tree/slots";
import { STILLS, TALL_QUERY, heroScene, liveTreeAllowed } from "./hero";
import { LANG_KEY, getLang, onLang, resetLang, setLang } from "./lang";
import { accent, mountPage, siteFooter, siteNav } from "./layout";
import { readRequest, taleOf, treeHref, withoutRead } from "./links";
import { homeView, taleStack } from "./pages/home";
import { applySearch, libraryView, matches } from "./pages/library";
import { soonView } from "./pages/soon";
import { SECTIONS, sectionAt, type Section } from "./sections";
import { STRINGS } from "./strings";
import { TALES, taleList } from "./tales";

/** Parses a view into a detached element. */
function dom(html: string): HTMLElement {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el;
}

const hrefs = (el: ParentNode, selector: string): (string | null)[] =>
  [...el.querySelectorAll(selector)].map((a) => a.getAttribute("href"));

beforeEach(() => {
  localStorage.clear();
  resetLang();
  document.documentElement.lang = "";
  document.body.replaceChildren();
});

describe("sections: one config entry", () => {
  const demo: Section = {
    id: "demo",
    route: "/demo/",
    menu: true,
    text: {
      fr: { nav: "Démo", title: "Rubrique démo", description: "Une phrase." },
      gcf: { nav: "Démo", title: "Ribrik démo", description: "On fraz." },
    },
  };
  const sections = [...SECTIONS, demo];

  it("puts an added section in the menu and the footer", () => {
    const chrome = { lang: "fr" as const, sections };
    expect(hrefs(dom(siteNav(chrome)), ".site-menu a")).toContain("/demo/");
    expect(hrefs(dom(siteFooter(chrome)), ".footer-col:first-of-type a")).toContain("/demo/");
    const home = dom(homeView(chrome));
    expect(hrefs(home, ".site-menu a")).toEqual(sections.filter((s) => s.menu).map((s) => s.route));
    expect(hrefs(home, "footer nav[aria-label] a")).toEqual(sections.map((s) => s.route));
  });

  it("keeps the mockup's menu: library, lexicon, classes; the rest is in the footer", () => {
    const nav = dom(siteNav({ lang: "fr" }));
    expect([...nav.querySelectorAll(".site-links a")].map((a) => a.textContent)).toEqual([
      "Bibliothèque",
      "Lexique",
      "En classe",
    ]);
    expect(nav.querySelector(".site-brand")?.textContent).toBe("Pyébwa a Konesans");
    expect(nav.querySelector(".site-brand .accent")?.textContent).toBe("Konesans");
    expect(nav.querySelectorAll(".site-lang button")).toHaveLength(2);
    const footer = hrefs(dom(siteFooter({ lang: "fr" })), "nav[aria-label] a");
    expect(footer).toContain("/a-propos/");
    expect(footer).toContain("/arbre/");
  });

  it("lists the tales in the footer's own column, each leading to its card in the tree", () => {
    const footer = dom(siteFooter({ lang: "fr" }));
    expect(hrefs(footer, "nav[aria-labelledby] a")).toEqual(
      TALES.tales.map((tale) => treeHref(tale.id)),
    );
  });

  it("frames every section page with the same head, closing band and footer", () => {
    const pages = [
      dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" })),
      ...SECTIONS.filter((s) => s.id === "lexique" || s.id === "a-propos").map((section) =>
        dom(soonView(section, { lang: "fr" })),
      ),
    ];
    for (const page of pages) {
      expect(page.querySelectorAll("header.page-head h1 .accent")).toHaveLength(1);
      expect(page.querySelectorAll("main .band")).toHaveLength(1);
      expect(page.querySelectorAll(".site-footer .footer-col")).toHaveLength(2);
    }
  });

  it("lists the sections, each with both languages", () => {
    expect(SECTIONS.map((s) => s.route)).toEqual([
      "/contes/",
      "/lexique/",
      "/en-classe/",
      "/a-propos/",
      "/arbre/",
    ]);
    for (const section of SECTIONS)
      for (const lang of ["fr", "gcf"] as const)
        for (const text of Object.values(section.text[lang])) expect(text).not.toBe("");
  });

  it("finds a section by its path, with or without the closing slash", () => {
    expect(sectionAt("/lexique")?.id).toBe("lexique");
    expect(sectionAt("/lexique/")?.id).toBe("lexique");
    expect(sectionAt("/lexique/index.html")?.id).toBe("lexique");
    expect(sectionAt("/")).toBeUndefined();
  });

  it("marks the current section in the menu", () => {
    const nav = dom(siteNav({ lang: "fr", current: "contes" }));
    const current = nav.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].getAttribute("href")).toBe("/contes/");
  });
});

describe("tales: one source", () => {
  it("lists the tree's own slots: the published books in order, and no invitation", () => {
    const slots = treeSlots(registry.books);
    expect(TALES.tales.map((t) => t.id)).toEqual(slots.map((s) => s.id));
    expect(TALES.tales.map((t) => t.number)).toEqual(TALES.tales.map((_, i) => i + 1));
    expect(TALES.tales.map((t) => t.title)).toEqual([
      "Ti Kannot é Gwo Rako",
      "Mila et le lambi qui avait perdu son chant",
      "Mila et le calebassier magique",
    ]);
    expect(dom(taleStack(TALES)).textContent).not.toContain("Le prochain conte");
  });

  it("feeds the home's stack of tales and the library with that list", () => {
    const ids = TALES.tales.map((t) => t.id);
    expect(hrefs(dom(taleStack(TALES)), ".stack-card")).toEqual(ids.map((id) => treeHref(id)));
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(
      [...library.querySelectorAll<HTMLElement>("[data-tale]")].map((c) => c.dataset.tale),
    ).toEqual(TALES.tales.map((t) => t.id));
  });

  it("follows the books it is given: a new published book appears, a pending one does not", () => {
    const book = (id: string, order: number, ready: boolean) => ({
      id,
      order,
      ready,
      card: { title: id, sub: "", theme: "", hook: ready ? "Une accroche." : undefined },
    });
    const list = taleList([book("a", 1, true), book("b", 2, false), book("c", 3, true)]);
    expect(list.tales.map((t) => [t.id, t.number])).toEqual([
      ["a", 1],
      ["c", 2],
    ]);
    expect(list.tales[0].hook).toBe("Une accroche.");
  });

  it("shows a visible placeholder where a tale has no hook yet", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    const hook = library.querySelector(".tale-hook");
    expect(hook?.textContent).toBe(STRINGS.fr.hookMissing);
    expect(hook?.classList.contains("is-missing")).toBe(true);
  });
});

describe("language: global, stored, on <html lang>", () => {
  it("starts in French and sets the document language", () => {
    expect(getLang()).toBe("fr");
    expect(document.documentElement.lang).toBe("fr");
  });

  it("stores a change, sets <html lang> and tells the listeners", () => {
    const seen: string[] = [];
    onLang((lang) => seen.push(lang));
    setLang("gcf");
    expect(localStorage.getItem(LANG_KEY)).toBe("gcf");
    expect(document.documentElement.lang).toBe("gcf");
    expect(seen).toEqual(["gcf"]);
  });

  it("reads the stored choice on the next page", () => {
    localStorage.setItem(LANG_KEY, "gcf");
    expect(getLang()).toBe("gcf");
    expect(document.documentElement.lang).toBe("gcf");
  });

  it("ignores a stored value that is not a site language", () => {
    localStorage.setItem(LANG_KEY, "en");
    expect(getLang()).toBe("fr");
  });

  it("re-renders a mounted page in the chosen language, from its switch", () => {
    const root = document.body.appendChild(document.createElement("div"));
    mountPage(root, (chrome) => homeView(chrome));
    expect(root.querySelector(".hero-cta a")?.textContent).toContain(STRINGS.fr.exploreTree);
    root.querySelector<HTMLButtonElement>('[data-lang="gcf"]')?.click();
    expect(root.querySelector(".hero-cta a")?.textContent).toContain(STRINGS.gcf.exploreTree);
    expect(root.querySelector('[data-lang="gcf"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.lang).toBe("gcf");
  });
});

describe("language after a back navigation", () => {
  /** What the browser fires when it shows a page again; `persisted`: from its back/forward cache. */
  const pageshow = (persisted: boolean): void => {
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
  };

  it("shows the home in Kréyòl when Kréyòl was chosen on the library before going back", () => {
    const home = document.body.appendChild(document.createElement("div"));
    mountPage(home, (chrome) => homeView(chrome));
    expect(document.documentElement.lang).toBe("fr");
    // The library, a page of its own, stores the choice; this page's memory still says French.
    localStorage.setItem(LANG_KEY, "gcf");
    pageshow(true);
    expect(document.documentElement.lang).toBe("gcf");
    expect(getLang()).toBe("gcf");
    expect(home.querySelector(".hero-cta a")?.textContent).toContain(STRINGS.gcf.exploreTree);
    expect(home.querySelector('[data-lang="gcf"]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps the page's other listeners informed, and leaves a first display alone", () => {
    const root = document.body.appendChild(document.createElement("div"));
    const seen: string[] = [];
    onLang((lang) => seen.push(lang));
    mountPage(root, (chrome) => homeView(chrome));
    localStorage.setItem(LANG_KEY, "gcf");
    pageshow(false);
    expect(seen).toEqual([]);
    pageshow(true);
    pageshow(true);
    expect(seen).toEqual(["gcf"]);
  });
});

describe("mobile menu", () => {
  it("opens and closes with aria-expanded and a matching label; Escape closes it", () => {
    const root = document.body.appendChild(document.createElement("div"));
    mountPage(root, (chrome) => homeView(chrome));
    const toggle = (): HTMLButtonElement => {
      const button = root.querySelector<HTMLButtonElement>(".site-menu-toggle");
      if (!button) throw new Error("no menu button");
      return button;
    };
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(toggle().getAttribute("aria-label")).toBe("Ouvrir le menu");
    expect(toggle().getAttribute("aria-controls")).toBe("site-menu");
    toggle().click();
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(toggle().getAttribute("aria-label")).toBe("Fermer le menu");
    expect(root.querySelector("#site-menu")?.hasAttribute("data-open")).toBe(true);
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
  });
});

describe("hero: the tree scene, still then live", () => {
  const WELCOME = [
    "(pointer: fine)",
    "(hover: hover)",
    "(prefers-reduced-motion: no-preference)",
    "(min-width: 1000px)",
  ];

  it("brings the live tree only with a mouse, motion welcome and a wide window", () => {
    expect(liveTreeAllowed((query) => WELCOME.includes(query))).toBe(true);
    for (const missing of WELCOME)
      expect(liveTreeAllowed((query) => query !== missing && WELCOME.includes(query))).toBe(false);
    // A phone, a touch screen, reduced motion: none of the four holds.
    expect(liveTreeAllowed(() => false)).toBe(false);
  });

  it("opens on a still picture of the scene, with the live tree's slot in the same frame", () => {
    const frame = dom(homeView({ lang: "fr" })).querySelector(".hero-scene .hero-frame");
    const still = frame?.querySelector<HTMLImageElement>("picture img.hero-still");
    expect(still?.getAttribute("alt")).toBe("");
    expect(still?.getAttribute("fetchpriority")).toBe("high");
    expect(frame?.querySelector(".hero-stage-slot")?.childElementCount).toBe(0);
  });

  it("serves the square picture to phones and portrait windows, the wide one elsewhere", () => {
    const sources = [...dom(heroScene()).querySelectorAll("source")];
    expect(sources.map((source) => [source.media, source.type])).toEqual([
      [TALL_QUERY, "image/avif"],
      [TALL_QUERY, "image/webp"],
      ["", "image/avif"],
      ["", "image/webp"],
    ]);
    expect(sources[0].getAttribute("srcset")).toBe(
      STILLS.tall.widths.map((w) => `/hero/tree-tall-${w}.avif ${w}w`).join(", "),
    );
    expect(sources[3].getAttribute("srcset")).toBe(
      STILLS.wide.widths.map((w) => `/hero/tree-wide-${w}.webp ${w}w`).join(", "),
    );
  });

  it("frames the scene and puts the way into the tree on the frame's edge", () => {
    const home = dom(homeView({ lang: "fr" }));
    const view = home.querySelector(".hero .hero-view");
    expect(view?.querySelectorAll(".hero-scene")).toHaveLength(1);
    expect(hrefs(home, ".hero-view .hero-cta a")).toEqual(["/arbre/"]);
    expect(view?.querySelector(".hero-cta a")?.textContent).toBe("Explorer l'arbre en 3D");
    expect(home.querySelector("picture.character")).toBeNull();
  });
});

describe("section pages: Konpè Lapen and Konpè Zanba as guides", () => {
  const about = SECTIONS.find((section) => section.id === "a-propos") as Section;
  const lexicon = SECTIONS.find((section) => section.id === "lexique") as Section;
  const pages = {
    contes: () => dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" })),
    lexique: () => dom(soonView(lexicon, { lang: "fr" })),
    "a-propos": () => dom(soonView(about, { lang: "fr" })),
  };
  const names = (el: ParentNode, selector: string): (string | undefined)[] =>
    [...el.querySelectorAll<HTMLImageElement>(`${selector} img`)].map(
      (img) => /characters\/([a-z-]+)-\d+\.webp$/.exec(img.getAttribute("src") ?? "")?.[1],
    );

  it("heads each page with its guide, and no picture of the tree", () => {
    expect(names(pages.contes(), ".page-head .page-guide")).toEqual(["lapen-hello"]);
    expect(names(pages.lexique(), ".page-head .page-guide")).toEqual(["zanba-cheer"]);
    expect(names(pages["a-propos"](), ".page-head .page-guide")).toEqual(["lapen-hello"]);
    for (const page of Object.values(pages)) expect(page().innerHTML).not.toContain("/hero/");
  });

  it("puts the last word of each heading in the accent colour", () => {
    expect(pages.contes().querySelector("h1")?.textContent).toBe("Bibliothèque de contes");
    expect(pages.contes().querySelector("h1 .accent")?.textContent).toBe("contes");
    expect(accent("Lexique")).toBe('<span class="accent">Lexique</span>');
    expect(accent("a <b>")).toBe('a <span class="accent">&lt;b&gt;</span>');
  });

  it("serves the pictures as decoration, sized, in AVIF and WebP at three widths", () => {
    const el = pages.contes();
    const pictures = el.querySelectorAll("picture.character");
    expect(pictures).toHaveLength(1);
    for (const picture of pictures) {
      expect(picture.closest("[aria-hidden=true]")).not.toBeNull();
      const img = picture.querySelector("img");
      expect(img?.getAttribute("alt")).toBe("");
      expect(Number(img?.getAttribute("width"))).toBeGreaterThan(0);
      expect(Number(img?.getAttribute("height"))).toBeGreaterThan(0);
      const types = [...picture.querySelectorAll("source")].map((source) => source.type);
      expect(types).toEqual(["image/avif", "image/webp"]);
      expect(picture.querySelector("source")?.getAttribute("srcset")?.split(", ")).toHaveLength(3);
    }
  });
});

describe("links to the tree", () => {
  it("tells the links the home's live tree answers in place: plain, or resting on a tale", () => {
    expect(taleOf(new URL(treeHref(), "http://x").search)).toBeNull();
    expect(taleOf(new URL(treeHref("mila"), "http://x").search)).toBe("mila");
    // A link that opens a tale to read it is the tree page's own to answer.
    expect(taleOf(new URL(treeHref("mila", "fr"), "http://x").search)).toBeUndefined();
    expect(taleOf("?lite=1")).toBeUndefined();
  });

  it("gives every tale of the home's stack a link the live tree answers like the plain one", () => {
    const home = dom(homeView({ lang: "fr" }));
    const ways = [...home.querySelectorAll<HTMLAnchorElement>(".tile-library .stack-card")];
    expect(ways.map((a) => taleOf(new URL(a.href, "http://x").search))).toEqual(
      TALES.tales.map((tale) => tale.id),
    );
  });

  it("builds the plain, centred and reading links", () => {
    expect(treeHref()).toBe("/arbre/");
    expect(treeHref("mila")).toBe("/arbre/?conte=mila");
    expect(treeHref("mila", "fr")).toBe("/arbre/?conte=mila&lire=fr");
  });

  it("reads a reading request, and only that", () => {
    expect(readRequest("?conte=mila&lire=fr")).toEqual({ taleId: "mila", lang: "fr" });
    expect(readRequest("?conte=mila&lire=gcf")).toEqual({ taleId: "mila", lang: "gcf" });
    expect(readRequest("?conte=mila")).toBeNull();
    expect(readRequest("?lire=fr")).toBeNull();
    expect(withoutRead("?conte=mila&lire=fr")).toBe("?conte=mila");
    expect(withoutRead("?lire=fr")).toBe("");
  });
});

describe("home: the mockup's blocks, in its order", () => {
  it("stacks the motto, the framed scene, the two tiles and the classes' band", () => {
    const home = dom(homeView({ lang: "fr" }));
    const blocks = [
      ...home.querySelectorAll(".site-nav, .hero-text, .hero-view, .tiles, .band, .site-footer"),
    ];
    expect(blocks.map((block) => block.classList[block.classList.length - 1])).toEqual([
      "site-nav",
      "hero-text",
      "hero-view",
      "tiles",
      "band",
      "site-footer",
    ]);
    expect(home.querySelectorAll("h1")).toHaveLength(1);
    expect(home.querySelector("h1")?.textContent).toBe("Chak fèy sé on kont.");
    expect(home.querySelector("h1 .accent")?.textContent).toBe("on kont.");
    expect(home.querySelector(".hero-gloss")?.textContent).toBe("Chaque feuille est un conte.");
  });

  it("leads from the tiles to the library, each tale's card and the lexicon", () => {
    const home = dom(homeView({ lang: "fr" }));
    expect([...home.querySelectorAll(".tile h2")].map((h) => h.textContent)).toEqual([
      "Bibliothèque",
      "Lexique et proverbes",
    ]);
    expect(hrefs(home, ".tile h2 a")).toEqual(["/contes/", "/lexique/"]);
    expect(hrefs(home, ".tile-library .stack-card")).toEqual(
      TALES.tales.map((tale) => treeHref(tale.id)),
    );
    expect(home.querySelector(".stack-title")?.textContent).toBe("Ti Kannot é Gwo Rako");
  });

  it("closes on the classes' band, in French whatever the language, leading to their page", () => {
    for (const lang of ["fr", "gcf"] as const) {
      const band = dom(homeView({ lang })).querySelector("main .band");
      expect(band?.getAttribute("lang")).toBe("fr");
      expect(band?.querySelector("h2")?.textContent).toBe(
        "Et si le prochain conte venait de votre classe\u00a0?",
      );
      expect(band?.querySelector("h2 .accent")?.textContent).toBe("votre classe");
      expect(band?.querySelector("a")?.getAttribute("href")).toBe("/en-classe/");
      expect(band?.querySelector("a")?.textContent).toBe("En classe");
    }
  });

  it("names the tiles in Kréyòl when the site is in Kréyòl", () => {
    const home = dom(homeView({ lang: "gcf" }));
    expect([...home.querySelectorAll(".tile h2")].map((h) => h.textContent)).toEqual([
      "Bibliyotèk",
      "Mo é pwovèb",
    ]);
  });
});

describe("library", () => {
  it("opens the tales in the reading language, with the button in that language", () => {
    const fr = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(fr.querySelector(".tale-read")?.textContent).toBe("Lire le conte");
    expect(fr.querySelector(".tale-read")?.getAttribute("href")).toBe(
      "/arbre/?conte=ti-kannot&lire=fr",
    );
    const gcf = dom(libraryView({ lang: "fr" }, { reading: "gcf", query: "" }));
    expect(gcf.querySelector(".tale-read")?.textContent).toBe("Li kont-la");
    expect(gcf.querySelector(".tale-read")?.getAttribute("href")).toBe(
      "/arbre/?conte=ti-kannot&lire=gcf",
    );
    expect(gcf.querySelector('[data-reading="gcf"]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("filters by title, theme or subtitle, without accents or case", () => {
    const [kannot, lambi] = TALES.tales;
    expect(matches(kannot, "KANNOT")).toBe(true);
    expect(matches(kannot, "eau")).toBe(true);
    expect(matches(kannot, "larivye")).toBe(true);
    expect(matches(kannot, "mila")).toBe(false);
    expect(matches(lambi, "mila mer")).toBe(true);
    expect(matches(lambi, "")).toBe(true);
  });

  it("hides the cards that do not match and says when none does", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    const shown = (): (string | undefined)[] =>
      [...library.querySelectorAll<HTMLElement>("[data-tale]")]
        .filter((card) => !card.hidden)
        .map((card) => card.dataset.tale);
    applySearch(library, "mila");
    expect(shown()).toEqual(["mila", "mila-calebassier"]);
    expect(library.querySelector<HTMLElement>(".library-empty")?.hidden).toBe(true);
    applySearch(library, "zzz");
    expect(shown()).toEqual([]);
    expect(library.querySelector<HTMLElement>(".library-empty")?.hidden).toBe(false);
  });

  it("leads to the classes' page to propose a tale and to the tree to stroll", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(library.querySelector(".tale-next a")?.getAttribute("href")).toBe("/en-classe/");
    expect(library.querySelector("main .band a")?.getAttribute("href")).toBe("/arbre/");
    expect(library.querySelector("main .band h2")?.textContent).toBe(STRINGS.fr.strollTitle);
  });
});

describe("sections still to come", () => {
  it("says soon on the shared template, and marks the about text as a placeholder", () => {
    const lexique = sectionAt("/lexique/");
    const about = sectionAt("/a-propos/");
    if (!lexique || !about) throw new Error("missing sections");
    const page = dom(soonView(lexique, { lang: "fr" }));
    expect(page.querySelector("h1")?.textContent).toBe("Lexique et proverbes");
    expect(page.querySelector(".soon-badge")?.textContent).toBe("Bientôt");
    expect(page.querySelector(".soon-missing")).toBeNull();
    expect(page.querySelector('[aria-current="page"]')?.getAttribute("href")).toBe("/lexique/");
    const aboutPage = dom(soonView(about, { lang: "fr" }));
    expect(aboutPage.querySelector(".soon-missing")?.textContent).toBe(STRINGS.fr.aboutMissing);
    expect(hrefs(aboutPage, ".soon a")).toContain("/en-classe/");
    expect(aboutPage.querySelector(".soon-intro")?.textContent).toBe(STRINGS.fr.lede);
  });
});
