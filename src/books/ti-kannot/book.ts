import { defineBook } from "@app/contract";
import { cover, opening } from "./cover";

export default defineBook({
  id: "ti-kannot",
  order: 1,
  ready: true,
  card: { title: "Ti Kannot é Gwo Rako", sub: "Larivyè-la té swèf", theme: "Dlo · L’eau" },
  cover,
  opening,
  world: () => import("./world/index"),
});
