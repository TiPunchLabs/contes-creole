/** Vignette laid over every universe; the paper's grain is each world's own. */
export function createBackdrop(root: HTMLElement): void {
  const vignette = document.createElement("div");
  vignette.className = "app-vignette";
  root.append(vignette);
}
