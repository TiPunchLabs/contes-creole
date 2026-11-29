// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { registry } from "@app/registry";
import { treeSlots } from "@tree/invitation";
import { LANG_KEY, getLang, onLang, resetLang, setLang } from "./lang";
import { mountPage, siteFooter, siteNav } from "./layout";
import { readRequest, treeHref, withoutRead } from "./links";
import { homeView, sectionCards, taleShelf } from "./pages/home";
import { applySearch, libraryView, matches } from "./pages/library";
import { soonView } from "./pages/soon";
import { bindParallax, depthAllowed, liveTreeAllowed } from "./parallax";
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
    icon: "<path d='M0 0'/>",
    text: {
      fr: { nav: "Démo", title: "Rubrique démo", description: "Une phrase.", action: "Ouvrir" },
      gcf: { nav: "Démo", title: "Ribrik démo", description: "On fraz.", action: "Ouvè" },
    },
  };
  const sections = [...SECTIONS, demo];

  it("puts an added section in the menu, the home cards and the footer", () => {
    const chrome = { lang: "fr" as const, sections };
    expect(hrefs(dom(siteNav(chrome)), ".site-menu a")).toContain("/demo/");
    expect(hrefs(dom(siteFooter(chrome)), ".footer-col:first-of-type a")).toContain("/demo/");
    const cards = dom(sectionCards("fr", sections));
    expect(hrefs(cards, ".rubrique")).toContain("/demo/");
    expect(cards.textContent).toContain("Rubrique démo");
    const home = dom(homeView(chrome));
    expect(hrefs(home, ".rubrique")).toEqual(sections.map((s) => s.route));
    // The menu ends on its one primary action, the tree; the footer keeps the list's order.
    expect(hrefs(home, ".site-menu a")).toEqual([
      ...sections.filter((s) => !s.primary).map((s) => s.route),
      "/arbre/",
    ]);
    expect(hrefs(home, ".site-menu a.site-action")).toEqual(["/arbre/"]);
    expect(hrefs(home, "footer nav[aria-label] a")).toEqual(sections.map((s) => s.route));
  });

  it("lists the tales in the footer's own column, each leading to its card in the tree", () => {
    const footer = dom(siteFooter({ lang: "fr" }));
    expect(hrefs(footer, "nav[aria-labelledby] a")).toEqual([
      ...TALES.tales.map((tale) => treeHref(tale.id)),
      treeHref(TALES.next.id),
    ]);
  });

  it("frames every section page with the same sky, earth band and footer as the home", () => {
    const pages = [
      dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" })),
      ...SECTIONS.filter((s) => s.id === "lexique" || s.id === "a-propos").map((section) =>
        dom(soonView(section, { lang: "fr" })),
      ),
    ];
    for (const page of pages) {
      expect(page.querySelector(".section-sky")?.getAttribute("aria-hidden")).toBe("true");
      expect(page.querySelectorAll("main .soil .soil-roots")).toHaveLength(1);
      expect(page.querySelectorAll(".site-footer .footer-col")).toHaveLength(2);
    }
    expect(dom(homeView({ lang: "fr" })).querySelectorAll("main .soil .featured")).toHaveLength(1);
  });

  it("lists the four sections of the spec, each with both languages", () => {
    expect(SECTIONS.map((s) => s.route)).toEqual([
      "/arbre/",
      "/contes/",
      "/lexique/",
      "/a-propos/",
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
  it("lists the tree's own slots: the published books in order, then the invitation", () => {
    const slots = treeSlots(registry.books);
    expect([...TALES.tales.map((t) => t.id), TALES.next.id]).toEqual(slots.map((s) => s.id));
    expect(TALES.tales.map((t) => t.number)).toEqual(TALES.tales.map((_, i) => i + 1));
    expect(TALES.tales.map((t) => t.title)).toEqual([
      "Ti Kannot é Gwo Rako",
      "Mila et le lambi qui avait perdu son chant",
      "Mila et le calebassier magique",
    ]);
    expect(TALES.next.title).toBe("Le prochain conte");
  });

  it("feeds the home shelf and the library with that list", () => {
    const ids = [...TALES.tales.map((t) => t.id), TALES.next.id];
    expect(hrefs(dom(taleShelf(TALES)), ".shelf-tale")).toEqual(ids.map((id) => treeHref(id)));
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

describe("hero depth effect", () => {
  const hero = (): HTMLElement => {
    const el = dom(homeView({ lang: "fr" })).querySelector<HTMLElement>(".hero");
    if (!el) throw new Error("no hero");
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 500 }) as DOMRect;
    return el;
  };
  const move = (el: HTMLElement): void => {
    el.dispatchEvent(new MouseEvent("mousemove", { clientX: 1000, clientY: 500 }));
  };
  const transforms = (el: HTMLElement): string[] =>
    [...el.querySelectorAll<SVGElement>("[data-depth]")].map((layer) => layer.style.transform);

  it("slides each plane by its depth, the closer the further, and comes back", () => {
    const el = hero();
    bindParallax(el, () => false);
    move(el);
    expect(transforms(el)).toEqual([
      "translate(-6.0px, -2.1px)",
      "translate(-12.0px, -4.2px)",
      "translate(-18.0px, -6.3px)",
      "translate(-28.0px, -9.8px)",
      "translate(-46.0px, -16.1px)",
    ]);
    el.dispatchEvent(new MouseEvent("mouseleave"));
    expect(transforms(el)).toEqual(["", "", "", "", ""]);
  });

  it.each(["(prefers-reduced-motion: reduce)", "(hover: none)", "(pointer: coarse)"])(
    "stays still under %s",
    (query) => {
      const el = hero();
      bindParallax(el, (asked) => asked === query);
      move(el);
      expect(transforms(el)).toEqual(["", "", "", "", ""]);
      expect(depthAllowed((asked) => asked === query)).toBe(false);
    },
  );

  it("hides the landscape from assistive technology", () => {
    const arts = [...hero().querySelectorAll(".hero-art")];
    expect(arts).toHaveLength(2);
    for (const art of arts) expect(art.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("live tree in the hero", () => {
  const WELCOME = [
    "(pointer: fine)",
    "(hover: hover)",
    "(prefers-reduced-motion: no-preference)",
    "(min-width: 1000px)",
  ];

  it("comes only with a mouse, motion welcome and a wide window", () => {
    expect(liveTreeAllowed((query) => WELCOME.includes(query))).toBe(true);
    for (const missing of WELCOME)
      expect(liveTreeAllowed((query) => query !== missing && WELCOME.includes(query))).toBe(false);
    // A phone, a touch screen, reduced motion: none of the four holds.
    expect(liveTreeAllowed(() => false)).toBe(false);
  });

  it("keeps the drawn flamboyant as the hero, with a place for the scene between the planes", () => {
    const el = dom(homeView({ lang: "fr" }));
    expect(el.querySelector(".hero")?.classList.contains("is-live")).toBe(false);
    expect(el.querySelectorAll(".hero-art .hero-tree-art")).toHaveLength(1);
    const slot = el.querySelector(".hero-stage-slot");
    expect(slot?.previousElementSibling?.classList.contains("hero-art")).toBe(true);
    expect(slot?.nextElementSibling?.classList.contains("hero-front")).toBe(true);
    expect(slot?.childElementCount).toBe(0);
  });

  it("marks the hero once the scene has taken the drawn tree's place", () => {
    const el = dom(homeView({ lang: "fr" }, { live: true }));
    expect(el.querySelector(".hero")?.classList.contains("is-live")).toBe(true);
  });
});

describe("links to the tree", () => {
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

describe("home", () => {
  it("offers the tree and the library, and the first tale in both languages", () => {
    const home = dom(homeView({ lang: "fr" }));
    expect(hrefs(home, ".hero-cta a")).toEqual(["/arbre/", "/contes/"]);
    expect(hrefs(home, ".featured-tale a")).toEqual([
      "/arbre/?conte=ti-kannot&lire=gcf",
      "/arbre/?conte=ti-kannot&lire=fr",
      "/arbre/?conte=ti-kannot",
    ]);
    expect(home.querySelectorAll("h1")).toHaveLength(1);
    expect(home.querySelector(".rubriques-grow")).toBeNull();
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

  it("leads to the about page to propose a tale and to the tree to stroll", () => {
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "" }));
    expect(library.querySelector(".tale-next a")?.getAttribute("href")).toBe("/a-propos/");
    expect(library.querySelector(".library-stroll")?.getAttribute("href")).toBe("/arbre/");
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
    expect(hrefs(aboutPage, ".soon a")).toContain("/contes-des-classes/");
  });
});
