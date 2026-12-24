import { ICON_ARROW, esc, page, type Chrome } from "../layout";
import { CONTACT_ROUTE, HOME, LIBRARY_ROUTE, SENT_ROUTE, sectionAt } from "../sections";

/** The form's name in Netlify, which registers it from the built page and receives what it sends. */
export const FORM_NAME = "contact";
/** The field no person sees; Netlify drops what comes with it filled. */
const TRAP = "bot-field";
const LANGUAGES = ["Français", "Créole guadeloupéen", "Les deux langues"];

/** Query parameter choosing the request beforehand: "/contact/?objet=classe". */
const REQUEST_PARAM = "objet";
/** What one may write for: the value sent, and the subject of the e-mail it makes. */
const REQUESTS = {
  classe: { label: "Proposer un projet de classe", subject: "Projet Contes Créoles — Classe" },
  correction: { label: "Signaler une correction", subject: "Contes Créoles — Correction" },
  message: { label: "Poser une question ou autre", subject: "Contes Créoles — Message" },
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
            <label for="${name}">${label}</label>
            <input id="${name}" name="${name}" ${attributes}${hint ? ` aria-describedby="${name}-aide"` : ""}>
            ${hint ? `<span class="field-hint" id="${name}-aide">${hint}</span>` : ""}
          </p>`;

/** The radio buttons of one question. */
const choices = (name: string, values: readonly string[], attributes = ""): string =>
  values
    .map(
      (v) => `<label><input type="radio" name="${name}" value="${v}" ${attributes}> ${v}</label>`,
    )
    .join("\n          ");

/**
 * "Nous écrire": one form for a class's project, a correction or any message, its text in French.
 * A plain HTML form posted to Netlify Forms, so it works without scripts; the host then shows the
 * page at `action`. `form-name` is written here because the page's script draws the form again.
 * The class's questions follow the request in CSS; only `bindContact` makes them required, since a
 * required field out of sight would block the form.
 */
export function contactView(chrome: Chrome): string {
  const title = sectionAt(CONTACT_ROUTE, chrome.sections)?.text[chrome.lang].title ?? "";
  const main = `
    <div class="contact" lang="fr">
      <p class="lede">Un projet de classe, une correction, une question&nbsp;? Écrivez-nous, nous vous répondrons par e-mail.</p>
      <form class="contact-form" name="${FORM_NAME}" method="POST" action="${SENT_ROUTE}" data-netlify="true" netlify-honeypot="${TRAP}">
        <input type="hidden" name="form-name" value="${FORM_NAME}">
        <input type="hidden" name="subject" value="${REQUESTS.message.subject}">
        <p style="display: none"><label>Ne pas remplir&nbsp;: <input name="${TRAP}" tabindex="-1" autocomplete="off"></label></p>
        <p>Tous les champs sont obligatoires.</p>
        <fieldset class="contact-choices">
          <legend>Votre demande</legend>
          ${choices(
            "demande",
            Object.values(REQUESTS).map((request) => request.label),
            "required",
          )}
        </fieldset>
        <fieldset>
          <legend>Vous</legend>${field("nom", "Votre nom", 'autocomplete="name" required')}${field("email", "Votre e-mail", 'type="email" autocomplete="email" required')}
        </fieldset>
        <fieldset class="contact-class">
          <legend>Votre classe</legend>${field("ecole", "Nom de l'école", 'autocomplete="organization"')}${field("commune", "Commune", 'autocomplete="address-level2"')}${field("niveau", "Niveau de la classe", "", "Par exemple&nbsp;: CE2, ou CM1-CM2.")}
          <div class="contact-choices" role="radiogroup" aria-labelledby="langue-envisagee">
          <span id="langue-envisagee">Langue envisagée</span>
          ${choices("langue", LANGUAGES)}
          </div>
          <p class="field-hint">Dans votre message, présentez le projet en quelques lignes, même s'il n'est encore qu'une idée. Aucune information sur les élèves n'est nécessaire.</p>
        </fieldset>
        <p class="field">
          <label for="message">Votre message</label>
          <textarea id="message" name="message" rows="7" required></textarea>
        </p>
        <p class="contact-privacy"><strong>Protection de vos données.</strong> TiPunchLabs, responsable du traitement, utilise ces informations uniquement pour traiter votre demande et vous répondre (base légale&nbsp;: mesures prises à votre demande et intérêt légitime à vous répondre). Elles sont reçues par TiPunchLabs et par Netlify, l'hébergeur du site, puis conservées 3&nbsp;ans au plus après notre dernier échange. Vous pouvez demander à les consulter, les corriger, les effacer ou en limiter l'usage, ou vous opposer à leur traitement, en nous écrivant par ce formulaire. Vous pouvez aussi saisir la CNIL.</p>
        <p class="actions"><button type="submit" class="btn">Envoyer${ICON_ARROW}</button></p>
      </form>
    </div>`;
  return page(chrome, "contact", `<h1>${esc(title)}</h1>`, main);
}

/** The page the host shows once the form is sent. */
export function sentView(chrome: Chrome): string {
  const head = `<h1 lang="fr">Merci pour votre message&nbsp;!</h1>`;
  const main = `
    <div class="soon not-found" lang="fr">
      <p>Votre message est envoyé. Nous vous répondrons à l'adresse e-mail indiquée.</p>
      <p class="actions">
        <a class="btn" href="${LIBRARY_ROUTE}">Voir la bibliothèque${ICON_ARROW}</a>
        <a class="more" href="${HOME}">Accueil</a>
      </p>
    </div>`;
  return page(chrome, "contact", head, main);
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
