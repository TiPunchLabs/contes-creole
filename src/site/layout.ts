import { ICON_SEARCH } from "./drawings";
import { getLang, onLang, setLang, syncLang } from "./lang";
import { CREDIT_URL, treeHref } from "./links";
import { createMotion } from "./motion";
import { CLASSES_ROUTE, HOME, SECTIONS, type Section, type SiteLang } from "./sections";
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

/** The arrow closing a button or a link that leads somewhere, as on the owner's mockup. */
export const ICON_ARROW = `<svg class="icon-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12 12 4M5.5 4H12v6.5"/></svg>`;
export const ICON_BACK = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>`;
const ICON_MENU = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6H17M3 10H17M3 14H17"/></svg>`;
const ICON_CLOSE = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5 15 15M15 5 5 15"/></svg>`;
/** The site's name as its logo: display type, "Konesans" in the accent colour. */
const BRAND = `<a class="site-brand" href="${HOME}" lang="gcf">Pyébwa a <span class="accent">Konesans</span></a>`;

/**
 * A heading's text with its end in the accent colour: `tail` when the text ends with it, its last
 * word otherwise.
 */
export function accent(text: string, tail?: string): string {
  const clean = text.trimEnd();
  const cut =
    tail && clean.endsWith(tail) ? clean.length - tail.length : clean.lastIndexOf(" ") + 1;
  const head = clean.slice(0, cut).trimEnd();
  return `${head ? `${esc(head)} ` : ""}<span class="accent">${esc(clean.slice(cut))}</span>`;
}

/** A search field as on the mockups: a magnifier, the label as its placeholder. */
export function searchField(id: string, label: string, value: string): string {
  return `
    <div class="search">
      <label class="sr-only" for="${id}">${esc(label)}</label>
      ${ICON_SEARCH}
      <input id="${id}" type="search" placeholder="${esc(label)}" value="${esc(value)}" autocomplete="off">
    </div>`;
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
 * The navigation shared by every page, a rounded bar: the name, one link per section of the menu
 * (`menu`), the language switch.
 */
export function siteNav({ lang, current, menuOpen = false, sections = SECTIONS }: Chrome): string {
  const t = STRINGS[lang];
  const links = sections
    .filter((section) => section.menu)
    .map(
      (section) =>
        `<a href="${section.route}"${section.id === current ? ' aria-current="page"' : ""}>${esc(section.text[lang].nav)}</a>`,
    )
    .join("");
  return `
    <nav class="site-nav" aria-label="${esc(t.mainNav)}">
      ${BRAND}
      <button type="button" class="site-menu-toggle" aria-expanded="${menuOpen}" aria-controls="site-menu" aria-label="${esc(menuOpen ? t.closeMenu : t.openMenu)}">${menuOpen ? ICON_CLOSE : ICON_MENU}</button>
      <div class="site-menu" id="site-menu"${menuOpen ? " data-open" : ""}><div class="site-links">${links}</div>${langSwitch(lang, t.language)}</div>
    </nav>`;
}

/**
 * The footer's credit: the TiPunchLabs mark, in the footer's colours (public/brand/, made from the
 * owner's logo), and the name, as one link to its site. The picture is decoration inside the
 * named link.
 */
const CREDIT = `<a href="${CREDIT_URL}" target="_blank" rel="noopener"><img src="/brand/tipunchlabs-40.webp" srcset="/brand/tipunchlabs-40.webp 1x, /brand/tipunchlabs-80.webp 2x" alt="" width="40" height="32" loading="lazy" decoding="async"><strong>tipunchlabs</strong><span class="sr-only" lang="fr"> (s'ouvre dans un nouvel onglet)</span></a>`;

/**
 * The footer shared by every page, in columns: the name and its presenting line, one link per
 * section (the menu's, then the about page and the tree), and the tales, each leading to its card
 * in the tree.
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
        ${BRAND}
        <p class="footer-credit">${CREDIT}</p>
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
 * A peach band closing a page: one display sentence (`title`, markup), a rule, one button
 * (`action`, markup). `lang` when its text is not in the page's language.
 */
export function band(title: string, action: string, lang?: SiteLang): string {
  return `
    <section class="band"${lang ? ` lang="${lang}"` : ""} aria-labelledby="bande-titre" data-reveal>
      <h2 id="bande-titre">${title}</h2>
      <span class="band-rule" aria-hidden="true"></span>
      ${action}
    </section>`;
}

/** The band inviting classes to write the next tale, leading to the "En classe" page; in French. */
export function classesBand(): string {
  return band(
    `Et si le prochain conte venait de <span class="accent">votre classe</span>&nbsp;?`,
    `<a class="btn" href="${CLASSES_ROUTE}">En classe${ICON_ARROW}</a>`,
    "fr",
  );
}

/** Link jumping over the navigation, shown on keyboard focus. */
export function skipLink(lang: SiteLang): string {
  return `<a class="site-skip" href="#contenu">${esc(STRINGS[lang].skip)}</a>`;
}

/**
 * A page in the family of the home: the skip link, the shared navigation with `current` marked,
 * `head` (the display heading and what stands beside it), `main`, the shared footer.
 */
export function page(chrome: Chrome, current: string, head: string, main: string): string {
  return `
    ${skipLink(chrome.lang)}
    <header class="page-head">
      ${siteNav({ ...chrome, current })}
      ${head}
    </header>
    ${main}
    ${siteFooter(chrome)}`;
}

/** A section's display heading: its title, the end in the accent colour on a line of its own. */
export function sectionTitle(section: Section, lang: SiteLang): string {
  const text = section.text[lang];
  return `<h1>${accent(text.title, text.accent)}</h1>`;
}

/**
 * The template of a section that has no page written for it: its heading, its sentence,
 * `content`, the classes' band.
 */
export function sectionPage(section: Section, chrome: Chrome, content: string): string {
  const { lang } = chrome;
  return page(
    chrome,
    section.id,
    `<div class="wrap page-head-in">
      ${sectionTitle(section, lang)}
      <p class="page-side lede">${esc(section.text[lang].description)}</p>
    </div>`,
    `<main id="contenu" class="page-content"><div class="wrap">${content}${classesBand()}</div></main>`,
  );
}

/**
 * Renders a page into `root` and again on every language change (made here, or on another page
 * before the browser brought this one back from its cache); wires the shared navigation (language
 * switch, mobile menu, Escape) and the page's motion (motion.ts). `view` gets the current language and menu state, `bind`
 * the fresh DOM. Returns `render`, for a page that redraws on its own state.
 */
export function mountPage(
  root: HTMLElement,
  view: (chrome: Chrome) => string,
  bind?: (root: HTMLElement) => void,
): { render(): void } {
  let menuOpen = false;
  const motion = createMotion(root);
  const render = (): void => {
    root.innerHTML = view({ lang: getLang(), menuOpen });
    motion.apply();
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
