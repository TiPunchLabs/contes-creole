import { getLang, onLang, setLang, syncLang } from "./lang";
import { HOME, SECTIONS, type Section, type SiteLang } from "./sections";
import { LANG_LABELS, STRINGS } from "./strings";

/** Escapes a text for HTML content and attribute values. */
export function esc(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

export const ICON_ARROW = `<svg class="icon-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>`;
export const ICON_BACK = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>`;
export const ICON_PLAY = `<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M5 3 15 9 5 15Z" fill="currentColor"/></svg>`;
const ICON_MENU = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6H17M3 10H17M3 14H17"/></svg>`;
const ICON_CLOSE = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5 15 15M15 5 5 15"/></svg>`;
const LOGO = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="11" rx="14" ry="6" fill="#3F7A2C"/><circle cx="10" cy="9" r="2.5" fill="#DB4F2C"/><circle cx="17" cy="7" r="2.5" fill="#DB4F2C"/><circle cx="23" cy="10" r="2.5" fill="#EE7A2E"/><rect x="14.5" y="15" width="3" height="14" rx="1.5" fill="#B9825A"/></svg>`;

/** A section's stroked icon. */
export function sectionIcon(section: Section): string {
  return `<svg class="icon-section" width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${section.icon}</svg>`;
}

/** The two-position Kréyòl / Français switch; `pressed` is the language shown as chosen. */
export function langSwitch(pressed: SiteLang, label: string, name = "lang"): string {
  const button = (lang: SiteLang): string =>
    `<button type="button" data-${name}="${lang}" lang="${lang}" aria-pressed="${lang === pressed}">${LANG_LABELS[lang]}</button>`;
  return `<div class="site-lang" role="group" aria-label="${esc(label)}">${button("gcf")}${button("fr")}</div>`;
}

export interface Chrome {
  lang: SiteLang;
  /** Id of the section whose page this is, underlined in the menu. */
  current?: string;
  menuOpen?: boolean;
  sections?: readonly Section[];
}

/** The navigation shared by every page: brand, one link per section, language switch. */
export function siteNav({ lang, current, menuOpen = false, sections = SECTIONS }: Chrome): string {
  const t = STRINGS[lang];
  const links = sections
    .map(
      (section) =>
        `<a href="${section.route}"${section.id === current ? ' aria-current="page"' : ""}>${esc(section.text[lang].nav)}</a>`,
    )
    .join("");
  return `
    <nav class="site-nav" aria-label="${esc(t.mainNav)}">
      <a class="site-brand" href="${HOME}" lang="gcf">${LOGO}Pyébwa a Konesans</a>
      <button type="button" class="site-menu-toggle" aria-expanded="${menuOpen}" aria-controls="site-menu" aria-label="${esc(menuOpen ? t.closeMenu : t.openMenu)}">${menuOpen ? ICON_CLOSE : ICON_MENU}</button>
      <div class="site-menu" id="site-menu"${menuOpen ? " data-open" : ""}>${links}${langSwitch(lang, t.language)}</div>
    </nav>`;
}

/** The footer shared by every page: the presenting line and one link per section. */
export function siteFooter({ lang, sections = SECTIONS }: Chrome): string {
  const links = sections
    .map((section) => `<a href="${section.route}">${esc(section.text[lang].nav)}</a>`)
    .join("");
  return `
    <footer class="site-footer"><div class="wrap">
      <p lang="gcf"><strong>tipunchlabs</strong> ka prézanté Kont Gwadloup</p>
      <nav aria-label="${esc(STRINGS[lang].footerNav)}">${links}</nav>
    </div></footer>`;
}

/** Link jumping over the navigation, shown on keyboard focus. */
export function skipLink(lang: SiteLang): string {
  return `<a class="site-skip" href="#contenu">${esc(STRINGS[lang].skip)}</a>`;
}

const BAND = `<svg class="section-band" viewBox="0 0 1440 200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90C120 40 260 30 420 70C560 20 700 16 860 56C1000 10 1180 0 1440 70V200H0Z" fill="#CDAFAA"/><path d="M0 130C200 96 420 104 600 120C800 96 1040 96 1240 112C1360 104 1440 108 1440 116V200H0Z" fill="#A9B47E"/><path d="M0 170C360 150 760 154 1100 160C1300 158 1440 162 1440 168V200H0Z" fill="#B5BC78"/></svg>`;

/**
 * The template of a section page: shared navigation, heading on the pink sky above a strip of
 * hills, `content` on cream, shared footer. `lede` replaces the section's sentence under the title.
 */
export function sectionPage(
  section: Section,
  chrome: Chrome,
  content: string,
  lede?: string,
): string {
  const { lang } = chrome;
  const text = section.text[lang];
  return `
    ${skipLink(lang)}
    <header class="section-head">
      ${BAND}
      ${siteNav({ ...chrome, current: section.id })}
      <div class="wrap section-head-text">
        <p class="kicker">${esc(STRINGS[lang].section)}</p>
        <h1>${esc(text.title)}</h1>
        <p class="lede">${esc(lede ?? text.description)}</p>
      </div>
    </header>
    <main id="contenu" class="section-content"><div class="wrap">${content}</div></main>
    ${siteFooter(chrome)}`;
}

/**
 * Renders a page into `root` and again on every language change (made here, or on another page
 * before the browser brought this one back from its cache); wires the shared navigation (language
 * switch, mobile menu, Escape). `view` gets the current language and menu state, `bind`
 * the fresh DOM. Returns `render`, for a page that redraws on its own state.
 */
export function mountPage(
  root: HTMLElement,
  view: (chrome: Chrome) => string,
  bind?: (root: HTMLElement) => void,
): { render(): void } {
  let menuOpen = false;
  const render = (): void => {
    root.innerHTML = view({ lang: getLang(), menuOpen });
    const toggle = root.querySelector<HTMLButtonElement>(".site-menu-toggle");
    toggle?.addEventListener("click", () => {
      menuOpen = !menuOpen;
      render();
      root.querySelector<HTMLButtonElement>(".site-menu-toggle")?.focus();
    });
    for (const button of root.querySelectorAll<HTMLButtonElement>("[data-lang]")) {
      button.addEventListener("click", () => {
        const next = button.dataset.lang === "gcf" ? "gcf" : "fr";
        setLang(next);
        root.querySelector<HTMLButtonElement>(`[data-lang="${next}"]`)?.focus();
      });
    }
    bind?.(root);
  };
  root.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menuOpen) return;
    menuOpen = false;
    render();
    root.querySelector<HTMLButtonElement>(".site-menu-toggle")?.focus();
  });
  onLang(render);
  // A page restored from the back/forward cache kept its old texts: follow the stored language.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) syncLang();
  });
  render();
  return { render };
}
