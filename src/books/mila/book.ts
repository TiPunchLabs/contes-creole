import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "mila",
  order: 4,
  ready: true,
  card: {
    title: "Mila et le lambi qui avait perdu son chant",
    titles: {
      gcf: "Mila é lambi-la ki té pèd chanté a-y",
      en: "Mila and the Conch That Lost Its Song",
      es: "Mila y la caracola que había perdido su canto",
    },
    sub: "Un soir, au bord de la mer",
    theme: "La mer",
    themes: { gcf: "Lanmè-la", en: "The sea", es: "El mar" },
    lang: "fr",
  },
  cover,
  opening,
  immersive: () => import("./world/index"),
});
