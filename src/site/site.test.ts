// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LANGS, type BookManifest } from "@app/contract";
import { publishedBooks, registry } from "@app/registry";
import { BRAND_NAME } from "@shared/brand";
import { hue } from "./album";
import { LANG_KEY, getLang, onLang, resetLang, setLang } from "./lang";
import { mountPage, siteFooter, siteHead, whole } from "./layout";
import { oldTreeTarget, readHref, readRequest, taleOf, withLang } from "./links";
import { LATEST_MS, OPENED_KEY, PICTURE_KEY, bindAlbums, growth, stage } from "./open-album";
import { enterTitle, wayBetween } from "./page-turn";
import { READING_KEY, keepReading, keptReading } from "./reading-lang";
import { homeView } from "./pages/home";
import { applySearch, libraryView, matches } from "./pages/library";
import { aboutView } from "./pages/about";
import { contactView, sentView } from "./pages/contact";
import { classesView } from "./pages/classes";
import { notFoundView } from "./pages/notfound";
import { taleLangs, taleView } from "./pages/tale";
import { applyWords, lexiconView, tabAfter, wordMatches } from "./pages/lexicon";
import { soonView } from "./pages/soon";
import { PROVERBS, WORDS, readProverbs, readWords } from "./lexicon";
import { SECTIONS, sectionAt, taleIdAt, taleRoute, type Section, type SiteLang } from "./sections";
import { STRINGS } from "./strings";
import { TALES, latestTales, taleList } from "./tales";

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

const texts = (el: ParentNode, selector: string): (string | undefined)[] =>
  [...el.querySelectorAll(selector)].map((node) => node.textContent?.replace(/\s+/g, " ").trim());

/** A book for a list: published unless told otherwise. */
const book = (id: string, order: number, more: Partial<BookManifest> = {}): BookManifest => ({
  id,
  order,
  ready: true,
  card: { title: `Conte ${id}`, sub: "", theme: "La mer" },
  ...more,
});
const books = (count: number): BookManifest[] =>
  Array.from({ length: count }, (_, i) => book(`c${i + 1}`, i + 1));

describe("sections: one config entry", () => {
  const demo: Section = {
    id: "demo",
    route: "/demo/",
    menu: true,
    text: {
      fr: { nav: "Démo", title: "Rubrique démo", description: "Une phrase." },
      gcf: { nav: "Démo", title: "Ribrik démo", description: "On fraz." },
      en: { nav: "Demo", title: "Demo section", description: "A sentence." },
      es: { nav: "Demo", title: "Sección demo", description: "Una frase." },
    },
  };
  const sections = [...SECTIONS, demo];

  it("puts an added section in the menu, or in the footer when it is not for the menu", () => {
    const chrome = { lang: "fr" as const, sections };
    expect(hrefs(dom(siteHead(chrome)), ".site-menu a")).toContain("/demo/");
    const apart = { lang: "fr" as const, sections: [...SECTIONS, { ...demo, menu: false }] };
    expect(hrefs(dom(siteHead(apart)), ".site-menu a")).not.toContain("/demo/");
    expect(hrefs(dom(siteFooter(apart)), ".footer-links a")).toContain("/demo/");
  });

  it("signs with the publishing house's name in real text, the emblem as decoration", () => {
    const signature = dom(siteHead({ lang: "fr" })).querySelector(".signature");
    expect(signature?.getAttribute("href")).toBe("/");
    expect(signature?.textContent).toBe(BRAND_NAME);
    expect(signature?.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it("keeps the mockup's menu; the footer holds the rest, without the tales", () => {
    const nav = dom(siteHead({ lang: "fr" }));
    expect(texts(nav, ".site-menu a")).toEqual(["Bibliothèque", "Lexique", "En classe", "Contact"]);
    expect(texts(nav, ".site-lang button")).toEqual(["KR", "FR", "EN", "ES"]);
    expect(
      [...nav.querySelectorAll(".site-lang button")].map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Kréyòl", "Français", "English", "Español"]);
    expect(nav.querySelector('[data-lang="fr"]')?.getAttribute("aria-pressed")).toBe("true");
    const footer = hrefs(dom(siteFooter({ lang: "fr" })), "nav a");
    expect(footer).toEqual([
      "/a-propos/",
      "https://creativecommons.org/licenses/by-nc/4.0/deed.fr",
    ]);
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

  it("frames every page with the same header, one heading and the same footer", () => {
    for (const lang of LANGS)
      for (const page of [
        homeView({ lang }),
        libraryView({ lang }, { reading: "fr", query: "" }),
        lexiconView({ lang }, { tab: "mots", query: "" }),
        classesView({ lang }),
        aboutView({ lang }),
        notFoundView({ lang }),
      ].map(dom)) {
        expect(page.querySelectorAll("header .site-nav")).toHaveLength(1);
        expect(page.querySelectorAll("h1")).toHaveLength(1);
        expect(page.querySelectorAll("main#contenu")).toHaveLength(1);
        expect(page.querySelectorAll(".site-footer .footer-credit")).toHaveLength(1);
        // Nothing leads to the former tree.
        expect(page.innerHTML).not.toContain("/arbre/");
      }
  });

  it("lists the sections, each in every language", () => {
    expect(SECTIONS.map((s) => s.route)).toEqual([
      "/contes/",
      "/lexique/",
      "/en-classe/",
      "/a-propos/",
      "/contact/",
      "/contact/merci/",
    ]);
    for (const section of SECTIONS)
      for (const lang of LANGS)
        for (const text of Object.values(section.text[lang])) expect(text).not.toBe("");
  });

  it("finds a section by its path, with or without the closing slash", () => {
    expect(sectionAt("/lexique")?.id).toBe("lexique");
    expect(sectionAt("/lexique/")?.id).toBe("lexique");
    expect(sectionAt("/lexique/index.html")?.id).toBe("lexique");
    expect(sectionAt("/")).toBeUndefined();
  });

  it("marks the current section in the menu", () => {
    const nav = dom(siteHead({ lang: "fr", current: "contes" }));
    const current = nav.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].getAttribute("href")).toBe("/contes/");
  });
});

describe("tales: one source", () => {
  it("lists the published books in their explicit order, numbered from 1", () => {
    expect(TALES.map((t) => t.id)).toEqual(publishedBooks(registry.books).map((b) => b.id));
    expect(TALES.map((t) => t.number)).toEqual([1, 2, 3, 4]);
    expect(TALES.map((t) => t.titles.fr.text)).toEqual([
      "Ti Kannot é Gwo Rako",
      "Mila et le lambi qui avait perdu son chant",
      "Mila et le calebassier magique",
      "Mila et le cantique oublié",
    ]);
  });

  it("shows each title as the tale's own files give it in that language", async () => {
    for (const tale of TALES) {
      const stories = await registry.loadStories(tale.id);
      for (const lang of LANGS) expect(tale.titles[lang].text).toBe(stories[lang]?.title);
    }
    const [kannot, lambi, calebassier, nwel] = TALES;
    // Ti Kannot keeps its Kréyòl title in French.
    expect(kannot.titles.fr.lang).toBe("gcf");
    expect(lambi.titles.gcf).toEqual({
      text: "Mila é lambi-la ki té pèd chanté a-y",
      lang: "gcf",
    });
    expect(calebassier.titles.gcf).toEqual({ text: "Mila é pyé kalbas majik-la", lang: "gcf" });
    expect(nwel.titles.gcf).toEqual({ text: "Mila é kantik obliyé-la", lang: "gcf" });
  });

  it("leaves pending books out, whatever the order they come in; a tie falls back on the id", () => {
    const list = taleList([
      book("z", 3),
      book("b", 2, { ready: false }),
      book("a", 3),
      book("c", 1),
    ]);
    expect(list.map((t) => [t.id, t.number])).toEqual([
      ["c", 1],
      ["a", 2],
      ["z", 3],
    ]);
  });

  it("gives a book without a cover a plain cloth one, its title in clear", () => {
    const [tale] = taleList([book("a", 1)]);
    const page = dom(homeView({ lang: "fr" }, [tale]));
    expect(page.querySelector(".volume img")).toBeNull();
    expect(page.querySelector(".volume-title")?.textContent).toBe("Conte a");
  });
});

describe("home", () => {
  it.each([
    [0, "Bientôt"],
    [1, "Le dernier conte"],
    [2, "Les deux derniers contes"],
    [3, "Les trois derniers contes"],
    [4, "Les trois derniers contes"],
    [30, "Les trois derniers contes"],
  ])("with %i tales, says « %s » and shows the last three at most", (count, heading) => {
    const tales = taleList(books(count));
    const page = dom(homeView({ lang: "fr" }, tales));
    expect(page.querySelector(".home-latest")?.textContent).toBe(heading);
    expect(page.querySelectorAll(".home-steps li")).toHaveLength(count ? 3 : 0);
    const shown = [...page.querySelectorAll<HTMLElement>("[data-tale]")].map((e) => e.dataset.tale);
    expect(shown).toEqual(
      tales
        .slice(-3)
        .reverse()
        .map((t) => t.id),
    );
    expect(page.querySelectorAll(".shelf")).toHaveLength(count ? 1 : 0);
    expect(hrefs(page, ".home-all a, .home-ways a")).toEqual([
      "/contes/",
      "/lexique/",
      "/en-classe/",
    ]);
    // The library has them all.
    const library = dom(libraryView({ lang: "fr" }, { reading: "fr", query: "", tales }));
    expect(library.querySelectorAll("[data-tale]")).toHaveLength(count);
  });

  it("opens each book in the site's language, by one link holding its whole title", () => {
    for (const lang of LANGS) {
      const page = dom(homeView({ lang }));
      const shown = TALES.slice(-3).reverse();
      expect(hrefs(page, "[data-tale] a")).toEqual(shown.map((t) => readHref(t.id, lang)));
      expect(texts(page, ".album h2")).toEqual(shown.map((t) => t.titles[lang].text));
      expect(page.querySelectorAll('.volume[aria-hidden="true"]')).toHaveLength(3);
    }
    expect(latestTales(TALES)[0]).toBe(TALES.at(-1));
  });

  it("says what the project is before the tales and how to read one after them", () => {
    for (const lang of LANGS) {
      const t = STRINGS[lang];
      const page = dom(homeView({ lang }));
      expect(texts(page, "h1")).toEqual([t.promise]);
      expect(texts(page, ".home-intro p")).toEqual([t.intro, t.animated]);
      expect(texts(page, ".home-steps h3")).toEqual(t.steps.map((step) => step.title));
      const order = [...page.querySelectorAll(".home-intro, .shelf, .home-how")];
      expect(order.map((e) => e.classList[0])).toEqual(["home-intro", "shelf", "home-how"]);
    }
  });

  it("follows the owner's mockup, in both languages", () => {
    const fr = dom(homeView({ lang: "fr" }));
    expect(texts(fr, ".theme")).toEqual(["La nuit de Noël", "Le jardin", "La mer"]);
    expect(texts(fr, ".home-all a, .home-ways a")).toEqual([
      "Voir toute la bibliothèque",
      "Lexique et proverbes",
      "En classe",
    ]);
    const gcf = dom(homeView({ lang: "gcf" }));
    expect(gcf.querySelector(".home-latest")?.textContent).toBe(STRINGS.gcf.latest[3]);
    expect(texts(gcf, ".home-ways a")[0]).toBe("Mo é pwovèb");
  });
});

describe("reading links", () => {
  it("builds a reading link and reads it back", () => {
    expect(readHref("mila", "fr")).toBe("/lire/?conte=mila&lire=fr");
    expect(readRequest("?conte=mila&lire=fr")).toEqual({ taleId: "mila", lang: "fr" });
    expect(readRequest("?conte=mila&lire=es")).toEqual({ taleId: "mila", lang: "es" });
    // The former bilingual mode: its links still open the tale, in Kréyòl.
    expect(readRequest("?conte=mila&lire=bi")).toEqual({ taleId: "mila", lang: "gcf" });
    expect(readRequest("?lire=fr")).toBeNull();
    expect(readRequest("?conte=")).toBeNull();
    expect(taleOf("/lire/?conte=mila&lire=fr")).toBe("mila");
    expect(taleOf("/contes/")).toBeUndefined();
  });

  it("opens in Kréyòl when no language, or an unknown one, is asked", () => {
    expect(readRequest("?conte=mila")).toEqual({ taleId: "mila", lang: "gcf" });
    expect(readRequest("?conte=mila&lire=xx")).toEqual({ taleId: "mila", lang: "gcf" });
  });

  it("keeps the rest of an address when the language changes", () => {
    expect(withLang("?conte=mila&lire=fr&utm_source=a", "es")).toBe(
      "?conte=mila&lire=es&utm_source=a",
    );
  });

  it.each([
    ["?conte=ti-kannot&lire=fr", "", "/lire/?conte=ti-kannot&lire=fr"],
    ["?conte=mila&lire=fr", "", "/lire/?conte=mila&lire=fr"],
    ["?conte=mila-calebassier&lire=fr", "", "/lire/?conte=mila-calebassier&lire=fr"],
    ["?conte=mila&lire=gcf", "", "/lire/?conte=mila&lire=gcf"],
    ["?conte=mila", "", "/lire/?conte=mila"],
    ["?conte=mila&lire=fr&utm_source=a", "#p", "/lire/?conte=mila&lire=fr&utm_source=a#p"],
    ["", "", "/contes/"],
    ["?lite=1", "", "/contes/?lite=1"],
    ["?conte=", "", "/contes/?conte="],
  ])("sends the former tree's %s%s to %s", (search, hash, target) => {
    expect(oldTreeTarget(search, hash)).toBe(target);
  });
});

describe("a book opening", () => {
  const view = { width: 390, height: 844 };
  const box = { left: 20, top: 300, width: 120, height: 150 };

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it("grows from the volume to the window, its picture never distorted", () => {
    const { frame, picture } = growth(box, view);
    expect(frame[0]).toBe("translate(20.00px, 300.00px) scale(0.30769, 0.17773)");
    expect(frame.at(-1)).toBe("translate(0.00px, 0.00px) scale(1.00000, 1.00000)");
    expect(picture.at(-1)).toMatch(/scale\(1\.00000, 1\.00000\)$/);
    const scales = (move: string): number[] =>
      (/scale\(([\d.]+), ([\d.]+)\)/.exec(move) ?? []).slice(1).map(Number);
    frame.forEach((move, i) => {
      const [fx, fy] = scales(move);
      const [px, py] = scales(picture[i]);
      expect(fx * px).toBeCloseTo(fy * py, 3);
    });
  });

  it.each([
    [
      "the first book of a wide screen",
      { left: 158, top: 245, width: 336, height: 420 },
      1440,
      900,
    ],
    ["the last book of a wide screen", { left: 946, top: 245, width: 336, height: 420 }, 1440, 900],
    ["a row of a phone", { left: 16, top: 409, width: 121, height: 151 }, 390, 844],
    ["a small phone", { left: 16, top: 300, width: 100, height: 125 }, 320, 568],
  ])("has room to turn its cover and stays in the window: %s", (_, box, width, height) => {
    const open = stage(box, { width, height });
    expect(open.width).toBeGreaterThanOrEqual(box.width);
    expect(open.width / open.height).toBeCloseTo(box.width / box.height, 5);
    // The cover ends its turn lying on the left of the page, 0.94 of its width away.
    expect(open.left - open.width * 0.9).toBeGreaterThan(0);
    expect(open.left + open.width).toBeLessThanOrEqual(width);
    expect(open.top).toBeGreaterThanOrEqual(0);
    expect(open.top + open.height).toBeLessThanOrEqual(height);
  });

  // A book left open by one test must not answer the keys of the next.
  afterEach(() => void dispatchEvent(new Event("pagehide")));

  /** A home page with its books bound; `finish` ends the animation. */
  function shelf(reduced = false): {
    link: HTMLElement;
    go: ReturnType<typeof vi.fn>;
    finish(): void;
  } {
    vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
    const root = document.body.appendChild(document.createElement("div"));
    root.innerHTML = homeView({ lang: "fr" });
    let finish = (): void => undefined;
    const finished = new Promise<void>((resolve) => (finish = resolve));
    HTMLElement.prototype.animate = (() => ({
      finished,
      pause() {},
      play() {},
    })) as unknown as Element["animate"];
    const go = vi.fn();
    bindAlbums(root, go);
    root.addEventListener("click", (event) => event.preventDefault());
    return { link: root.querySelector<HTMLElement>(".album")!, go, finish };
  }
  const click = (link: HTMLElement, more: MouseEventInit = {}): MouseEvent => {
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...more });
    link.dispatchEvent(event);
    return event;
  };
  const layers = (): number => document.querySelectorAll(".livre-ouvert").length;

  it("plays once, then follows the link once, even on a double click", async () => {
    const { link, go, finish } = shelf();
    click(link);
    click(link);
    expect(layers()).toBe(1);
    expect(go).not.toHaveBeenCalled();
    finish();
    await vi.waitFor(() => expect(go).toHaveBeenCalledOnce());
    expect(String(go.mock.calls[0][0])).toContain(readHref(latestTales(TALES)[0].id, "fr"));
    expect(sessionStorage.getItem(OPENED_KEY)).toBe(latestTales(TALES)[0].id);
  });

  it("follows the link anyway when the animation never ends", () => {
    vi.useFakeTimers();
    const { link, go } = shelf();
    click(link);
    vi.advanceTimersByTime(LATEST_MS);
    expect(go).toHaveBeenCalledOnce();
  });

  it("leaves a new tab and reduced motion to the plain link", () => {
    const { link, go } = shelf();
    click(link, { ctrlKey: true });
    click(link, { metaKey: true });
    expect(layers()).toBe(0);
    const calm = shelf(true);
    click(calm.link);
    expect(layers()).toBe(0);
    expect(go).not.toHaveBeenCalled();
    expect(calm.go).not.toHaveBeenCalled();
  });

  it("gives the page back on Escape, and after leaving it", async () => {
    const { link, go, finish } = shelf();
    click(link);
    dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(layers()).toBe(0);
    expect(link.querySelector<HTMLElement>(".volume")?.style.visibility).toBe("");
    expect(document.activeElement).toBe(link);
    expect(sessionStorage.getItem(OPENED_KEY)).toBeNull();
    finish();
    await Promise.resolve();
    expect(go).not.toHaveBeenCalled();
    click(link);
    expect(layers()).toBe(1);
    dispatchEvent(new Event("pagehide"));
    expect(layers()).toBe(0);
  });

  it("keeps a cover's cloth and lettering when its drawing is missing", () => {
    const { link } = shelf();
    link.querySelector(".volume img")?.dispatchEvent(new Event("error"));
    expect(link.querySelector(".volume img")).toBeNull();
    expect(link.querySelector(".volume")?.textContent).toContain(
      latestTales(TALES)[0].titles.fr.text,
    );
  });

  it("closes the book it comes back from under its picture, then gives the page back", async () => {
    sessionStorage.setItem(OPENED_KEY, "mila");
    sessionStorage.setItem(PICTURE_KEY, JSON.stringify({ id: "mila", url: "/p.webp" }));
    document.documentElement.classList.add("retour");
    const { finish } = shelf();
    await vi.waitFor(() => expect(layers()).toBe(1));
    expect(document.querySelector(".livre-page img")?.getAttribute("src")).toBe("/p.webp");
    await vi.waitFor(() =>
      expect(document.documentElement.classList.contains("retour")).toBe(false),
    );
    finish();
    await vi.waitFor(() => expect(layers()).toBe(0));
    expect(document.activeElement?.closest<HTMLElement>("[data-tale]")?.dataset.tale).toBe("mila");
    expect(
      document.querySelector<HTMLElement>('[data-tale="mila"] .volume')?.style.visibility,
    ).toBe("");
  });

  it("shows the page at once when the tale it comes back from is not on it", () => {
    sessionStorage.setItem(OPENED_KEY, "gone");
    document.documentElement.classList.add("retour");
    shelf();
    expect(document.documentElement.classList.contains("retour")).toBe(false);
    expect(layers()).toBe(0);
  });

  it("gives the focus back to the book read, once", () => {
    sessionStorage.setItem(OPENED_KEY, "mila");
    shelf();
    expect(document.activeElement?.closest<HTMLElement>("[data-tale]")?.dataset.tale).toBe("mila");
    expect(sessionStorage.getItem(OPENED_KEY)).toBeNull();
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
    localStorage.setItem(LANG_KEY, "de");
    expect(getLang()).toBe("fr");
  });

  it("re-renders a mounted page in the chosen language, from its switch", () => {
    const root = document.body.appendChild(document.createElement("div"));
    mountPage(root, (chrome) => homeView(chrome));
    expect(root.querySelector(".home-all a")?.textContent).toContain(STRINGS.fr.allTales);
    root.querySelector<HTMLButtonElement>('[data-lang="gcf"]')?.click();
    expect(root.querySelector(".home-all a")?.textContent).toContain(STRINGS.gcf.allTales);
    expect(root.querySelector('[data-lang="gcf"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(document.documentElement.lang).toBe("gcf");
  });
});

describe("the language of the tales", () => {
  it("is the last reading's for this visit, until the site's language is chosen", () => {
    expect(keptReading()).toBeNull();
    keepReading("es");
    expect(keptReading()).toBe("es");
    const page = dom(homeView({ lang: "fr" }, TALES, "es"));
    expect(page.querySelector(".album")?.getAttribute("href")).toContain("lire=es");
    const library = dom(libraryView({ lang: "fr" }, { reading: "es", query: "" }));
    expect(texts(library, '[data-reading][aria-pressed="true"]')).toEqual(["Español"]);
    setLang("fr");
    expect(keptReading()).toBeNull();
    sessionStorage.setItem(READING_KEY, "xx");
    expect(keptReading()).toBeNull();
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
    expect(home.querySelector(".home-all a")?.textContent).toContain(STRINGS.gcf.allTales);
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
    expect(toggle().getAttribute("aria-label")).toBe("Ouvrir le menu");
    expect(root.querySelector("#site-menu")?.hasAttribute("data-open")).toBe(false);
  });

  it("keeps the header in place as it opens, for the animation, and stays open in a new language", () => {
    const root = document.body.appendChild(document.createElement("div"));
    mountPage(root, (chrome) => homeView(chrome));
    const panel = root.querySelector("#site-menu");
    root.querySelector<HTMLButtonElement>(".site-menu-toggle")?.click();
    expect(root.querySelector("#site-menu")).toBe(panel);
    setLang("es");
    expect(root.querySelector("#site-menu")?.hasAttribute("data-open")).toBe(true);
    expect(root.querySelector(".site-menu-toggle")?.getAttribute("aria-label")).toBe(
      "Cerrar el menú",
    );
  });
});

describe("library", () => {
  const view = (reading: SiteLang = "fr", more = {}, lang: SiteLang = "fr"): HTMLElement =>
    dom(libraryView({ lang }, { reading, query: "", ...more }));

  it("is called « Bibliothèque » and opens the tales in the reading language", () => {
    expect(view().querySelector("h1")?.textContent).toBe("Bibliothèque");
    expect(hrefs(view(), ".album")).toEqual(TALES.map((t) => readHref(t.id, "fr")));
    expect(hrefs(view("gcf"), ".album")).toEqual(TALES.map((t) => readHref(t.id, "gcf")));
    expect(view("gcf").querySelector('[data-reading="gcf"]')?.getAttribute("aria-pressed")).toBe(
      "true",
    );
  });

  it("filters by title in either language, theme or subtitle, without accents or case", () => {
    const [kannot, lambi, calebassier] = TALES;
    expect(matches(kannot, "KANNOT")).toBe(true);
    expect(matches(kannot, "eau")).toBe(true);
    expect(matches(kannot, "larivye")).toBe(true);
    expect(matches(kannot, "mila")).toBe(false);
    expect(matches(lambi, "mila mer")).toBe(true);
    expect(matches(lambi, "")).toBe(true);
    expect(matches(calebassier, "kalbas")).toBe(true);
  });

  it("hides the tales that do not match and says when none does", () => {
    const library = view();
    const shown = (): (string | undefined)[] =>
      [...library.querySelectorAll<HTMLElement>("[data-tale]")]
        .filter((card) => !card.hidden)
        .map((card) => card.dataset.tale);
    applySearch(library, "mila");
    expect(shown()).toEqual(["mila", "mila-calebassier", "mila-nwel"]);
    expect(library.querySelector<HTMLElement>(".library-empty")?.hidden).toBe(true);
    applySearch(library, "zzz");
    expect(shown()).toEqual([]);
    expect(library.querySelector<HTMLElement>(".library-empty")?.hidden).toBe(false);
  });

  it("says when a link asked for a tale that is not there, over the whole library", () => {
    const library = view("fr", { missing: true });
    expect(library.querySelector<HTMLElement>(".library-empty")?.hidden).toBe(false);
    expect(library.querySelectorAll("[data-tale]")).toHaveLength(TALES.length);
  });

  it("shows a tale's hook once it has one, and escapes a long or odd title", () => {
    expect(view().querySelector(".tale-hook")).toBeNull();
    const title = `Le <b>très</b> long titre ${"du conte ".repeat(20)}`.trim();
    const tales = taleList([
      book("a", 1, { card: { title, sub: "", theme: "", hooks: { fr: "Une accroche." } } }),
    ]);
    const library = view("fr", { tales });
    // A sentence in another language is not shown.
    expect(view("fr", { tales }, "en").querySelector(".tale-hook")).toBeNull();
    expect(library.querySelector(".tale-hook")?.textContent).toBe("Une accroche.");
    expect(library.querySelector(".album-title")?.textContent).toBe(title);
  });

  it("flags an original creation, and it alone, as the about page explains", async () => {
    const card = { title: "Conte", sub: "", theme: "La mer" };
    const tales = taleList([
      book("a", 1, { card }),
      book("b", 2, { card: { ...card, original: true } }),
    ]);
    const flag = dom(aboutView({ lang: "fr" })).querySelector(".about-facts .fanion")?.textContent;
    expect(flag).toBe("Création originale");
    for (const page of [view("fr", { tales }), dom(homeView({ lang: "fr" }, tales))]) {
      expect(page.querySelector('[data-tale="a"] .fanion')).toBeNull();
      expect(page.querySelector('[data-tale="b"] .fanion')?.textContent).toBe(flag);
    }
    const stories = await registry.loadStories(TALES[0].id);
    const own = tales.map((tale) => dom(taleView({ lang: "fr" }, tale, stories, "fr", [tale])));
    expect(own.map((page) => page.querySelector(".tags .fanion")?.textContent)).toEqual([
      undefined,
      flag,
    ]);
    expect(own.map((page) => page.querySelector(".tale-made")?.textContent)).toEqual([
      STRINGS.fr.madeWithAi,
      undefined,
    ]);
    const creole = dom(taleView({ lang: "gcf" }, tales[0], stories));
    expect(creole.querySelector(".tale-made")?.textContent).toBe(STRINGS.gcf.madeWithAi);
  });

  it("leads to the classes' page to propose a tale, and to each tale's own page", () => {
    expect(view().querySelector("main .band a")?.getAttribute("href")).toBe("/en-classe/");
    expect(view().querySelector(".tale-page-link")?.textContent).toContain("Voir les détails");
    expect(hrefs(view(), ".tale-page-link")).toEqual(TALES.map((tale) => taleRoute(tale.id)));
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
    ).toEqual(["fèy feuille", "kont conte", "pyébwa arbre"]);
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
    expect(
      PROVERBS.map(({ gcf, literal, moral }) => ({ gcf, literal: literal.fr, moral: moral.fr })),
    ).toEqual([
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
      for (const word of WORDS) expect(Object.values(word).every((text) => text.trim())).toBe(true);
      for (const proverb of PROVERBS)
        for (const texts of [proverb.literal, proverb.moral])
          expect(Object.values(texts).filter((text) => text.trim())).toHaveLength(3);
      const twice = (texts: string[]): boolean =>
        new Set(texts.map((text) => text.toLocaleLowerCase("fr"))).size !== texts.length;
      expect(twice(WORDS.map((word) => word.gcf))).toBe(false);
      expect(twice(PROVERBS.map((proverb) => proverb.gcf))).toBe(false);
    });

    it("reads an added entry as the page will show it", () => {
      const words = readWords([
        { kreyol: "fèy", francais: "feuille", anglais: "leaf", espagnol: "hoja" },
        { kreyol: " dlo ", francais: "eau", anglais: "water", espagnol: "agua" },
      ]);
      expect(words[1]).toEqual({ gcf: "dlo", fr: "eau", en: "water", es: "agua" });
      const proverb = {
        kreyol: "A",
        litteral: "b",
        morale: "c",
        litteral_anglais: "d",
        morale_anglais: "e",
        litteral_espagnol: "f",
        morale_espagnol: "g",
      };
      expect(readProverbs([proverb])).toEqual([
        { gcf: "A", literal: { fr: "b", en: "d", es: "f" }, moral: { fr: "c", en: "e", es: "g" } },
      ]);
    });

    it("refuses a faulty file, naming the entry: missing or empty field, unknown field, entry twice", () => {
      expect(() => readWords({ kreyol: "fèy" }, "mots.yaml")).toThrow("mots.yaml: a list");
      expect(() => readWords([{ kreyol: "fèy" }], "mots.yaml")).toThrow(
        "mots.yaml, entry 1: « francais » is missing or empty",
      );
      expect(() => readWords([{ kreyol: "fèy", francais: "  " }], "mots.yaml")).toThrow("entry 1");
      expect(() => readWords([{ kreyol: "fèy", francais: "feuille" }], "mots.yaml")).toThrow(
        "« anglais » is missing or empty",
      );
      expect(() => readWords([{ kreyol: "fèy", francais: "feuille", note: "x" }])).toThrow(
        "unknown field note",
      );
      expect(() =>
        readWords([
          { kreyol: "fèy", francais: "feuille", anglais: "leaf", espagnol: "hoja" },
          { kreyol: "Fèy", francais: "feuillage", anglais: "leaves", espagnol: "follaje" },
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
    expect(about.querySelector(".about-line")?.textContent).toBe(
      "Pyébwa a Konesans réunit des contes de Guadeloupe à lire en créole guadeloupéen, en français, en anglais et en espagnol.",
    );
    expect(about.querySelector(".contribute h2")?.textContent).toBe("Contribuer");
    const cards = [...about.querySelectorAll<HTMLAnchorElement>(".ways a")];
    expect(cards.map((card) => card.getAttribute("href"))).toEqual([
      "/contact/?objet=correction",
      "/en-classe/",
    ]);
    expect(cards[0].textContent).toBe("Signaler une correction");
    expect(cards[1].textContent).toBe("Proposer une contribution");
  });
});

describe("about: the site in five answers", () => {
  it("says who, what, for whom, how and under which licence, in the site's language", () => {
    const questions = {
      fr: ["Qui\u00a0?", "Quoi\u00a0?", "Pour qui\u00a0?", "Comment\u00a0?", "Licence"],
      gcf: ["Kimoun\u00a0?", "Ki biten\u00a0?", "Pou kimoun\u00a0?", "Ki jan\u00a0?", "Lisans"],
      en: ["Who?", "What?", "Who for?", "How?", "Licence"],
      es: ["¿Quién?", "¿Qué?", "¿Para quién?", "¿Cómo?", "Licencia"],
    };
    for (const lang of LANGS) {
      const facts = dom(aboutView({ lang })).querySelector(".about-facts") as Element;
      expect(texts(facts, "dt")).toEqual(questions[lang].map((q) => q.replace("\u00a0", " ")));
      expect(hrefs(facts, "a")).toEqual([
        "https://xgueret.tipunchlabs.fr/",
        `https://creativecommons.org/licenses/by-nc/4.0/${STRINGS[lang].deed}`,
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

  it("gives the title, the way to read in each language and how the tale opens, word for word", async () => {
    for (const tale of TALES) {
      const stories = await registry.loadStories(tale.id);
      const langs = taleLangs(stories);
      const page = dom(taleView({ lang: "fr" }, tale, stories));
      expect(page.querySelectorAll("header .site-nav")).toHaveLength(1);
      expect(page.querySelector("h1")?.textContent).toBe(tale.titles.fr.text);
      expect(page.querySelector("h1")?.getAttribute("lang")).toBe(tale.titles.fr.lang);
      expect(page.querySelector(".kicker a")?.getAttribute("href")).toBe("/contes/");
      expect(hrefs(page, ".tale-go a")).toEqual(langs.map((lang) => readHref(tale.id, lang)));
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

  it("puts one opening and its button in front, the site's language first, and lists the other tales", async () => {
    const tale = TALES[0];
    const stories = await registry.loadStories(tale.id);
    const front = (page: HTMLElement): (string | null)[] => [
      ...[...page.querySelectorAll('[role="tab"][aria-selected="true"]')].map((el) =>
        el.getAttribute("lang"),
      ),
      ...[...page.querySelectorAll(".tale-opening[data-open], .tale-read[data-open]")].map((el) =>
        el.getAttribute("lang"),
      ),
    ];
    const page = dom(taleView({ lang: "fr" }, tale, stories));
    expect(front(page)).toEqual(["fr", "fr", "fr"]);
    expect(front(dom(taleView({ lang: "fr" }, tale, stories, "gcf")))).toEqual([
      "gcf",
      "gcf",
      "gcf",
    ]);
    for (const tab of page.querySelectorAll('[role="tab"]'))
      expect(page.querySelector(`#${tab.getAttribute("aria-controls")}`)).not.toBeNull();
    expect(hrefs(page, ".tale-others .album")).toEqual(
      TALES.slice(1).map((other) => readHref(other.id, "fr")),
    );
    expect(dom(taleView({ lang: "fr" }, tale, stories, "fr", [tale])).textContent).not.toContain(
      STRINGS.fr.otherTales,
    );
  });

  it("closes on the invitation to classes, in the site's language", async () => {
    const stories = await registry.loadStories(TALES[0].id);
    const invitation = (lang: SiteLang): (string | undefined)[] => {
      const band = dom(taleView({ lang }, TALES[0], stories)).querySelector(".band");
      return [band?.querySelector("h2")?.textContent, band?.querySelector("a")?.textContent];
    };
    expect(invitation("fr")).toEqual([STRINGS.fr.classesInvite, "En classe"]);
    expect(invitation("gcf")).toEqual([STRINGS.gcf.classesInvite, "An klas"]);
  });

  it("holds a hyphenated word together and keeps the title's text", () => {
    expect(whole("Mila é kantik obliyé-la")).toBe(
      'Mila é kantik <span class="insecable">obliyé-la</span>',
    );
    expect(whole("Mila & moi")).toBe("Mila &amp; moi");
  });

  it("takes its ground from the hue of its cover", () => {
    expect([hue("#ff0000"), hue("#00ff00"), hue("#0000ff"), hue("#808080")]).toEqual([
      0, 120, 240, 0,
    ]);
  });
});

describe("the page of an unknown address", () => {
  it("says so in the site's language, and leads back by absolute addresses", () => {
    for (const lang of LANGS) {
      const page = dom(notFoundView({ lang }));
      expect(page.querySelector("h1")?.textContent).toBe(STRINGS[lang].notFound);
      expect(hrefs(page, ".not-found .actions a")).toEqual(["/contes/", "/"]);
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
        en: { nav: "Demo", title: "Demo section", description: "A sentence." },
        es: { nav: "Demo", title: "Sección demo", description: "Una frase." },
      },
    };
    const page = dom(soonView(demo, { lang: "fr", sections: [...SECTIONS, demo] }));
    expect(page.querySelector("h1")?.textContent).toBe("Rubrique démo");
    expect(page.querySelector(".soon .kicker")?.textContent).toBe("Bientôt");
    expect(hrefs(page, ".soon a")).toEqual(["/contes/"]);
    expect(page.querySelector("main .band a")?.getAttribute("href")).toBe("/en-classe/");
  });
});

describe("from one page to another", () => {
  const at = (path: string): string => `https://exemple.test${path}`;

  it("follows the menu's order, a tale's page standing after the library", () => {
    expect(wayBetween(at("/"), at("/contes/"))).toBe("suivant");
    expect(wayBetween(at("/en-classe/"), at("/lexique/"))).toBe("precedent");
    expect(wayBetween(at("/contes/"), at("/contes/mila/"))).toBe("suivant");
    expect(wayBetween(at("/lexique/"), at("/contes/mila/"))).toBe("precedent");
    expect(wayBetween(at("/contes/"), at("/contes/?q=1"))).toBeUndefined();
    expect(wayBetween(at("/inconnu/"), at("/"))).toBeUndefined();
    expect(wayBetween(null, at("/"))).toBeUndefined();
  });

  it("raises the title line by line, then gives back its plain text", async () => {
    const root = dom("<h1>Et si le <em>conte</em> venait de votre classe&nbsp;?</h1>");
    const title = root.querySelector("h1")!;
    const before = title.innerHTML;
    let end = (): void => undefined;
    const finished = new Promise<void>((done) => (end = done));
    const animate = vi.fn<(frames: Keyframe[], options: KeyframeAnimationOptions) => Animation>(
      () => ({ finished }) as unknown as Animation,
    );
    const proto = HTMLElement.prototype as { animate?: unknown };
    const own = proto.animate;
    proto.animate = animate;
    // Four words on the first line, four on the second.
    const top = vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return [...title.querySelectorAll(".mot")].indexOf(this) < 4 ? 0 : 60;
    });
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(60);
    try {
      const entering = enterTitle(root);
      expect(texts(title, ".mot").join("|")).toBe("Et|si|le|conte|venait|de|votre|classe ?");
      const delays = animate.mock.calls.map(([, options]) => Number(options.delay));
      expect(new Set(delays.slice(0, 4)).size).toBe(1);
      expect(new Set(delays.slice(4)).size).toBe(1);
      expect(delays[4]).toBeGreaterThan(delays[0]);
      end();
      await entering;
      expect(title.innerHTML).toBe(before);
    } finally {
      proto.animate = own;
      top.mockRestore();
      height.mockRestore();
    }
  });
});

describe("one language at a time", () => {
  it("shows no other language than the chosen one, but names and what the lexicon explains", async () => {
    const [tale] = TALES;
    const stories = await registry.loadStories(tale.id);
    for (const lang of LANGS) {
      const pages = [
        homeView({ lang }),
        libraryView({ lang }, { reading: lang, query: "" }),
        classesView({ lang }),
        aboutView({ lang }),
        contactView({ lang }),
        sentView({ lang }),
        notFoundView({ lang }),
        soonView(SECTIONS[0], { lang }),
      ].map(dom);
      // The names (the house's, the publisher's, a language's own, Ti Kannot's title) are not a text.
      const names = ".signature-name, .footer-name, .site-lang *, [data-reading], .volume-title";
      for (const page of pages)
        for (const el of page.querySelectorAll(`[lang]:not([lang="${lang}"])`))
          if (!el.matches(names))
            expect([BRAND_NAME, "Contes Créoles", tale.titles.gcf.text]).toContain(
              el.textContent?.replace("— ", "").trim(),
            );
      const reading = dom(taleView({ lang }, tale, stories));
      expect(reading.querySelectorAll('[role="tab"]')).toHaveLength(LANGS.length);
      expect(texts(reading, ".tale-opening[data-open] h2")).toEqual([
        stories[lang]?.pages[0].title,
      ]);
    }
  });

  it("explains the Kréyòl words in the site's language alone", () => {
    const meanings = (lang: SiteLang): (string | undefined)[] =>
      texts(dom(lexiconView({ lang }, { tab: "mots", query: "" })), ".word:not(.proverb) dd");
    expect(meanings("en")).toEqual(WORDS.map((word) => word.en));
    expect(meanings("es")).toEqual(WORDS.map((word) => word.es));
    expect(meanings("gcf")).toEqual(WORDS.map((word) => word.fr));
  });
});
