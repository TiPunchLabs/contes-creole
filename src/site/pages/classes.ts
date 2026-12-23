import { ICON_ARROW, NEW_TAB, page, type Chrome } from "../layout";
import { CONTACT_URL } from "../links";
import { CLASSES_ID } from "../sections";

const STEPS = ["Imaginer le conte", "Préparer le projet", "Partager votre proposition"];

/**
 * "En classe": the invitation to primary school teachers: the question as heading, the invitation
 * and its three steps, the way to the owner's contact form; then the details the teachers need
 * (each one's part, how to present a project), the owner's French text as written. The content is
 * French whatever the site's language.
 */
export function classesView(chrome: Chrome): string {
  const head = `<h1 id="classes-title" lang="fr">Et si le prochain conte venait de votre classe&nbsp;?</h1>`;
  const main = `
    <div class="classes" lang="fr">
      <section class="classes-invite" aria-labelledby="classes-title">
        <p class="classes-intro-line">Votre classe imagine une histoire. Construisons ensemble son adaptation.</p>
        <ol class="classes-steps">
          ${STEPS.map((step) => `<li>${step}</li>`).join("")}
        </ol>
        <p class="actions">
          <a class="btn classes-propose" href="${CONTACT_URL}" target="_blank" rel="noopener">Proposer un conte de classe${ICON_ARROW}${NEW_TAB}</a>
          <a class="more" href="#proposer">Voir comment proposer un projet</a>
        </p>
      </section>
      <div class="classes-head">
        <p class="kicker">Les contes des classes</p>
        <p class="lede classes-lead">Vos élèves imaginent une histoire, en français, en créole guadeloupéen ou dans les deux langues. Contes Créoles peut lui donner vie dans le <span lang="gcf">Pyébwa a Konesans</span>, avec sa propre couverture, ses personnages et son univers.</p>
        <p class="classes-audience">Une invitation aux enseignants du primaire.</p>
      </div>
      <section class="classes-part" aria-labelledby="classes-roles-title">
        <h2 id="classes-roles-title">À chacun sa part</h2>
        <div class="classes-cards">
          <div class="classes-card">
            <h3>En classe</h3>
            <ul>
              <li>Les élèves imaginent et écrivent leur conte.</li>
              <li>Vous organisez les ateliers d'écriture et de narration, et choisissez les langues de travail.</li>
              <li>Si nécessaire, vous vous entourez d'intervenants pour accompagner le travail en créole guadeloupéen.</li>
              <li>La classe participe à la validation de sa création.</li>
            </ul>
          </div>
          <div class="classes-card">
            <h3>Contes Créoles</h3>
            <ul>
              <li>Étudie votre proposition avec vous.</li>
              <li>Prend ensuite le relais pour donner vie au conte retenu dans son univers numérique&nbsp;: couverture, illustrations, univers visuel, en 2D, en mouvement ou en 3D selon le récit.</li>
              <li>L'intègre au site pour qu'il puisse être lu et partagé.</li>
            </ul>
          </div>
        </div>
      </section>
      <section class="classes-part" id="proposer" aria-labelledby="classes-propose-title">
        <h2 id="classes-propose-title">Présenter votre projet</h2>
        <p class="classes-intro">Écrivez-nous par le formulaire de contact de TiPunchLabs. Commencez votre message par cet objet, puis indiquez&nbsp;:</p>
        <div class="classes-cards">
          <div class="classes-card">
            <p class="classes-subject">
              <span>Objet&nbsp;:</span>
              <strong class="classes-subject-text">Projet Contes Créoles — Classe</strong>
              <button type="button" class="classes-copy" hidden>Copier l'objet</button>
              <span class="classes-copy-status" role="status"></span>
            </p>
            <ul>
              <li>le nom de l'école et la commune&nbsp;;</li>
              <li>le niveau de la classe&nbsp;;</li>
              <li>la langue envisagée&nbsp;: français, créole guadeloupéen ou les deux&nbsp;;</li>
              <li>quelques lignes sur le projet, même s'il n'est encore qu'une idée.</li>
            </ul>
          </div>
          <div class="classes-card classes-send">
            <p class="classes-privacy">Aucune information sur les élèves n'est nécessaire.</p>
            <p><a class="btn classes-cta" href="${CONTACT_URL}" target="_blank" rel="noopener"><span>Proposer un projet de classe</span>${ICON_ARROW}${NEW_TAB}</a></p>
            <p class="classes-note">Chaque proposition fait l'objet d'un échange. La publication d'un conte se décide ensemble, après validation de son adaptation et accord sur les autorisations nécessaires.</p>
          </div>
        </div>
      </section>
    </div>`;
  return page(chrome, CLASSES_ID, head, main);
}

/**
 * Reveals the "copy the subject" button when the clipboard is usable, so a teacher on a phone can
 * paste the subject into the contact form. Without it the subject stays readable on the page.
 */
export function enhanceCopy(
  root: ParentNode,
  clipboard: Pick<Clipboard, "writeText"> | undefined,
): void {
  const button = root.querySelector<HTMLButtonElement>(".classes-copy");
  const subject = root.querySelector(".classes-subject-text")?.textContent?.trim();
  const status = root.querySelector(".classes-copy-status");
  if (!button || !subject || !status || !clipboard) return;
  button.hidden = false;
  button.addEventListener("click", () => {
    clipboard.writeText(subject).then(
      () => (status.textContent = "Objet copié"),
      () => (status.textContent = "Copie impossible : recopiez l'objet ci-dessus"),
    );
  });
}
