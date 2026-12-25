import { BRAND_NAME } from "@shared/brand";
import { ICON_ARROW, esc, page, type Chrome } from "../layout";
import { CLASSES_ID } from "../sections";
import { CLASSES } from "../texts/classes";
import { contactHref } from "./contact";

/**
 * "En classe", for primary and lower secondary school teachers: the question as heading, what the page is for and what
 * the pupils gain; the invitation, its three steps and the way to the form (contact.ts); then each
 * one's part and how to present a project. Its texts are in texts/classes.ts.
 */
export function classesView(chrome: Chrome): string {
  const t = CLASSES[chrome.lang];
  const items = (texts: readonly string[]): string =>
    texts.map((text) => `<li>${esc(text)}</li>`).join("");
  const head = `<h1 id="classes-title">${esc(t.title)}</h1>`;
  const main = `
    <div class="classes">
      <section class="classes-why" aria-labelledby="classes-why-title">
        <h2 id="classes-why-title">${esc(t.why)}</h2>
        <p class="lede classes-lead">${esc(t.goal[0])} <span lang="gcf">${BRAND_NAME}</span>${esc(t.goal[1])}</p>
        <h3>${esc(t.gain)}</h3>
        <ul class="classes-gains">${items(t.gains)}</ul>
      </section>
      <section class="classes-invite" aria-labelledby="classes-title">
        <p class="classes-intro-line">${esc(t.line)}</p>
        <ol class="classes-steps">${items(t.steps)}</ol>
        <p class="actions">
          <a class="btn classes-propose" href="${contactHref("classe")}">${esc(t.propose)}${ICON_ARROW}</a>
          <a class="more" href="#proposer">${esc(t.how)}</a>
        </p>
      </section>
      <section class="classes-part" aria-labelledby="classes-roles-title">
        <h2 id="classes-roles-title">${esc(t.parts)}</h2>
        <div class="classes-cards">
          <div class="classes-card">
            <h3>${esc(t.inClass)}</h3>
            <ul>${items(t.classPart)}</ul>
          </div>
          <div class="classes-card">
            <h3 lang="fr">Contes Créoles</h3>
            <ul>${items(t.housePart)}</ul>
          </div>
        </div>
      </section>
      <section class="classes-part" id="proposer" aria-labelledby="classes-propose-title">
        <h2 id="classes-propose-title">${esc(t.present)}</h2>
        <p class="classes-intro">${esc(t.intro)}</p>
        <div class="classes-cards">
          <div class="classes-card">
            <ul>${items(t.asked)}</ul>
          </div>
          <div class="classes-card classes-send">
            <p class="classes-privacy">${esc(t.privacy)}</p>
            <p><a class="btn classes-cta" href="${contactHref("classe")}"><span>${esc(t.send)}</span>${ICON_ARROW}</a></p>
            <p class="classes-note">${esc(t.note)}</p>
          </div>
        </div>
      </section>
    </div>`;
  return page(chrome, CLASSES_ID, head, main);
}
