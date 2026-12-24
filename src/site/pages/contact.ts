import { ICON_ARROW, esc, page, type Chrome } from "../layout";
import { CONTACT_ROUTE, HOME, LIBRARY_ROUTE, SENT_ROUTE, sectionAt } from "../sections";
import { STRINGS } from "../strings";
import { CONTACT } from "../texts/contact";

/** The form's name in Netlify, which registers it from the built page and receives what it sends. */
export const FORM_NAME = "contact";
/** The field no person sees; Netlify drops what comes with it filled. */
const TRAP = "bot-field";

/** Query parameter choosing the request beforehand: "/contact/?objet=classe". */
const REQUEST_PARAM = "objet";
/**
 * What one may write for: the value sent, and the subject of the e-mail it makes. The values are the
 * French labels whatever the page's language: the owner reads them, and a language switch keeps them.
 */
const REQUESTS = {
  classe: { label: CONTACT.fr.requests.classe, subject: "Projet Contes Créoles — Classe" },
  correction: { label: CONTACT.fr.requests.correction, subject: "Contes Créoles — Correction" },
  message: { label: CONTACT.fr.requests.message, subject: "Contes Créoles — Message" },
} as const;
type Request = keyof typeof REQUESTS;

/** The address of the form with `request` already chosen. */
export const contactHref = (request: Request): string =>
  `${CONTACT_ROUTE}?${REQUEST_PARAM}=${request}`;

/** What the form starts from: the request its address asks for, if any. */
export function firstDraft(search: string): Map<string, string> {
  const asked = new URLSearchParams(search).get(REQUEST_PARAM);
  const request = Object.entries(REQUESTS).find(([key]) => key === asked)?.[1];
  return new Map(request ? [["demande", request.label]] : []);
}

/** One labelled line of the form. `attributes` completes the input. */
const field = (name: string, label: string, attributes: string, hint = ""): string => `
          <p class="field">
            <label for="${name}">${esc(label)}</label>
            <input id="${name}" name="${name}" ${attributes}${hint ? ` aria-describedby="${name}-aide"` : ""}>
            ${hint ? `<span class="field-hint" id="${name}-aide">${esc(hint)}</span>` : ""}
          </p>`;

/** The radio buttons of one question: `values` are sent, `labels` are read. */
const choices = (
  name: string,
  values: readonly string[],
  labels: readonly string[],
  attributes = "",
): string =>
  values
    .map(
      (value, index) =>
        `<label><input type="radio" name="${name}" value="${esc(value)}" ${attributes}> ${esc(labels[index])}</label>`,
    )
    .join("\n          ");

/**
 * "Nous écrire": one form for a class's project, a correction or any message; its texts are in
 * texts/contact.ts. A plain HTML form posted to Netlify Forms, so it works without scripts; the
 * host then shows the page at `action`. `form-name` is written here because the page's script
 * draws the form again. The class's questions follow the request in CSS; only `bindContact` makes
 * them required, since a required field out of sight would block the form.
 */
export function contactView(chrome: Chrome): string {
  const t = CONTACT[chrome.lang];
  const title = sectionAt(CONTACT_ROUTE, chrome.sections)?.text[chrome.lang].title ?? "";
  const requests = Object.keys(REQUESTS) as Request[];
  const main = `
    <div class="contact">
      <p class="lede">${esc(t.lede)}</p>
      <form class="contact-form" name="${FORM_NAME}" method="POST" action="${SENT_ROUTE}" data-netlify="true" netlify-honeypot="${TRAP}">
        <input type="hidden" name="form-name" value="${FORM_NAME}">
        <input type="hidden" name="subject" value="${REQUESTS.message.subject}">
        <p style="display: none"><label>${esc(t.trap)} <input name="${TRAP}" tabindex="-1" autocomplete="off"></label></p>
        <p>${esc(t.required)}</p>
        <fieldset class="contact-choices">
          <legend>${esc(t.request)}</legend>
          ${choices(
            "demande",
            requests.map((request) => REQUESTS[request].label),
            requests.map((request) => t.requests[request]),
            "required",
          )}
        </fieldset>
        <fieldset>
          <legend>${esc(t.you)}</legend>${field("nom", t.name, 'autocomplete="name" required')}${field("email", t.email, 'type="email" autocomplete="email" required')}
        </fieldset>
        <fieldset class="contact-class">
          <legend>${esc(t.yourClass)}</legend>${field("ecole", t.school, 'autocomplete="organization"')}${field("commune", t.town, 'autocomplete="address-level2"')}${field("niveau", t.level, "", t.levelHint)}
          <div class="contact-choices" role="radiogroup" aria-labelledby="langue-envisagee">
          <span id="langue-envisagee">${esc(t.language)}</span>
          ${choices("langue", CONTACT.fr.languages, t.languages)}
          </div>
          <p class="field-hint">${esc(t.classHint)}</p>
        </fieldset>
        <p class="field">
          <label for="message">${esc(t.message)}</label>
          <textarea id="message" name="message" rows="7" required></textarea>
        </p>
        <p class="contact-privacy"><strong>${esc(t.privacyTitle)}</strong> ${esc(t.privacy)}</p>
        <p class="actions"><button type="submit" class="btn">${esc(t.send)}${ICON_ARROW}</button></p>
      </form>
    </div>`;
  return page(chrome, "contact", `<h1>${esc(title)}</h1>`, main);
}

/** The page the host shows once the form is sent. */
export function sentView(chrome: Chrome): string {
  const t = CONTACT[chrome.lang];
  const main = `
    <div class="soon not-found">
      <p>${esc(t.sent)}</p>
      <p class="actions">
        <a class="btn" href="${LIBRARY_ROUTE}">${esc(t.library)}${ICON_ARROW}</a>
        <a class="more" href="${HOME}">${esc(STRINGS[chrome.lang].home)}</a>
      </p>
    </div>`;
  return page(chrome, "contact", `<h1>${esc(t.thanks)}</h1>`, main);
}

/**
 * Wires a freshly drawn form: `draft` is read back into it, then follows it, so a language switch
 * loses nothing; the class's questions are asked, and required, for a class's project only; the
 * e-mail's subject follows the request.
 */
export function bindContact(root: ParentNode, draft: Map<string, string>): void {
  const form = root.querySelector<HTMLFormElement>(".contact-form");
  if (!form) return;
  const all = <T extends Element>(selector: string): T[] => [...form.querySelectorAll<T>(selector)];
  const fields = all<HTMLInputElement | HTMLTextAreaElement>("input[id], textarea");
  const radios = all<HTMLInputElement>('[type="radio"]');
  const ofClass = form.querySelector<HTMLFieldSetElement>(".contact-class");
  const subject = form.querySelector<HTMLInputElement>('[name="subject"]');
  const follow = (): void => {
    const request = Object.values(REQUESTS).find((r) => r.label === draft.get("demande"));
    if (ofClass) ofClass.disabled = request !== REQUESTS.classe;
    if (subject) subject.value = (request ?? REQUESTS.message).subject;
  };
  for (const input of fields) input.value = draft.get(input.name) ?? "";
  for (const radio of radios) radio.checked = draft.get(radio.name) === radio.value;
  for (const input of ofClass?.querySelectorAll("input") ?? []) input.required = true;
  follow();
  form.addEventListener("input", () => {
    for (const input of fields) draft.set(input.name, input.value);
    for (const radio of radios) if (radio.checked) draft.set(radio.name, radio.value);
    follow();
  });
}
