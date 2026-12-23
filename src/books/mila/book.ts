import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "mila",
  order: 4,
  ready: true,
  card: {
    title: "Mila et le lambi qui avait perdu son chant",
    sub: "Un soir, au bord de la mer",
    theme: "La mer",
    lang: "fr",
  },
  cover,
  opening,
  immersive: () => import("./world/index"),
});
