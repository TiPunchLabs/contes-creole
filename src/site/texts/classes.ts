import type { SiteLang } from "../sections";

/** The texts of "En classe". `lead` is cut around the house's name. */
export interface ClassesTexts {
  title: string;
  line: string;
  steps: readonly string[];
  propose: string;
  how: string;
  kicker: string;
  lead: [before: string, after: string];
  audience: string;
  parts: string;
  inClass: string;
  classPart: readonly string[];
  housePart: readonly string[];
  present: string;
  intro: string;
  asked: readonly string[];
  privacy: string;
  send: string;
  note: string;
}

export const CLASSES: Record<SiteLang, ClassesTexts> = {
  fr: {
    title: "Et si le prochain conte venait de votre classe\u00a0?",
    line: "Votre classe imagine une histoire. Construisons ensemble son adaptation.",
    steps: ["Imaginer le conte", "Préparer le projet", "Partager votre proposition"],
    propose: "Proposer un conte de classe",
    how: "Voir comment proposer un projet",
    kicker: "Les contes des classes",
    lead: [
      "Vos élèves imaginent une histoire, en créole guadeloupéen, en français, en anglais ou en espagnol. Contes Créoles peut lui donner vie dans le",
      ", avec sa propre couverture, ses personnages et son univers.",
    ],
    audience: "Une invitation aux enseignants du primaire.",
    parts: "À chacun sa part",
    inClass: "En classe",
    classPart: [
      "Les élèves imaginent et écrivent leur conte.",
      "Vous organisez les ateliers d'écriture et de narration, et choisissez les langues de travail.",
      "Si nécessaire, vous vous entourez d'intervenants pour accompagner le travail en créole guadeloupéen.",
      "La classe participe à la validation de sa création.",
    ],
    housePart: [
      "Étudie votre proposition avec vous.",
      "Prend ensuite le relais pour donner vie au conte retenu dans son univers numérique\u00a0: couverture, illustrations, univers visuel, en 2D, en mouvement ou en 3D selon le récit.",
      "L'intègre au site pour qu'il puisse être lu et partagé.",
    ],
    present: "Présenter votre projet",
    intro: "Le formulaire se remplit en quelques minutes. Il vous demande\u00a0:",
    asked: [
      "le nom de l'école et la commune\u00a0;",
      "le niveau de la classe\u00a0;",
      "la langue envisagée\u00a0: créole guadeloupéen, français, anglais, espagnol ou plusieurs\u00a0;",
      "quelques lignes sur le projet, même s'il n'est encore qu'une idée.",
    ],
    privacy: "Aucune information sur les élèves n'est nécessaire.",
    send: "Proposer un projet de classe",
    note: "Chaque proposition fait l'objet d'un échange. La publication d'un conte se décide ensemble, après validation de son adaptation et accord sur les autorisations nécessaires.",
  },
  gcf: {
    title: "É si pwochen kont-la té ka sòti an klas a-zòt\u00a0?",
    line: "Klas a-zòt ka envanté on istwa. Annou travay ansanm pou fè-y vin on kont ka boujé.",
    steps: ["Envanté kont-la", "Préparé pwojé-la", "Voyé pwopozisyon a-zòt"],
    propose: "Pwopozé on kont a klas",
    how: "Vwè ki jan pou pwopozé on pwojé",
    kicker: "Kont a sé klas-la",
    lead: [
      "Sé zélèv a-zòt ka envanté on istwa, an kréyòl Gwadloup, an fransé, an anglé oben an èspanyòl. Contes Créoles pé ba-y lavi adan",
      ", épi kouvèti a-y, pèsonnaj a-y é monn a-y.",
    ],
    audience: "On envitasyon pou sé mèt é sé mètrès lékòl primè.",
    parts: "Chakmoun ni pa a-y",
    inClass: "An klas",
    classPart: [
      "Sé zélèv-la ka envanté é ka ékri kont a-yo.",
      "Zòt ka òganizé sé moman-la pou ékri é pou rakonté, é zòt ka chwazi lang a travay-la.",
      "Si zòt bizwen, zòt ka chèché moun pou akonpangné travay-la an kréyòl Gwadloup.",
      "Klas-la ka patisipé lè i fo di si kont-la bon.",
    ],
    housePart: [
      "Ka gadé pwopozisyon a-zòt ansanm épi zòt.",
      "Apré sa, ka ba kont-la lavi adan monn nimérik a-y\u00a0: kouvèti, désen, péyizaj, an 2D, an mouvman oben an 3D, silon istwa-la.",
      "Ka mété-y asi sit-la pou moun pé li-y é patajé-y.",
    ],
    present: "Prézanté pwojé a-zòt",
    intro: "Fòmilè-la ka pran détwa minit. I ka mandé-zòt\u00a0:",
    asked: [
      "non a lékòl-la é komin-la\u00a0;",
      "nivo a klas-la\u00a0;",
      "lang zòt anvi\u00a0: kréyòl Gwadloup, fransé, anglé, èspanyòl oben plizyè\u00a0;",
      "détwa lign asi pwojé-la, menm si i pòkò plis ki on lidé.",
    ],
    privacy: "Nou pa bizwen pon enfòmasyon asi sé zélèv-la.",
    send: "Pwopozé on pwojé a klas",
    note: "Nou ka palé épi zòt asi chak pwopozisyon. Sé ansanm nou ka désidé pibliyé on kont, lè tout moun dakò asi jan i fèt é asi sé otorizasyon-la i fo.",
  },
  en: {
    title: "What if the next tale came from your class?",
    line: "Your class imagines a story. Let's work together to bring it to life.",
    steps: ["Imagine the tale", "Prepare the project", "Share your proposal"],
    propose: "Propose a class tale",
    how: "See how to propose a project",
    kicker: "Tales from the classroom",
    lead: [
      "Your pupils imagine a story, in Guadeloupean Creole, French, English or Spanish. Contes Créoles can bring it to life in the",
      ", with its own cover, characters and world.",
    ],
    audience: "An invitation to primary school teachers.",
    parts: "Everyone plays a part",
    inClass: "In class",
    classPart: [
      "The pupils imagine and write their tale.",
      "You run the writing and storytelling workshops, and choose the working languages.",
      "If needed, you call on speakers to support the work in Guadeloupean Creole.",
      "The class helps approve its own creation.",
    ],
    housePart: [
      "Looks at your proposal with you.",
      "Then takes over to bring the chosen tale to life in its digital world: cover, illustrations, visual world, in 2D, in motion or in 3D depending on the story.",
      "Adds it to the site so that it can be read and shared.",
    ],
    present: "Present your project",
    intro: "The form takes a few minutes. It asks for:",
    asked: [
      "the name of the school and its town;",
      "the class level;",
      "the language you have in mind: Guadeloupean Creole, French, English, Spanish or several;",
      "a few lines about the project, even if it is still only an idea.",
    ],
    privacy: "No information about the pupils is needed.",
    send: "Propose a class project",
    note: "We discuss every proposal with you. Publishing a tale is decided together, once its adaptation is approved and the necessary permissions are agreed.",
  },
  es: {
    title: "¿Y si el próximo cuento viniera de su clase?",
    line: "Su clase imagina una historia. Construyamos juntos su adaptación.",
    steps: ["Imaginar el cuento", "Preparar el proyecto", "Compartir su propuesta"],
    propose: "Proponer un cuento de clase",
    how: "Ver cómo proponer un proyecto",
    kicker: "Los cuentos de las clases",
    lead: [
      "Sus alumnos imaginan una historia, en criollo guadalupeño, en francés, en inglés o en español. Contes Créoles puede darle vida en el",
      ", con su propia portada, sus personajes y su universo.",
    ],
    audience: "Una invitación a los maestros de primaria.",
    parts: "Cada uno pone su parte",
    inClass: "En clase",
    classPart: [
      "Los alumnos imaginan y escriben su cuento.",
      "Usted organiza los talleres de escritura y narración, y elige las lenguas de trabajo.",
      "Si hace falta, cuenta con personas que acompañen el trabajo en criollo guadalupeño.",
      "La clase participa en la aprobación de su creación.",
    ],
    housePart: [
      "Estudia la propuesta con usted.",
      "Después toma el relevo para dar vida al cuento elegido en su universo digital: portada, ilustraciones, universo visual, en 2D, en movimiento o en 3D según el relato.",
      "Lo incorpora al sitio para que se pueda leer y compartir.",
    ],
    present: "Presentar su proyecto",
    intro: "El formulario se rellena en unos minutos. Le pide:",
    asked: [
      "el nombre de la escuela y el municipio;",
      "el nivel de la clase;",
      "la lengua prevista: criollo guadalupeño, francés, inglés, español o varias;",
      "unas líneas sobre el proyecto, aunque todavía sea solo una idea.",
    ],
    privacy: "No se necesita ninguna información sobre los alumnos.",
    send: "Proponer un proyecto de clase",
    note: "Cada propuesta se comenta con usted. La publicación de un cuento se decide en conjunto, una vez aprobada su adaptación y acordadas las autorizaciones necesarias.",
  },
};
