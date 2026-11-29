import "../fonts";
import "../tokens.css";
import "../site.css";
import { mountPage } from "../layout";
import { PHONE_QUERY, bindParallax } from "../parallax";
import { homeView } from "./home";

const root = document.querySelector<HTMLElement>("#page");
if (root) {
  const phone = window.matchMedia(PHONE_QUERY);
  const page = mountPage(
    root,
    (chrome) => homeView(chrome, { phone: phone.matches, growSlot: import.meta.env.DEV }),
    (el) => {
      const hero = el.querySelector<HTMLElement>(".hero");
      if (hero) bindParallax(hero);
    },
  );
  phone.addEventListener("change", page.render);
}
