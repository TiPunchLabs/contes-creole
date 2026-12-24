import { libraryLabel } from "@shared/brand";
import type { ReadingLang } from "./languages";
import { READER_STRINGS } from "./strings";

/** Screen shown when a tale's files cannot be loaded: try again, or go back to the library. */
export function showLoadFailure(
  root: HTMLElement,
  lang: ReadingLang,
  events: { onRetry(): void; onLeave(): void },
): HTMLElement {
  const t = READER_STRINGS[lang];
  const el = document.createElement("div");
  el.className = "app-fallback";
  el.lang = lang;
  el.setAttribute("role", "alert");
  el.innerHTML = `
    <p class="app-fallback-title">${t.failure}</p>
    <p class="app-fallback-text">${t.failureHelp}</p>
    <div class="app-fallback-actions">
      <button type="button" class="app-fallback-retry">${t.retry}</button>
      <button type="button" class="app-fallback-leave">${libraryLabel(lang)}</button>
    </div>`;
  el.querySelector(".app-fallback-retry")?.addEventListener("click", () => events.onRetry());
  el.querySelector(".app-fallback-leave")?.addEventListener("click", () => events.onLeave());
  root.append(el);
  el.querySelector<HTMLElement>(".app-fallback-retry")?.focus();
  return el;
}
