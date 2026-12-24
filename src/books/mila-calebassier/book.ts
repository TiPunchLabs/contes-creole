import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "mila-calebassier",
  order: 5,
  ready: true,
  card: {
    title: "Mila et le calebassier magique",
    titles: {
      gcf: "Mila é pyé kalbas majik-la",
      en: "Mila and the Magic Calabash Tree",
      es: "Mila y el calabacero mágico",
    },
    sub: "Une lumière confiée, une promesse",
    theme: "Le jardin",
    themes: { gcf: "Jaden-la", en: "The garden", es: "El jardín" },
    lang: "fr",
  },
  cover,
  opening,
  world: () => import("./world/index"),
});
