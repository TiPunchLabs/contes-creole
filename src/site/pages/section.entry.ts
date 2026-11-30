import "../fonts";
import "../tokens.css";
import "../site.css";
import { mountPage } from "../layout";
import { sectionAt } from "../sections";
import { soonView } from "./soon";

const root = document.querySelector<HTMLElement>("#page");
const section = sectionAt(location.pathname);
if (root && section) mountPage(root, (chrome) => soonView(section, chrome));
