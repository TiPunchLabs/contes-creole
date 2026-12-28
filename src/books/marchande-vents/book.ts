import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "marchande-vents",
  order: 7,
  ready: true,
  card: {
    title: "La marchande mystérieuse",
    titles: {
      gcf: "Machann mistérye-la",
      en: "The Mysterious Seller",
      es: "La vendedora misteriosa",
    },
    sub: "Cinq sachets, cinq coins de l’île",
    theme: "Les vents de l’île",
    themes: {
      gcf: "Sé van a péyi-la",
      en: "The winds of the island",
      es: "Los vientos de la isla",
    },
    lang: "fr",
  },
  cover,
  opening,
  world: () => import("./world/index"),
});
