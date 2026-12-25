import type { SiteLang } from "../sections";

/** The about page's own texts. `licence` follows the licence's link. */
export interface AboutTexts {
  line: string;
  brief: string;
  who: [question: string, before: string, after: string];
  what: [question: string, answer: string];
  whom: [question: string, answer: string];
  how: [question: string, answer: string];
  licence: [name: string, answer: string];
  contribute: string;
  correction: string;
  contribution: string;
}

export const ABOUT: Record<SiteLang, AboutTexts> = {
  fr: {
    line: "réunit des contes inspirés de la culture antillaise à lire en créole guadeloupéen, en français, en anglais et en espagnol.",
    brief: "En bref",
    who: ["Qui\u00a0?", "est un projet de", ", qui le conçoit et le publie."],
    what: [
      "Quoi\u00a0?",
      "Des contes inspirés de la culture antillaise à lire en créole guadeloupéen (kréyòl), en français, en anglais ou en espagnol, avec des proverbes kréyòl expliqués.",
    ],
    whom: [
      "Pour qui\u00a0?",
      "Pour les enfants, leurs familles et les classes du primaire et du collège, en Guadeloupe et ailleurs.",
    ],
    how: [
      "Comment\u00a0?",
      "Les contes ont été générés par intelligence artificielle (IA). Lorsqu'un conte est une création originale, il porte ce fanion\u00a0:",
    ],
    licence: [
      "Licence",
      "\u00a0: l'utilisation non commerciale est libre, à condition de citer «\u00a0Pyébwa a Konesans — Kont Gwadloup\u00a0», par TiPunchLabs. Toute utilisation commerciale demande une autorisation écrite préalable.",
    ],
    contribute: "Contribuer",
    correction: "Signaler une correction",
    contribution: "Proposer une contribution",
  },
  gcf: {
    line: "ka prézanté kont ki ka pran lidé an kilti Zantiy, pou li an kréyòl, an fransé, an anglé é an èspanyòl.",
    brief: "An dé mo",
    who: ["Kimoun\u00a0?", "sé on pwojé a", ". Sé yo ki fè-y é ki pibliyé-y."],
    what: [
      "Ki biten\u00a0?",
      "Kont ki ka pran lidé an kilti Zantiy, pou li an kréyòl, an fransé, an anglé oben an èspanyòl, épi pwovèb kréyòl.",
    ],
    whom: [
      "Pou kimoun\u00a0?",
      "Pou timoun, fanmi a-yo é klas a lékòl primè é kolèj, an Gwadloup é lòt koté.",
    ],
    how: [
      "Ki jan\u00a0?",
      "Sé kont-la fèt épi entélijans artifisyèl (IA). Lè on kont sé on kréyasyon orijinal, i ka pòté ti drapo-lasa\u00a0:",
    ],
    licence: [
      "Lisans",
      "\u00a0: ou lib sèvi épi sé kont-la si ou pa ka fè lajan épi yo, é si ou ka di non a «\u00a0Pyébwa a Konesans — Kont Gwadloup\u00a0», pa TiPunchLabs. Pou fè lajan épi yo, fò ou mandé on otorizasyon ékri avan.",
    ],
    contribute: "Patisipé",
    correction: "Signalé on koreksyon",
    contribution: "Pwopozé on kontribisyon",
  },
  en: {
    line: "brings together tales inspired by French Caribbean culture to read in Guadeloupean Creole, French, English and Spanish.",
    brief: "In short",
    who: ["Who?", "is a project by", ", who design and publish it."],
    what: [
      "What?",
      "Tales inspired by French Caribbean culture to read in Guadeloupean Creole (Kréyòl), French, English or Spanish, with Kréyòl proverbs explained.",
    ],
    whom: [
      "Who for?",
      "For children, their families and primary and lower secondary school classes, in Guadeloupe and beyond.",
    ],
    how: [
      "How?",
      "The tales were generated with artificial intelligence (AI). When a tale is an original creation, it carries this flag:",
    ],
    licence: [
      "Licence",
      ": non-commercial use is free, provided you credit “Pyébwa a Konesans — Kont Gwadloup”, by TiPunchLabs. Any commercial use requires prior written permission.",
    ],
    contribute: "Contribute",
    correction: "Report a correction",
    contribution: "Suggest a contribution",
  },
  es: {
    line: "reúne cuentos inspirados en la cultura antillana para leer en criollo guadalupeño, en francés, en inglés y en español.",
    brief: "En pocas palabras",
    who: ["¿Quién?", "es un proyecto de", ", que lo diseña y lo publica."],
    what: [
      "¿Qué?",
      "Cuentos inspirados en la cultura antillana para leer en criollo guadalupeño (kréyòl), en francés, en inglés o en español, con proverbios en kréyòl explicados.",
    ],
    whom: [
      "¿Para quién?",
      "Para los niños, sus familias y las clases de primaria y secundaria, en Guadalupe y en otros lugares.",
    ],
    how: [
      "¿Cómo?",
      "Los cuentos se han generado con inteligencia artificial (IA). Cuando un cuento es una creación original, lleva este banderín:",
    ],
    licence: [
      "Licencia",
      ": el uso no comercial es libre, siempre que se cite «Pyébwa a Konesans — Kont Gwadloup», de TiPunchLabs. Todo uso comercial requiere una autorización previa por escrito.",
    ],
    contribute: "Contribuir",
    correction: "Señalar una corrección",
    contribution: "Proponer una contribución",
  },
};
