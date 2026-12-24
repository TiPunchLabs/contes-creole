import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "ti-kannot",
  order: 1,
  ready: true,
  card: {
    title: "Ti Kannot é Gwo Rako",
    titles: { en: "Ti Kannot and Gwo Rako", es: "Ti Kannot y Gwo Rako" },
    sub: "Larivyè-la té swèf",
    theme: "L’eau",
    themes: { gcf: "Dlo", en: "Water", es: "El agua" },
  },
  cover,
  opening,
  world: () => import("./world/index"),
});
