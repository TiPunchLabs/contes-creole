// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { registry } from "@app/registry";
import { treeSlots } from "@tree/slots";
import { STILLS, TALL_QUERY, bindCoverTap, bindSceneTap, heroScene, liveTreeMode } from "./hero";
import { LANG_KEY, getLang, onLang, resetLang, setLang } from "./lang";
import { accent, mountPage, siteFooter, siteNav } from "./layout";
import { readRequest, taleOf, treeHref, withoutRead } from "./links";
import { homeView, taleStack } from "./pages/home";
import { applySearch, libraryView, matches } from "./pages/library";
import { aboutView } from "./pages/about";
import { notFoundView } from "./pages/notfound";
import { taleLangs, taleView } from "./pages/tale";
import { applyWords, lexiconView, tabAfter, wordMatches } from "./pages/lexicon";
import { soonView } from "./pages/soon";
import { PROVERBS, WORDS, readProverbs, readWords } from "./lexicon";
import { SECTIONS, sectionAt, taleIdAt, taleRoute, type Section } from "./sections";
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

  it("credits TiPunchLabs in the footer: its mark and its name, one link to its site", () => {
    const credit = dom(siteFooter({ lang: "fr" })).querySelectorAll(".footer-credit a");
    expect(credit).toHaveLength(1);
    const link = credit[0] as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("https://xgueret.tipunchlabs.fr/");
    expect(link.rel).toBe("noopener");
    expect(link.textContent).toMatch(/^tipunchlabs/);
    // The credit is the mark and the name alone.
    expect(link.closest("p")?.textContent).toBe(link.textContent);
    const mark = link.querySelector("img");
    expect(mark?.getAttribute("alt")).toBe("");
    expect([mark?.getAttribute("width"), mark?.getAttribute("height")]).toEqual(["40", "32"]);
  });

  it("lists the tales in the footer's own column, each leading to its card in the tree", () => {
    const footer = dom(siteFooter({ lang: "fr" }));
    expect(hrefs(footer, "nav[aria-labelledby] a")).toEqual(
      TALES.tales.map((tale) => treeHref(tale.id)),
    );
  });

  it("frames every section page with the same head and footer", () => {
    const pages = [
      dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" })),
      dom(lexiconView({ lang: "fr" }, { tab: "mots", query: "" })),
      dom(aboutView({ lang: "fr" })),
    ];
    for (const page of pages) {
      expect(page.querySelectorAll("header.page-head .site-nav")).toHaveLength(1);
      expect(page.querySelectorAll("header.page-head h1 .accent")).toHaveLength(1);
      expect(page.querySelectorAll("main#contenu")).toHaveLength(1);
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
    expect(dom(taleStack(TALES, "fr")).textContent).not.toContain("Le prochain conte");
  });

  it("feeds the home's stack of tales and the library with that list", () => {
    const ids = TALES.tales.map((t) => t.id);
    // Each card opens its tale in the tree, in the site's language.
    expect(hrefs(dom(taleStack(TALES, "gcf")), ".stack-card")).toEqual(
      ids.map((id) => treeHref(id, "gcf")),
    );
    expect(hrefs(dom(homeView({ lang: "fr" })), ".stack-card")).toEqual(
      ids.map((id) => treeHref(id, "fr")),
    );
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

  it("shows a tale's hook once it has one, and nothing in its place before", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(library.querySelector(".tale-hook")).toBeNull();
    const hooked = { tales: [{ ...TALES.tales[0], hook: "Une accroche." }] };
    const withHook = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "", tales: hooked }));
    expect(withHook.querySelector(".tale-hook")?.textContent).toBe("Une accroche.");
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
  const MOTION = "(prefers-reduced-motion: no-preference)";
  const DESK = ["(pointer: fine)", "(hover: hover)", "(min-width: 1000px)"];

  it("starts the live tree unasked with a mouse and a wide window, when asked on a phone", () => {
    expect(liveTreeMode((query) => query === MOTION || DESK.includes(query))).toBe("eager");
    // A phone, a touch screen, a narrow window: the tree is there, started by the visitor.
    expect(liveTreeMode((query) => query === MOTION)).toBe("asked");
    for (const missing of DESK)
      expect(liveTreeMode((query) => query !== missing && [MOTION, ...DESK].includes(query))).toBe(
        "asked",
      );
    // Reduced motion: the still picture, whatever the device.
    expect(liveTreeMode((query) => DESK.includes(query))).toBe("none");
    expect(liveTreeMode(() => false)).toBe("none");
  });

  describe("the framed scene as a way into the tree", () => {
    /** A home page with the frame's tap bound, and the presses its button received. */
    const scene = (): { frame: HTMLElement; link: HTMLElement; presses: () => number } => {
      const page = document.createElement("div");
      page.innerHTML = homeView({ lang: "fr" });
      document.body.replaceChildren(page);
      bindSceneTap(page);
      const link = page.querySelector<HTMLElement>(".hero-cta a")!;
      let count = 0;
      link.addEventListener("click", (event) => {
        count += 1;
        event.preventDefault();
      });
      return { frame: page.querySelector<HTMLElement>(".hero-still")!, link, presses: () => count };
    };
    const at = (x: number, y: number, more: MouseEventInit = {}): MouseEventInit => ({
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      ...more,
    });

    it("presses the labelled button on a click or a tap of the frame", () => {
      const { frame, presses } = scene();
      frame.dispatchEvent(new MouseEvent("pointerdown", at(200, 120)));
      frame.dispatchEvent(new MouseEvent("click", at(203, 118)));
      expect(presses()).toBe(1);
    });

    it("leaves a drag and a click with a modifier key alone", () => {
      const { frame, presses } = scene();
      frame.dispatchEvent(new MouseEvent("pointerdown", at(200, 120)));
      frame.dispatchEvent(new MouseEvent("click", at(260, 120)));
      frame.dispatchEvent(new MouseEvent("pointerdown", at(200, 120)));
      frame.dispatchEvent(new MouseEvent("click", at(200, 120, { ctrlKey: true })));
      expect(presses()).toBe(0);
    });

    it("adds no control: the frame is neither a link nor a button, and holds none", () => {
      const { frame, link, presses } = scene();
      const box = frame.closest(".hero-scene")!;
      expect(box.matches("a, button, [role], [tabindex]")).toBe(false);
      expect(box.querySelector("a, button, [role], [tabindex]")).toBeNull();
      // A click on the button itself is its own, not doubled by the frame.
      link.dispatchEvent(new MouseEvent("click", at(10, 10)));
      expect(presses()).toBe(1);
    });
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

describe("section pages: headings on two lines, no character", () => {
  it("puts the end of each heading in the accent colour, on its own line", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(library.querySelector("h1")?.textContent).toBe("Bibliothèque de contes");
    expect(library.querySelector("h1 .accent")?.textContent).toBe("de contes");
    const lexicon = dom(lexiconView({ lang: "fr" }, { tab: "mots", query: "" }));
    expect(lexicon.querySelector("h1 .accent")?.textContent).toBe("proverbes");
    const about = dom(aboutView({ lang: "fr" }));
    expect(about.querySelector("h1")?.textContent).toBe("À propos du projet");
    expect(about.querySelector("h1 .accent")?.textContent).toBe("du projet");
    expect(accent("Lexique")).toBe('<span class="accent">Lexique</span>');
    expect(accent("a <b>")).toBe('a <span class="accent">&lt;b&gt;</span>');
    expect(accent("un deux trois", "deux trois")).toBe('un <span class="accent">deux trois</span>');
    // A tail the text does not end with falls back to the last word.
    expect(accent("un deux trois", "quatre")).toBe('un deux <span class="accent">trois</span>');
  });

  it("shows no picture of the tree and no character on these pages", () => {
    for (const page of [
      libraryView({ lang: "fr" }, { reading: "fr", query: "" }),
      lexiconView({ lang: "fr" }, { tab: "mots", query: "" }),
      aboutView({ lang: "fr" }),
    ]) {
      expect(page).not.toContain("/hero/");
      expect(page).not.toContain("/characters/");
    }
  });

  it("draws its line drawings as decoration", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    const drawings = [...library.querySelectorAll("svg.drawing")];
    expect(drawings.length).toBeGreaterThanOrEqual(4);
    for (const drawing of drawings) expect(drawing.getAttribute("aria-hidden")).toBe("true");
    expect(library.querySelector(".tale-feature .drawing-boat")).not.toBeNull();
    expect(library.querySelector('[data-tale="mila"] .drawing-shell')).not.toBeNull();
    expect(
      library.querySelector('[data-tale="mila-calebassier"] .drawing-calabash'),
    ).not.toBeNull();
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

  it("gives every tale of the home's stack a link that opens it to read, in the site's language", () => {
    for (const lang of ["fr", "gcf"] as const) {
      const home = dom(homeView({ lang }));
      const ways = [...home.querySelectorAll<HTMLAnchorElement>(".tile-library .stack-card")];
      expect(ways.map((a) => readRequest(new URL(a.href, "http://x").search))).toEqual(
        TALES.tales.map((tale) => ({ taleId: tale.id, lang })),
      );
    }
  });

  it("makes a tale's cover in the library press that tale's reading link, once", () => {
    const page = document.createElement("div");
    page.innerHTML = libraryView({ lang: "fr" }, { reading: "gcf", query: "" });
    document.body.replaceChildren(page);
    bindCoverTap(page);
    const pressed: string[] = [];
    page.addEventListener("click", (event) => {
      const link = (event.target as Element).closest("a");
      if (link) pressed.push(link.getAttribute("href") ?? "");
      event.preventDefault();
    });
    const first = TALES.tales[0];
    page
      .querySelector<HTMLElement>(".book")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(pressed).toEqual([treeHref(first.id, "gcf")]);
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

  it("leads from the tiles to the library, each tale opened in the tree, and the lexicon", () => {
    const home = dom(homeView({ lang: "fr" }));
    expect([...home.querySelectorAll(".tile h2")].map((h) => h.textContent)).toEqual([
      "Bibliothèque",
      "Lexique et proverbes",
    ]);
    expect(hrefs(home, ".tile h2 a")).toEqual(["/contes/", "/lexique/"]);
    expect(hrefs(home, ".tile-library .stack-card")).toEqual(
      TALES.tales.map((tale) => treeHref(tale.id, "fr")),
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

describe("library: the mockup's blocks", () => {
  it("puts the first tale forward as a book and lists the others as rows", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(library.querySelector(".page-head .search input")?.getAttribute("placeholder")).toBe(
      "Rechercher un conte",
    );
    expect(library.querySelector(".page-head label")?.textContent).toBe("Rechercher un conte");
    const list = [...library.querySelectorAll<HTMLElement>(".library-list > [data-tale]")];
    expect(list.map((el) => el.className)).toEqual(["tale-feature", "tale-row", "tale-row"]);
    expect(list[0].querySelector(".book-title")?.textContent).toBe("Ti Kannot é Gwo Rako");
    expect(list[0].querySelector("a.btn.tale-read")?.textContent).toBe("Lire le conte");
    expect(list[1].querySelector("h2 .accent")?.textContent).toBe("chant");
    expect(list[2].querySelector("h2 .accent")?.textContent).toBe("magique");
    expect(hrefs(library, ".tale-tree")).toEqual(TALES.tales.map((tale) => treeHref(tale.id)));
  });
});

describe("lexicon", () => {
  const view = (tab: "mots" | "proverbes" = "mots"): HTMLElement =>
    dom(lexiconView({ lang: "fr" }, { tab, query: "" }));

  it("shows the search field, the two tabs and the mockup's words", () => {
    const page = view();
    expect(page.querySelector(".search input")?.getAttribute("placeholder")).toBe(
      "Rechercher un mot",
    );
    const tabs = [...page.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Mots", "Proverbes"]);
    expect(tabs.map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(tabs.map((tab) => tab.getAttribute("tabindex"))).toEqual(["0", "-1"]);
    for (const tab of tabs)
      expect(page.querySelector(`#${tab.getAttribute("aria-controls")}`)).not.toBeNull();
    expect(
      [...page.querySelectorAll("#panneau-mots .word")].map((w) =>
        w.textContent?.replace(/\s+/g, " ").trim(),
      ),
    ).toEqual(["“ fèy feuille", "“ kont conte", "“ pyébwa arbre"]);
    expect(page.querySelector(".word dt")?.getAttribute("lang")).toBe("gcf");
    expect(page.querySelector(".lexicon-all a")?.textContent).toBe("Voir tous les mots");
  });

  it("puts the first word that answers the search forward, and says when none does", () => {
    const page = view();
    applyWords(page, "");
    const feature = (): string | undefined =>
      page.querySelector<HTMLElement>(".word.is-feature")?.dataset.word;
    const shown = (): (string | undefined)[] =>
      [...page.querySelectorAll<HTMLElement>("#panneau-mots .word")]
        .filter((w) => !w.hidden)
        .map((w) => w.dataset.word);
    expect(feature()).toBe("fèy");
    expect(shown()).toEqual(WORDS.map((w) => w.gcf));
    applyWords(page, "ARBRE");
    expect(shown()).toEqual(["pyébwa"]);
    expect(feature()).toBe("pyébwa");
    expect(page.querySelector<HTMLElement>(".lexicon-empty")?.hidden).toBe(true);
    applyWords(page, "zzz");
    expect(shown()).toEqual([]);
    expect(page.querySelector<HTMLElement>(".lexicon-empty")?.hidden).toBe(false);
    expect(wordMatches(WORDS[0], "fey")).toBe(true);
  });

  it("lists the owner's three proverbs, letter for letter, each with its literal line and its moral", () => {
    expect(PROVERBS).toEqual([
      {
        gcf: "Se an lanmen ka lave lot",
        literal: "c'est une main qui lave l'autre",
        moral: "Il faut savoir s'aider les uns les autres !",
      },
      {
        gcf: "Kabrit aw ka fè bèf",
        literal: "ton cabri fait des bœufs",
        moral: "les choses avancent !",
      },
      {
        gcf: "Lanmou a pa zaboka",
        literal: "l'amour n'est pas un avocat",
        moral: "le vrai amour ne meurt pas",
      },
    ]);
    const page = view("proverbes");
    expect(page.querySelector<HTMLElement>("#panneau-mots")?.hidden).toBe(true);
    expect(page.querySelector<HTMLElement>("#panneau-proverbes")?.hidden).toBe(false);
    expect(page.querySelector(".lexicon-soon")).toBeNull();
    const rows = [...page.querySelectorAll("#panneau-proverbes .proverb")];
    expect(rows.map((row) => row.querySelector("dt")?.textContent)).toEqual(
      PROVERBS.map((proverb) => proverb.gcf),
    );
    expect(rows.every((row) => row.querySelector("dt")?.getAttribute("lang") === "gcf")).toBe(true);
    expect(
      [...rows[1].querySelectorAll("dd p")].map((line) => line.textContent?.replace(/\s+/g, " ")),
    ).toEqual(["Traduction littérale ton cabri fait des bœufs", "Morale les choses avancent !"]);
    expect(rows[1].querySelectorAll('dd [lang="fr"]')).toHaveLength(2);
  });

  describe("content files (content/lexique/*.yaml)", () => {
    it("holds the words and the proverbs: every field filled, no entry twice", () => {
      expect(WORDS.length).toBeGreaterThan(0);
      expect(PROVERBS.length).toBeGreaterThan(0);
      for (const word of WORDS) expect([word.gcf, word.fr].every((text) => text.trim())).toBe(true);
      for (const proverb of PROVERBS)
        expect([proverb.gcf, proverb.literal, proverb.moral].every((text) => text.trim())).toBe(
          true,
        );
      const twice = (texts: string[]): boolean =>
        new Set(texts.map((text) => text.toLocaleLowerCase("fr"))).size !== texts.length;
      expect(twice(WORDS.map((word) => word.gcf))).toBe(false);
      expect(twice(PROVERBS.map((proverb) => proverb.gcf))).toBe(false);
    });

    it("reads an added entry as the page will show it", () => {
      const words = readWords([
        { kreyol: "fèy", francais: "feuille" },
        { kreyol: " dlo ", francais: "eau" },
      ]);
      expect(words[1]).toEqual({ gcf: "dlo", fr: "eau" });
      expect(readProverbs([{ kreyol: "A", litteral: "b", morale: "c" }])).toEqual([
        { gcf: "A", literal: "b", moral: "c" },
      ]);
    });

    it("refuses a faulty file, naming the entry: missing or empty field, unknown field, entry twice", () => {
      expect(() => readWords({ kreyol: "fèy" }, "mots.yaml")).toThrow("mots.yaml: a list");
      expect(() => readWords([{ kreyol: "fèy" }], "mots.yaml")).toThrow(
        "mots.yaml, entry 1: « francais » is missing or empty",
      );
      expect(() => readWords([{ kreyol: "fèy", francais: "  " }], "mots.yaml")).toThrow("entry 1");
      expect(() => readWords([{ kreyol: "fèy", francais: "feuille", note: "x" }])).toThrow(
        "unknown field note",
      );
      expect(() =>
        readWords([
          { kreyol: "fèy", francais: "feuille" },
          { kreyol: "Fèy", francais: "feuillage" },
        ]),
      ).toThrow("entry 2: « Fèy » is there twice");
      expect(() => readProverbs([{ kreyol: "A", litteral: "b" }])).toThrow("« morale »");
      expect(() => readProverbs(["A"])).toThrow("entry 1");
    });
  });

  it("moves between the tabs with the arrow keys, round the list", () => {
    expect(tabAfter("mots", "ArrowRight")).toBe("proverbes");
    expect(tabAfter("proverbes", "ArrowRight")).toBe("mots");
    expect(tabAfter("mots", "ArrowLeft")).toBe("proverbes");
    expect(tabAfter("mots", "Enter")).toBeNull();
  });
});

describe("about", () => {
  it("says what the site is and offers the two ways to contribute", () => {
    const about = dom(aboutView({ lang: "fr" }));
    expect(about.querySelector(".page-motto")?.textContent).toBe("Chaque feuille est un conte.");
    expect(about.querySelector(".about-tile p")?.textContent).toBe(
      "Pyébwa a Konesans réunit des contes à lire en créole guadeloupéen et en français.",
    );
    expect(about.querySelector(".about-more")?.textContent).toBe(STRINGS.fr.lede);
    expect(about.querySelector(".contribute h2")?.textContent).toBe("Contribuer");
    const cards = [...about.querySelectorAll<HTMLAnchorElement>(".contribute-card")];
    expect(cards.map((card) => card.getAttribute("href"))).toEqual([
      "https://xgueret.tipunchlabs.fr/#tp-contact",
      "/en-classe/",
    ]);
    expect(cards[0].textContent).toBe("Signaler une correction (s'ouvre dans un nouvel onglet)");
    expect(cards[0].target).toBe("_blank");
    expect(cards[1].textContent).toBe("Proposer une contribution");
    expect(dom(aboutView({ lang: "gcf" })).querySelector(".page-motto")?.textContent).toBe(
      "Chak fèy sé on kont.",
    );
  });
});

describe("about: the site in four answers", () => {
  it("says who, what, for whom and under which licence, in French", () => {
    for (const lang of ["fr", "gcf"] as const) {
      const facts = dom(aboutView({ lang })).querySelector(".about-facts");
      expect(facts?.getAttribute("lang")).toBe("fr");
      expect([...(facts?.querySelectorAll("dt") ?? [])].map((dt) => dt.textContent)).toEqual([
        "Qui\u00a0?",
        "Quoi\u00a0?",
        "Pour qui\u00a0?",
        "Licence",
      ]);
      expect(hrefs(facts as Element, "a")).toEqual([
        "https://xgueret.tipunchlabs.fr/",
        "https://creativecommons.org/licenses/by-nc/4.0/deed.fr",
      ]);
    }
  });
});

describe("a tale's own page", () => {
  it("has its address under the library", () => {
    expect(taleRoute("mila")).toBe("/contes/mila/");
    expect(taleIdAt("/contes/mila/")).toBe("mila");
    expect(taleIdAt("/contes/mila")).toBe("mila");
    expect(taleIdAt("/contes/mila/index.html")).toBe("mila");
    expect(taleIdAt("/contes/")).toBeUndefined();
    expect(taleIdAt("/lexique/mila/")).toBeUndefined();
    expect(taleIdAt("/contes/mila/suite/")).toBeUndefined();
  });

  it("is reached from the tale's number in the library", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(hrefs(library, ".tale-meta .tale-page-link")).toEqual(
      TALES.tales.map((tale) => taleRoute(tale.id)),
    );
  });

  it("gives the title, the way to read in each language and how the tale opens, word for word", async () => {
    for (const tale of TALES.tales) {
      const stories = await registry.loadStories(tale.id);
      const langs = taleLangs(stories);
      const page = dom(taleView({ lang: "fr" }, tale, stories));
      expect(page.querySelectorAll("header.page-head .site-nav")).toHaveLength(1);
      expect(page.querySelector("h1")?.textContent).toBe(tale.title);
      expect(page.querySelector("h1")?.getAttribute("lang")).toBe(tale.lang);
      expect(page.querySelector(".kicker a")?.getAttribute("href")).toBe("/contes/");
      expect(hrefs(page, ".tale-go a")).toEqual([
        ...langs.map((lang) => treeHref(tale.id, lang)),
        treeHref(tale.id),
      ]);
      const openings = [...page.querySelectorAll(".tale-opening")];
      expect(openings.map((opening) => opening.getAttribute("lang"))).toEqual(langs);
      openings.forEach((opening, index) => {
        const first = stories[langs[index]]?.pages[0];
        expect(opening.querySelector("h2")?.textContent).toBe(first?.title);
        expect([...opening.querySelectorAll("p")].map((p) => p.textContent)).toEqual(
          first?.blocks.map((block) => block.text),
        );
      });
    }
  });
});

describe("the page of an unknown address", () => {
  it("says so in French with a Kréyòl line, and leads back by absolute addresses", () => {
    for (const lang of ["fr", "gcf"] as const) {
      const page = dom(notFoundView({ lang }));
      expect(page.querySelector("h1")?.textContent).toBe("Page introuvable");
      expect(page.querySelector("h1")?.getAttribute("lang")).toBe("fr");
      const line = page.querySelector(".page-motto");
      expect(line?.getAttribute("lang")).toBe("gcf");
      expect(line?.textContent).toBe(STRINGS.gcf.noResult);
      expect(hrefs(page, ".not-found .actions a")).toEqual(["/", "/contes/", "/arbre/"]);
      for (const href of hrefs(page, "a")) expect(href).toMatch(/^(\/|https:\/\/|#)/);
    }
  });
});

describe("a section still to come", () => {
  it("says soon on the shared template, with the ways to the tales", () => {
    const demo: Section = {
      id: "demo",
      route: "/demo/",
      text: {
        fr: { nav: "Démo", title: "Rubrique démo", description: "Une phrase." },
        gcf: { nav: "Démo", title: "Ribrik démo", description: "On fraz." },
      },
    };
    const page = dom(soonView(demo, { lang: "fr", sections: [...SECTIONS, demo] }));
    expect(page.querySelector("h1")?.textContent).toBe("Rubrique démo");
    expect(page.querySelector(".soon-badge")?.textContent).toBe("Bientôt");
    expect(hrefs(page, ".soon a")).toEqual(["/contes/", "/arbre/"]);
    expect(page.querySelector("main .band a")?.getAttribute("href")).toBe("/en-classe/");
  });
});
