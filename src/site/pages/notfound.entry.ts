import "../fonts";
import "../tokens.css";
import "../site.css";
import "../pages.css";
import { mountPage } from "../layout";
import { notFoundView } from "./notfound";

// The page of an unknown address (404.html).
const root = document.querySelector<HTMLElement>("#page");
if (root) mountPage(root, notFoundView);
