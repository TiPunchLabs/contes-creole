// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import TOML from "../../../netlify.toml?raw";
import { CLASSES_ROUTE, PROVERBS_ROUTE, SECTIONS, sectionAt } from "../sections";
import { LANGS } from "@app/contract";
import { CLASSES } from "../texts/classes";
import { classesView } from "./classes";
import { homeView } from "./home";
import { aboutView } from "./about";

const text = (el: Element | null | undefined): string | undefined =>
  el?.textContent?.replace(/\s+/g, " ").trim();

beforeEach(() => {
  document.body.innerHTML = classesView({ lang: "fr" });
});

describe("En classe, the classes' page", () => {
  it("is a page of the menu in every language, its content too", () => {
    expect(sectionAt(CLASSES_ROUTE)?.menu).toBe(true);
    expect(CLASSES_ROUTE).toBe("/en-classe/");
    for (const lang of LANGS) {
      document.body.innerHTML = classesView({ lang });
      expect(document.querySelectorAll("h1")).toHaveLength(1);
      expect(text(document.querySelector("h1"))).toBe(CLASSES[lang].title.replace("\u00a0", " "));
      expect(document.querySelector('[aria-current="page"]')?.getAttribute("href")).toBe(
        CLASSES_ROUTE,
      );
      expect(document.querySelectorAll(".site-footer")).toHaveLength(1);
    }
    expect(text(document.querySelector(".site-menu a[aria-current]"))).toBe("En clase");
  });

  it("is where the home leads, and no longer a part of the home", () => {
    document.body.innerHTML = homeView({ lang: "fr" });
    expect(
      document.querySelector(`.home-ways a[href="${CLASSES_ROUTE}"]`)?.getAttribute("href"),
    ).toBe(CLASSES_ROUTE);
    expect(document.querySelector(".classes-part, #proposer")).toBeNull();
  });

  it("says first what the page is for, in every language", () => {
    for (const lang of LANGS) {
      document.body.innerHTML = classesView({ lang });
      expect(document.querySelector(".classes")?.firstElementChild?.className).toBe("classes-why");
      expect(document.querySelectorAll(".classes-gains li")).toHaveLength(4);
    }
  });

  it("invites in three steps", () => {
    expect(text(document.querySelector(".classes-intro-line"))).toBe(
      "Votre classe imagine une histoire. Construisons ensemble son adaptation.",
    );
    expect([...document.querySelectorAll(".classes-steps li")].map(text)).toEqual([
      "Imaginer le conte",
      "Préparer le projet",
      "Partager votre proposition",
    ]);
  });

  it("keeps the page's text as it was written", () => {
    expect(text(document.querySelector(".classes-lead"))).toBe(
      "Cette rubrique s'adresse aux enseignants du primaire et du collège. Son objectif : permettre à une classe d'écrire son propre conte, puis, s'il est retenu, de le voir devenir un livre animé du Pyébwa a Konesans, avec sa couverture, ses personnages et son univers.",
    );
    expect(document.querySelector('.classes-lead [lang="gcf"]')?.textContent).toBe(
      "Pyébwa a Konesans",
    );
    expect([...document.querySelectorAll("main h2, main h3")].map(text)).toEqual([
      "Pourquoi « En classe » ?",
      "Ce que le projet apporte aux élèves",
      "À chacun sa part",
      "En classe",
      "Contes Créoles",
      "Présenter votre projet",
    ]);
    expect(text(document.querySelector(".classes-note"))).toBe(
      "Chaque proposition fait l'objet d'un échange. La publication d'un conte se décide ensemble, après validation de son adaptation et accord sur les autorisations nécessaires.",
    );
  });

  it("leads to the site's own form, in the same tab", () => {
    for (const [name, label] of [
      [".classes-propose", "Proposer un conte de classe"],
      [".classes-cta", "Proposer un projet de classe"],
    ]) {
      const link = document.querySelector<HTMLAnchorElement>(name);
      expect(link?.getAttribute("href")).toBe("/contact/?objet=classe");
      expect(link?.hasAttribute("target")).toBe(false);
      expect(text(link)).toBe(label);
    }
    expect(document.querySelector("main")?.innerHTML).not.toContain("tp-contact");
  });

  it("carries no signature line: the credit is the footer's", () => {
    expect(document.querySelector(".classes-sign")).toBeNull();
    expect(document.querySelector("main")?.textContent).not.toContain("un projet TiPunchLabs");
  });

  it("asks only for school, level, language and a few lines", () => {
    const asked = [...document.querySelectorAll("#proposer .classes-card:first-child li")].map(
      text,
    );
    expect(asked).toEqual([
      "le nom de l'école ou du collège et la commune ;",
      "le niveau de la classe ;",
      "la langue envisagée : créole guadeloupéen, français, anglais, espagnol ou plusieurs ;",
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
    expect(document.querySelector(".classes-invite .more")?.getAttribute("href")).toBe("#proposer");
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
    const old = rules.filter((rule) => rule[1].startsWith("/contes-des-classes"));
    expect(old.map((rule) => rule.slice(1))).toEqual([
      ["/contes-des-classes", CLASSES_ROUTE, "301"],
      ["/contes-des-classes/*", CLASSES_ROUTE, "301"],
    ]);
  });
});

describe("the former lexicon's address", () => {
  it("is redirected for good to the proverbs", () => {
    for (const from of ["/lexique", "/lexique/*"])
      expect(TOML).toContain(`from = "${from}"\n  to = "${PROVERBS_ROUTE}"\n  status = 301`);
  });
});
