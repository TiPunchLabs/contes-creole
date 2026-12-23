export const LOAD_ERROR = "Kont-la pa ka chajé";

/** Screen shown when a tale's files cannot be loaded: try again, or go back to the library. */
export function showLoadFailure(
  root: HTMLElement,
  events: { onRetry(): void; onLeave(): void },
): HTMLElement {
  const el = document.createElement("div");
  el.className = "app-fallback";
  el.setAttribute("role", "alert");
  el.innerHTML = `
    <p class="app-fallback-title" lang="gcf">${LOAD_ERROR}</p>
    <p class="app-fallback-text" lang="fr">Le conte n’a pas pu être chargé. Vérifiez la connexion, puis réessayez.</p>
    <div class="app-fallback-actions">
      <button type="button" class="app-fallback-retry" lang="fr">Réessayer</button>
      <button type="button" class="app-fallback-leave" lang="fr">Bibliothèque</button>
    </div>`;
  el.querySelector(".app-fallback-retry")?.addEventListener("click", () => events.onRetry());
  el.querySelector(".app-fallback-leave")?.addEventListener("click", () => events.onLeave());
  root.append(el);
  el.querySelector<HTMLElement>(".app-fallback-retry")?.focus();
  return el;
}
