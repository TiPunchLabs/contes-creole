import type { Lang } from "@app/contract";

/** Interface texts of Mila's own reading controls. */
export interface MilaStrings {
  /** Before a page's number: "Page 05". */
  page: string;
  nav: string;
  previous: string;
  next: string;
  reread: string;
  sound: string;
  soundOff: string;
  soundOn: string;
  motion: string;
  motionOff: string;
  motionOn: string;
  loading: string;
  /** What the crab of page 5 waits for. */
  crab: string;
}

export const MILA_STRINGS: Record<Lang, MilaStrings> = {
  gcf: {
    page: "Paj",
    nav: "Li kont-la",
    previous: "Paj avan",
    next: "Paj apré",
    reread: "Li kont-la ankò",
    sound: "Son",
    soundOff: "Koupé son-la",
    soundOn: "Woumété son-la",
    motion: "Mouvman",
    motionOff: "Arété mouvman-la",
    motionOn: "Woumété mouvman-la",
    loading: "Monn-la ka rivé…",
    crab: "Touché sé zòdi-la pou wouvè on pasaj ba krab-la",
  },
  fr: {
    page: "Page",
    nav: "Lecture du conte",
    previous: "Page précédente",
    next: "Page suivante",
    reread: "Relire le conte",
    sound: "Ambiance sonore",
    soundOff: "Couper l'ambiance sonore",
    soundOn: "Activer l'ambiance sonore",
    motion: "Mouvements",
    motionOff: "Mettre les mouvements en pause",
    motionOn: "Reprendre les mouvements",
    loading: "Le monde se dessine…",
    crab: "Touchez les déchets pour libérer le passage du crabe",
  },
  en: {
    page: "Page",
    nav: "Reading the tale",
    previous: "Previous page",
    next: "Next page",
    reread: "Read the tale again",
    sound: "Background sound",
    soundOff: "Turn off the background sound",
    soundOn: "Turn on the background sound",
    motion: "Movements",
    motionOff: "Pause the movements",
    motionOn: "Resume the movements",
    loading: "The world is taking shape…",
    crab: "Touch the litter to clear the crab's way",
  },
  es: {
    page: "Página",
    nav: "Lectura del cuento",
    previous: "Página anterior",
    next: "Página siguiente",
    reread: "Volver a leer el cuento",
    sound: "Sonido ambiente",
    soundOff: "Quitar el sonido ambiente",
    soundOn: "Activar el sonido ambiente",
    motion: "Movimientos",
    motionOff: "Pausar los movimientos",
    motionOn: "Reanudar los movimientos",
    loading: "El mundo se está dibujando…",
    crab: "Toque los residuos para abrirle paso al cangrejo",
  },
};
