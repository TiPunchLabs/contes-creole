import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "mila-nwel",
  order: 6,
  ready: true,
  card: {
    title: "Mila et le cantique oublié",
    titles: { gcf: "Mila é kantik obliyé-la" },
    sub: "Un Chanté Nwèl, une chaise de plus",
    theme: "La nuit de Noël",
    lang: "fr",
  },
  cover,
  opening,
  world: () => import("./world/index"),
});
