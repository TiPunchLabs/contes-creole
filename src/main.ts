import { dismissLoader } from "@app/loader";
import { bootTree } from "./boot";
import { readRequest, withoutRead } from "./site/links";
import { createTreeBar } from "./site/tree-bar";

const root = document.querySelector<HTMLElement>("#app");
const boot = root ? bootTree(root) : null;
const app = boot?.app ?? null;
if (root) createTreeBar(root);
const shown = dismissLoader(
  document.querySelector<HTMLElement>(".loader"),
  boot?.drawn ?? Promise.resolve(),
);

// A "read this tale" link from the site pages: once the tree is shown, dive into the book. The
// request leaves the URL, so a reload rests on the tale's card instead of diving again.
const request = readRequest(location.search);
if (app && request) {
  history.replaceState(null, "", location.pathname + withoutRead(location.search) + location.hash);
  void shown.then(() => app.open(request.taleId, request.lang));
}

// Leaving the page stops the render loop and releases the WebGL resources; a page the browser
// brings back from its cache has nothing left to show, so it loads again.
window.addEventListener("pagehide", () => app?.dispose());
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
