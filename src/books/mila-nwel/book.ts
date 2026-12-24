import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "mila-nwel",
  order: 6,
  ready: true,
  card: {
    title: "Mila et le cantique oublié",
    titles: {
      gcf: "Mila é kantik obliyé-la",
      en: "Mila and the Forgotten Carol",
      es: "Mila y el villancico olvidado",
    },
    sub: "Un Chanté Nwèl, une chaise de plus",
    theme: "La nuit de Noël",
    themes: { gcf: "Lannuit a Nwèl", en: "Christmas night", es: "La noche de Navidad" },
    lang: "fr",
  },
  cover,
  opening,
  world: () => import("./world/index"),
});
