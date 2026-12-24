// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { siteFooter } from "../layout";
import { CONTACT_ROUTE, SENT_ROUTE } from "../sections";
import { FORM_NAME, bindContact, contactHref, contactView, firstDraft, sentView } from "./contact";

const input = (name: string): HTMLInputElement =>
  document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const ofClass = (): HTMLFieldSetElement => document.querySelector(".contact-class")!;
const choose = (name: string, index: number): void => {
  const radio = document.querySelectorAll<HTMLInputElement>(`[name="${name}"]`)[index];
  radio.checked = true;
  radio.dispatchEvent(new Event("input", { bubbles: true }));
};

beforeEach(() => {
  document.body.innerHTML = contactView({ lang: "fr" });
});

describe("the contact form", () => {
  it("is posted to Netlify under its name, then shows the thanks", () => {
    const form = document.querySelector("form")!;
    expect(form.getAttribute("method")).toBe("POST");
    expect(form.getAttribute("action")).toBe(SENT_ROUTE);
    expect(form.getAttribute("data-netlify")).toBe("true");
    expect(form.getAttribute("name")).toBe(FORM_NAME);
    expect(input("form-name").value).toBe(FORM_NAME);
    const trap = input(form.getAttribute("netlify-honeypot")!);
    expect(trap.closest("p")?.style.display).toBe("none");
  });

  it("labels every field, and without scripts requires none that may be out of sight", () => {
    for (const name of ["nom", "email", "message", "ecole", "commune", "niveau"]) {
      expect(document.querySelector(`label[for="${input(name).id}"]`)).not.toBeNull();
      expect(input(name).required).toBe(!input(name).closest(".contact-class"));
    }
    expect(input("email").type).toBe("email");
    expect(document.querySelectorAll('[name="demande"][required]')).toHaveLength(3);
  });

  it("asks about the class for a class's project only, and names the e-mail after the request", () => {
    bindContact(document, new Map());
    expect(ofClass().disabled).toBe(true);
    choose("demande", 0);
    expect(ofClass().disabled).toBe(false);
    expect(input("ecole").required && input("langue").required).toBe(true);
    expect(input("subject").value).toBe("Projet Contes Créoles — Classe");
    choose("demande", 1);
    expect(ofClass().disabled).toBe(true);
    expect(input("subject").value).toBe("Contes Créoles — Correction");
  });

  it("starts from the request its address names, and ignores an unknown one", () => {
    const draft = firstDraft(contactHref("classe").split("?")[1]);
    bindContact(document, draft);
    expect(input("demande").checked).toBe(true);
    expect(ofClass().disabled).toBe(false);
    expect(firstDraft("?objet=autre").size).toBe(0);
  });

  it("keeps what was typed when the page is drawn again", () => {
    const draft = firstDraft("?objet=classe");
    bindContact(document, draft);
    input("ecole").value = "École du Bourg";
    choose("langue", 3);
    document.body.innerHTML = contactView({ lang: "es" });
    bindContact(document, draft);
    expect(input("ecole").value).toBe("École du Bourg");
    expect(input("form-name").value).toBe(FORM_NAME);
    expect(document.querySelector<HTMLInputElement>('[name="langue"]:checked')?.value).toBe(
      "Espagnol",
    );
    // What is sent stays in French, for the owner.
    expect(input("demande").value).toBe("Proposer un projet de classe");
    expect(document.querySelector(".contact-class legend")?.textContent).toBe("Su clase");
  });

  it("says before the button what becomes of the data", () => {
    const privacy = document.querySelector(".contact-privacy")!;
    expect(privacy.textContent).toMatch(/TiPunchLabs[\s\S]*Netlify[\s\S]*3\sans/);
    const button = document.querySelector('[type="submit"]')!;
    expect(privacy.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("has its entry in the menu; its thanks are in no list", () => {
    const entry = document.querySelector('.site-menu [aria-current="page"]');
    expect(entry?.getAttribute("href")).toBe(CONTACT_ROUTE);
    expect(entry?.textContent).toBe("Contact");
    document.body.innerHTML = sentView({ lang: "fr" }) + siteFooter({ lang: "fr" });
    expect(document.querySelector(`a[href="${SENT_ROUTE}"]`)).toBeNull();
    expect(document.querySelectorAll("h1")).toHaveLength(1);
  });
});
