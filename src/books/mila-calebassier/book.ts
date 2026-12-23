import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "mila-calebassier",
  order: 5,
  ready: true,
  card: {
    title: "Mila et le calebassier magique",
    titles: { gcf: "Mila é pyé kalbas majik-la" },
    sub: "Une lumière confiée, une promesse",
    theme: "Le jardin",
    lang: "fr",
  },
  cover,
  opening,
  world: () => import("./world/index"),
});
