import { character, type CharacterPicture } from "./characters";
import { getLang, onLang, setLang, syncLang } from "./lang";
import { lawnEdge, sectionScene } from "./landscape";
import { treeHref } from "./links";
import { HOME, SECTIONS, type Section, type SiteLang } from "./sections";
import { TALES, type TaleList } from "./tales";
import { LANG_LABELS, STRINGS } from "./strings";

/** Escapes a text for HTML content and attribute values. */
export function esc(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

/** A click that follows a link in place: main button, no modifier key. */
export function plainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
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
  /** The tales the footer lists; the site's own when absent. */
  tales?: TaleList;
}

/**
 * The navigation shared by every page: brand, one link per section, language switch, and the
 * section marked `primary` as the one button.
 */
export function siteNav({ lang, current, menuOpen = false, sections = SECTIONS }: Chrome): string {
  const t = STRINGS[lang];
  const link = (section: Section): string =>
    `<a${section.primary ? ' class="site-action"' : ""} href="${section.route}"${section.id === current ? ' aria-current="page"' : ""}>${section.primary ? ICON_PLAY : ""}${esc(section.text[lang].nav)}</a>`;
  const plain = sections.filter((section) => !section.primary).map(link);
  const primary = sections.filter((section) => section.primary).map(link);
  return `
    <nav class="site-nav" aria-label="${esc(t.mainNav)}">
      <a class="site-brand" href="${HOME}" lang="gcf">${LOGO}Pyébwa a Konesans</a>
      <button type="button" class="site-menu-toggle" aria-expanded="${menuOpen}" aria-controls="site-menu" aria-label="${esc(menuOpen ? t.closeMenu : t.openMenu)}">${menuOpen ? ICON_CLOSE : ICON_MENU}</button>
      <div class="site-menu" id="site-menu"${menuOpen ? " data-open" : ""}>${plain.join("")}${langSwitch(lang, t.language)}${primary.join("")}</div>
    </nav>`;
}

/**
 * The footer shared by every page, in columns: the brand and its presenting line, one link per
 * section, and the tales, each leading to its card in the tree.
 */
export function siteFooter({ lang, sections = SECTIONS, tales = TALES }: Chrome): string {
  const t = STRINGS[lang];
  const links = sections
    .map((section) => `<li><a href="${section.route}">${esc(section.text[lang].nav)}</a></li>`)
    .join("");
  const taleLinks = tales.tales
    .map(
      (tale) =>
        `<li><a href="${treeHref(tale.id)}" lang="${tale.lang}">${esc(tale.title)}</a></li>`,
    )
    .join("");
  return `
    <footer class="site-footer"><div class="wrap">
      <div class="footer-brand">
        <a class="site-brand" href="${HOME}" lang="gcf">${LOGO}Pyébwa a Konesans</a>
        <p lang="gcf"><strong>tipunchlabs</strong> ka prézanté Kont Gwadloup</p>
      </div>
      <nav class="footer-col" aria-label="${esc(t.footerNav)}">
        <h2>${esc(t.sections)}</h2>
        <ul>${links}</ul>
      </nav>
      <nav class="footer-col" aria-labelledby="pied-contes">
        <h2 id="pied-contes" lang="gcf">Sé kont-la</h2>
        <ul>${taleLinks}</ul>
      </nav>
    </div></footer>`;
}

/**
 * The band every page goes down through before its footer: the earth under the lawn. `content`
 * sits in it (a tale to start with, a way to the tree). With a `guide`, the lawn's rounded edge
 * tops the band and that character stands on it (section pages).
 */
export function soil(content = "", guide?: CharacterPicture): string {
  const edge = guide
    ? `${lawnEdge()}<div class="soil-guide" aria-hidden="true">${character(guide, "(max-width: 720px) 120px, 200px")}</div>`
    : "";
  return `<div class="soil${content ? "" : " is-bare"}${guide ? " has-edge" : ""}">${edge}${content ? `<div class="wrap soil-content">${content}</div>` : ""}</div>`;
}

/** Link jumping over the navigation, shown on keyboard focus. */
export function skipLink(lang: SiteLang): string {
  return `<a class="site-skip" href="#contenu">${esc(STRINGS[lang].skip)}</a>`;
}

/**
 * The template of a section page: shared navigation, heading on a dusk sky above a layered
 * landscape where the section's guide stands (Konpè Lapen, Konpè Zanba: renders of their 3D
 * models), `content` on the cream page, then under the lawn's edge down through the earth
 * (`closing` sits there, with `closingGuide` standing on the edge) to the shared footer. `lede`
 * replaces the section's sentence under the title.
 */
export function sectionPage(
  section: Section,
  chrome: Chrome,
  content: string,
  lede?: string,
  closing?: string,
  closingGuide?: CharacterPicture,
): string {
  const { lang } = chrome;
  const text = section.text[lang];
  return `
    ${skipLink(lang)}
    <header class="section-head">
      ${sectionScene(section.id)}
      ${siteNav({ ...chrome, current: section.id })}
      <div class="wrap section-head-text">
        <p class="kicker">${esc(STRINGS[lang].section)}</p>
        <h1>${esc(text.title)}</h1>
        <p class="lede">${esc(lede ?? text.description)}</p>
      </div>
    </header>
    <main id="contenu" class="section-content"><div class="wrap">${content}</div>${soil(closing, closingGuide)}</main>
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
