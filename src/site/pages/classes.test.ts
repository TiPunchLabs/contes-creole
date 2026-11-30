// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import TOML from "../../../netlify.toml?raw";
import { CLASSES_ROUTE, SECTIONS, sectionAt } from "../sections";
import { classesView, enhanceCopy } from "./classes";
import { homeView } from "./home";
import { aboutView } from "./about";

const SUBJECT = "Projet Contes Créoles — Classe";
const text = (el: Element | null | undefined): string | undefined =>
  el?.textContent?.replace(/\s+/g, " ").trim();

beforeEach(() => {
  document.body.innerHTML = classesView({ lang: "fr" });
});

describe("En classe, the classes' page", () => {
  it("is a page of the menu in both languages, its content in French", () => {
    expect(sectionAt(CLASSES_ROUTE)?.menu).toBe(true);
    expect(CLASSES_ROUTE).toBe("/en-classe/");
    for (const lang of ["fr", "gcf"] as const) {
      document.body.innerHTML = classesView({ lang });
      expect(document.querySelector<HTMLElement>("main")?.lang).toBe("fr");
      expect(document.querySelectorAll("h1")).toHaveLength(1);
      expect(text(document.querySelector("h1"))).toBe(
        "Et si le prochain conte venait de votre classe ?",
      );
      expect(document.querySelector('[aria-current="page"]')?.getAttribute("href")).toBe(
        CLASSES_ROUTE,
      );
      expect(document.querySelectorAll(".site-footer")).toHaveLength(1);
    }
    expect(text(document.querySelector(".site-links a[aria-current]"))).toBe("An klas");
  });

  it("is where the home's band leads, and no longer a part of the home", () => {
    document.body.innerHTML = homeView({ lang: "fr" });
    expect(document.querySelector(".band a")?.getAttribute("href")).toBe(CLASSES_ROUTE);
    expect(document.querySelector(".classes-part, #proposer")).toBeNull();
  });

  it("opens on the mockup's notebook: the invitation and three checked steps", () => {
    expect(text(document.querySelector(".notebook-intro"))).toBe(
      "Votre classe imagine une histoire. Construisons ensemble son adaptation.",
    );
    expect([...document.querySelectorAll(".notebook-steps li")].map(text)).toEqual([
      "Imaginer le conte",
      "Préparer le projet",
      "Partager votre proposition",
    ]);
    expect(document.querySelectorAll(".notebook svg[aria-hidden=true]").length).toBeGreaterThan(3);
  });

  it("keeps the page's text as it was written", () => {
    expect(text(document.querySelector(".classes-lead"))).toBe(
      "Vos élèves imaginent une histoire, en français, en créole guadeloupéen ou dans les deux langues. Contes Créoles peut lui donner vie dans le Pyébwa a Konesans, avec sa propre couverture, ses personnages et son univers.",
    );
    expect(document.querySelector('.classes-lead [lang="gcf"]')?.textContent).toBe(
      "Pyébwa a Konesans",
    );
    expect(text(document.querySelector(".classes-audience"))).toBe(
      "Une invitation aux enseignants du primaire.",
    );
    expect([...document.querySelectorAll("main h2, main h3")].map(text)).toEqual([
      "À chacun sa part",
      "En classe",
      "Contes Créoles",
      "Présenter votre projet",
    ]);
    expect(text(document.querySelector(".classes-note"))).toBe(
      "Chaque proposition fait l'objet d'un échange. La publication d'un conte se décide ensemble, après validation de son adaptation et accord sur les autorisations nécessaires.",
    );
  });

  it("leads to the owner's existing contact form in a new tab, saying so", () => {
    const cta = document.querySelector<HTMLAnchorElement>(".classes-cta");
    expect(cta?.getAttribute("href")).toBe("https://xgueret.tipunchlabs.fr/#tp-contact");
    const propose = document.querySelector<HTMLAnchorElement>(".classes-propose");
    expect(propose?.getAttribute("href")).toBe(cta?.getAttribute("href"));
    expect(propose?.target).toBe("_blank");
    expect(text(propose)).toBe("Proposer un conte de classe (s'ouvre dans un nouvel onglet)");
    expect(cta?.target).toBe("_blank");
    expect(cta?.rel).toContain("noopener");
    expect(cta?.textContent).toContain("Proposer un projet de classe");
    expect(cta?.textContent).toContain("nouvel onglet");
    expect(document.querySelectorAll("form, input, textarea")).toHaveLength(0);
  });

  it("signs with a link to TiPunchLabs only, in a new tab, saying so", () => {
    const sign = document.querySelector(".classes-sign");
    expect(text(sign)).toBe(
      "Contes Créoles, un projet TiPunchLabs (s'ouvre dans un nouvel onglet)",
    );
    const links = sign?.querySelectorAll("a") ?? [];
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("https://xgueret.tipunchlabs.fr/");
    expect(links[0].target).toBe("_blank");
  });

  it("gives the subject and asks only for school, level, language and a few lines", () => {
    expect(document.querySelector(".classes-subject-text")?.textContent).toBe(SUBJECT);
    const asked = [...document.querySelectorAll("#proposer .classes-card:first-child li")].map(
      text,
    );
    expect(asked).toEqual([
      "le nom de l'école et la commune ;",
      "le niveau de la classe ;",
      "la langue envisagée : français, créole guadeloupéen ou les deux ;",
      "quelques lignes sur le projet, même s'il n'est encore qu'une idée.",
    ]);
    expect(text(document.querySelector(".classes-privacy"))).toContain(
      "Aucune information sur les élèves",
    );
  });

  it("leaves the Creole language support to the class, not to Contes Créoles", () => {
    const [classe, contes] = [
      ...document.querySelectorAll(".classes-part:not(#proposer) .classes-card ul"),
    ].map(text);
    expect(classe).toContain(
      "Si nécessaire, vous vous entourez d'intervenants pour accompagner le travail en créole guadeloupéen.",
    );
    expect(contes).toContain("Prend ensuite le relais pour donner vie au conte retenu");
    expect(contes).not.toMatch(/créole|linguisti|traduction|accompagn/i);
  });

  it("jumps to its own way to propose, and has no way back to a tree slot", () => {
    expect(document.querySelector(".classes-go .btn-link")?.getAttribute("href")).toBe("#proposer");
    expect(document.querySelector("#proposer")).not.toBeNull();
    expect(document.body.innerHTML).not.toContain("#invitation");
  });
});

describe("the old page's address", () => {
  it("is linked nowhere: the about page leads to the classes' page", () => {
    const about = SECTIONS.find((section) => section.id === "a-propos");
    if (!about) throw new Error("no about section");
    for (const html of [aboutView({ lang: "fr" }), homeView({ lang: "fr" })]) {
      document.body.innerHTML = html;
      const hrefs = [...document.querySelectorAll("a")].map((a) => a.getAttribute("href"));
      expect(hrefs.filter((href) => href?.includes("contes-des-classes/"))).toEqual([]);
    }
    document.body.innerHTML = aboutView({ lang: "fr" });
    expect(document.querySelector(`.contribute a[href="${CLASSES_ROUTE}"]`)).not.toBeNull();
  });

  it("is redirected for good to the page by the host", () => {
    const rules = [...TOML.matchAll(/from = "([^"]+)"\n\s*to = "([^"]+)"\n\s*status = (\d+)/g)];
    expect(rules.map((rule) => rule.slice(1))).toEqual([
      ["/contes-des-classes", CLASSES_ROUTE, "301"],
      ["/contes-des-classes/*", CLASSES_ROUTE, "301"],
    ]);
  });
});

describe("enhanceCopy", () => {
  it("keeps the copy button hidden without a clipboard", () => {
    enhanceCopy(document, undefined);
    expect(document.querySelector<HTMLButtonElement>(".classes-copy")?.hidden).toBe(true);
  });

  it("copies the exact subject and announces it", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    enhanceCopy(document, { writeText });
    const button = document.querySelector<HTMLButtonElement>(".classes-copy");
    expect(button?.hidden).toBe(false);
    button?.click();
    await Promise.resolve();
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith(SUBJECT);
    expect(document.querySelector(".classes-copy-status")?.textContent).toBe("Objet copié");
  });

  it("tells the teacher to copy by hand when the clipboard refuses", async () => {
    enhanceCopy(document, { writeText: () => Promise.reject(new Error("denied")) });
    document.querySelector<HTMLButtonElement>(".classes-copy")?.click();
    await new Promise((r) => setTimeout(r));
    expect(document.querySelector(".classes-copy-status")?.textContent).toContain("recopiez");
  });
});
