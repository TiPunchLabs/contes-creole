import type { SiteLang } from "../sections";

/** The texts of the contact form and of the page thanking for a message. */
export interface ContactTexts {
  lede: string;
  trap: string;
  required: string;
  request: string;
  requests: { classe: string; correction: string; message: string };
  you: string;
  name: string;
  email: string;
  yourClass: string;
  school: string;
  town: string;
  level: string;
  levelHint: string;
  language: string;
  /** In the order of the values sent (contact.ts). */
  languages: readonly [string, string, string, string, string];
  classHint: string;
  message: string;
  privacyTitle: string;
  privacy: string;
  send: string;
  thanks: string;
  sent: string;
  library: string;
}

export const CONTACT: Record<SiteLang, ContactTexts> = {
  fr: {
    lede: "Un projet de classe, une correction, une question\u00a0? Écrivez-nous, nous vous répondrons par e-mail.",
    trap: "Ne pas remplir\u00a0:",
    required: "Tous les champs sont obligatoires.",
    request: "Votre demande",
    requests: {
      classe: "Proposer un projet de classe",
      correction: "Signaler une correction",
      message: "Poser une question ou autre",
    },
    you: "Vous",
    name: "Votre nom",
    email: "Votre e-mail",
    yourClass: "Votre classe",
    school: "Nom de l'école ou du collège",
    town: "Commune",
    level: "Niveau de la classe",
    levelHint: "Par exemple\u00a0: CM1-CM2, ou 6e.",
    language: "Langue envisagée",
    languages: ["Créole guadeloupéen", "Français", "Anglais", "Espagnol", "Plusieurs langues"],
    classHint:
      "Dans votre message, présentez le projet en quelques lignes, même s'il n'est encore qu'une idée. Aucune information sur les élèves n'est nécessaire.",
    message: "Votre message",
    privacyTitle: "Protection de vos données.",
    privacy:
      "TiPunchLabs, responsable du traitement, utilise ces informations uniquement pour traiter votre demande et vous répondre (base légale\u00a0: mesures prises à votre demande et intérêt légitime à vous répondre). Elles sont reçues par TiPunchLabs et par Netlify, l'hébergeur du site, puis conservées 3\u00a0ans au plus après notre dernier échange. Vous pouvez demander à les consulter, les corriger, les effacer ou en limiter l'usage, ou vous opposer à leur traitement, en nous écrivant par ce formulaire. Vous pouvez aussi saisir la CNIL.",
    send: "Envoyer",
    thanks: "Merci pour votre message\u00a0!",
    sent: "Votre message est envoyé. Nous vous répondrons à l'adresse e-mail indiquée.",
    library: "Voir la bibliothèque",
  },
  gcf: {
    lede: "On pwojé a klas, on koreksyon, on kèsyon\u00a0? Ékri nou, nou ké réponn-vou pa imèl.",
    trap: "Pa ranpli sa\u00a0:",
    required: "Fò ou ranpli tout sé kaz-la.",
    request: "Sa ou ka mandé",
    requests: {
      classe: "Pwopozé on pwojé a klas",
      correction: "Signalé on koreksyon",
      message: "Pozé on kèsyon oben dòt biten",
    },
    you: "Ou menm",
    name: "Non a-w",
    email: "Imèl a-w",
    yourClass: "Klas a-w",
    school: "Non a lékòl-la",
    town: "Komin",
    level: "Nivo a klas-la",
    levelHint: "Pa ègzanp\u00a0: CM1-CM2, oben 6e.",
    language: "Lang ou anvi",
    languages: ["Kréyòl Gwadloup", "Fransé", "Anglé", "Èspanyòl", "Plizyè lang"],
    classHint:
      "Adan mésaj a-w, prézanté pwojé-la an détwa lign, menm si i pòkò plis ki on lidé. Nou pa bizwen pon enfòmasyon asi sé zélèv-la.",
    message: "Mésaj a-w",
    privacyTitle: "Pwotèksyon a enfòmasyon a-w.",
    privacy:
      "Sé TiPunchLabs ki rèsponsab a sé enfòmasyon-lasa. I ka sèvi épi yo sèlman pou okipé dimann a-w é réponn-vou (baz légal\u00a0: sa nou ka fè pas ou mandé-nou-y, é entéré léjitim an nou pou réponn-vou). Sé TiPunchLabs é Netlify, ki ka ébèrjé sit-la, ki ka risivwè-yo. Nou ka gadé-yo 3\u00a0lanné opli apré dènyé fwa nou palé. Ou pé mandé pou vwè-yo, korijé-yo, éfasé-yo, limité jan nou ka sèvi épi yo, oben di ou pa dakò, si ou ékri nou épi fòmilè-lasa. Ou pé osi alé vwè CNIL.",
    send: "Voyé",
    thanks: "Mèsi pou mésaj a-w\u00a0!",
    sent: "Mésaj a-w pati. Nou ké réponn-vou asi adrès imèl-la ou ban nou.",
    library: "Vwè bibliyotèk-la",
  },
  en: {
    lede: "A class project, a correction, a question? Write to us and we will reply by e-mail.",
    trap: "Do not fill in:",
    required: "All fields are required.",
    request: "Your request",
    requests: {
      classe: "Propose a class project",
      correction: "Report a correction",
      message: "Ask a question or something else",
    },
    you: "You",
    name: "Your name",
    email: "Your e-mail",
    yourClass: "Your class",
    school: "Name of the school",
    town: "Town",
    level: "Class level",
    levelHint: "For example: Year 4 or Year 7, or 3rd or 6th grade.",
    language: "Language you have in mind",
    languages: ["Guadeloupean Creole", "French", "English", "Spanish", "Several languages"],
    classHint:
      "In your message, present the project in a few lines, even if it is still only an idea. No information about the pupils is needed.",
    message: "Your message",
    privacyTitle: "Protecting your data.",
    privacy:
      "TiPunchLabs, the data controller, uses this information only to handle your request and reply to you (legal basis: steps taken at your request and our legitimate interest in replying to you). It is received by TiPunchLabs and by Netlify, which hosts the site, then kept for at most 3\u00a0years after our last exchange. You can ask to see it, correct it, erase it or restrict its use, or object to its processing, by writing to us with this form. You can also lodge a complaint with the CNIL, the French data protection authority.",
    send: "Send",
    thanks: "Thank you for your message!",
    sent: "Your message has been sent. We will reply to the e-mail address you gave.",
    library: "See the library",
  },
  es: {
    lede: "¿Un proyecto de clase, una corrección, una pregunta? Escríbanos y le responderemos por correo electrónico.",
    trap: "No rellenar:",
    required: "Todos los campos son obligatorios.",
    request: "Su solicitud",
    requests: {
      classe: "Proponer un proyecto de clase",
      correction: "Señalar una corrección",
      message: "Hacer una pregunta u otra cosa",
    },
    you: "Usted",
    name: "Su nombre",
    email: "Su correo electrónico",
    yourClass: "Su clase",
    school: "Nombre del centro",
    town: "Municipio",
    level: "Nivel de la clase",
    levelHint: "Por ejemplo: 3.º de primaria o 1.º de secundaria.",
    language: "Lengua prevista",
    languages: ["Criollo guadalupeño", "Francés", "Inglés", "Español", "Varias lenguas"],
    classHint:
      "En su mensaje, presente el proyecto en unas líneas, aunque todavía sea solo una idea. No se necesita ninguna información sobre los alumnos.",
    message: "Su mensaje",
    privacyTitle: "Protección de sus datos.",
    privacy:
      "TiPunchLabs, responsable del tratamiento, utiliza esta información únicamente para atender su solicitud y responderle (base jurídica: medidas adoptadas a petición suya e interés legítimo en responderle). La reciben TiPunchLabs y Netlify, que aloja el sitio, y se conserva como máximo 3\u00a0años después de nuestro último contacto. Puede solicitar consultarla, corregirla, borrarla o limitar su uso, u oponerse a su tratamiento, escribiéndonos con este formulario. También puede presentar una reclamación ante la CNIL, la autoridad francesa de protección de datos.",
    send: "Enviar",
    thanks: "¡Gracias por su mensaje!",
    sent: "Su mensaje se ha enviado. Le responderemos a la dirección de correo indicada.",
    library: "Ver la biblioteca",
  },
};
