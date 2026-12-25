import type { Lang } from "./contract";

/** Interface texts of the reader, around every tale. */
export interface ReaderStrings {
  loading: string;
  /** Between the house's name and the tale's title, while the tale is prepared. */
  presents: string;
  /** The screen shown when a tale cannot be loaded. */
  failure: string;
  failureHelp: string;
  retry: string;
  /** Name of the language switch. */
  language: string;
  hideText: string;
  showText: string;
  previous: string;
  next: string;
  reread: string;
  /** The first page's hint: with a wheel or keys, and on a smartphone. */
  scrollHint: string;
  swipeHint: string;
}

export const READER_STRINGS: Record<Lang, ReaderStrings> = {
  gcf: {
    loading: "Kont-la ka chajé…",
    presents: "ka prézanté",
    failure: "Kont-la pa ka chajé",
    failureHelp: "Gadé si ou konèkté, épi éséyé ankò.",
    retry: "Éséyé ankò",
    language: "Lang pou li",
    hideText: "Kaché tèks-la",
    showText: "Montré tèks-la",
    previous: "Paj avan",
    next: "Paj apré",
    reread: "Li kont-la ankò",
    scrollHint: "Désann pou kontinyé",
    swipeHint: "Glisé pou kontinyé",
  },
  fr: {
    loading: "Le conte se charge…",
    presents: "présente",
    failure: "Le conte n’a pas pu être chargé",
    failureHelp: "Vérifiez la connexion, puis réessayez.",
    retry: "Réessayer",
    language: "Langue de lecture",
    hideText: "Masquer le texte",
    showText: "Afficher le texte",
    previous: "Page précédente",
    next: "Page suivante",
    reread: "Relire le conte",
    scrollHint: "Défilez pour continuer",
    swipeHint: "Glissez pour continuer",
  },
  en: {
    loading: "The tale is loading…",
    presents: "presents",
    failure: "The tale could not be loaded",
    failureHelp: "Check your connection, then try again.",
    retry: "Try again",
    language: "Reading language",
    hideText: "Hide the text",
    showText: "Show the text",
    previous: "Previous page",
    next: "Next page",
    reread: "Read the tale again",
    scrollHint: "Scroll to continue",
    swipeHint: "Swipe to continue",
  },
  es: {
    loading: "El cuento se está cargando…",
    presents: "presenta",
    failure: "No se ha podido cargar el cuento",
    failureHelp: "Compruebe la conexión e inténtelo de nuevo.",
    retry: "Reintentar",
    language: "Idioma de lectura",
    hideText: "Ocultar el texto",
    showText: "Mostrar el texto",
    previous: "Página anterior",
    next: "Página siguiente",
    reread: "Volver a leer el cuento",
    scrollHint: "Desplácese para continuar",
    swipeHint: "Deslice para continuar",
  },
};
