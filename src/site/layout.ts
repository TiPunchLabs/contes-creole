import { LANGS } from "@app/contract";
import { BRAND_NAME } from "@shared/brand";
import { bindFlamboyant, flowers } from "./flamboyant";
import { DEFAULT_LANG, getLang, onLang, setLang, syncLang } from "./lang";
import { CREDIT_URL, LICENCE_URL } from "./links";
import { enterTitle } from "./page-turn";
import { CLASSES_ROUTE, HOME, SECTIONS, type Section, type SiteLang, sectionAt } from "./sections";
import { LANG_CODES, LANG_LABELS, STRINGS } from "./strings";

/** Escapes a text for HTML content and attribute values. */
export function esc(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

/** A title for HTML, its hyphenated words ("obliyé-la") never cut at the end of a line. */
export function whole(title: string): string {
  return esc(title).replace(/[^\s-]+(?:-[^\s-]+)+/g, '<span class="insecable">$&</span>');
}

/** The arrow of a link that leads somewhere, in the accent colour. */
export const ICON_ARROW = `<svg class="icon-arrow" width="24" height="14" viewBox="0 0 24 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 7h20M16 1.5 21.5 7 16 12.5"/></svg>`;
/** Three bars; the style sheet turns them into a cross while the menu is open. */
const ICON_MENU = `<svg width="28" height="22" viewBox="0 0 28 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M1 2h26"/><path d="M1 11h26"/><path d="M1 20h26"/></svg>`;
/** The magnifier of a search field. */
const ICON_SEARCH = `<svg class="icon-search" width="20" height="20" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7.5"/><path d="M17 17l6 6"/></svg>`;

/** Said after a link that opens a new tab. */
export const newTab = (lang: SiteLang): string =>
  `<span class="sr-only"> ${esc(STRINGS[lang].newTab)}</span>`;

/**
 * The signature: the emblem (an open book whose fold grows into a tree), in flower, the
 * name in real text. It leads home.
 */
const SIGNATURE = `<a class="signature" href="${HOME}"><span class="signature-tree"><img class="signature-emblem" src="/brand/embleme-clair.svg" alt="" width="112" height="72">${flowers(true)}</span><span class="signature-name" lang="gcf">${esc(BRAND_NAME)}</span></a>`;

/** A search field: a magnifier, the label as its placeholder. */
export function searchField(id: string, label: string, value: string): string {
  return `
    <div class="search">
      <label class="sr-only" for="${id}">${esc(label)}</label>
      ${ICON_SEARCH}
      <input id="${id}" type="search" placeholder="${esc(label)}" value="${esc(value)}" autocomplete="off">
    </div>`;
}

/** The switch between languages, under their short names; `pressed` is the language in use, underlined and announced. */
export function langSwitch(pressed: SiteLang, label: string): string {
  const button = (lang: SiteLang): string =>
    `<button type="button" data-lang="${lang}" lang="${lang}" aria-pressed="${lang === pressed}" aria-label="${LANG_LABELS[lang]}" title="${LANG_LABELS[lang]}">${LANG_CODES[lang]}</button>`;
  return `<div class="site-lang choices" role="group" aria-label="${esc(label)}">${LANGS.map(button).join("")}</div>`;
}

export interface Chrome {
  lang: SiteLang;
  /** Id of the section whose page this is, underlined in the menu; none at all on the home. */
  current?: string;
  menuOpen?: boolean;
  sections?: readonly Section[];
}

/**
 * The header shared by every page: the signature, one link per section of the menu (`menu`,
 * folded under a button on small screens), the language switch, always in sight.
 */
export function siteHead({ lang, current, menuOpen = false, sections = SECTIONS }: Chrome): string {
  const t = STRINGS[lang];
  const links = sections
    .filter((section) => section.menu)
    .map(
      (section) =>
        `<li><a href="${section.route}"${section.id === current ? ' aria-current="page"' : ""}>${esc(section.text[lang].nav)}</a></li>`,
    )
    .join("");
  return `
    <header class="site-head"${current === undefined ? " data-arrivee" : ""}><div class="contenu">
      ${SIGNATURE}
      <nav class="site-nav" aria-label="${esc(t.mainNav)}">
        <button type="button" class="site-menu-toggle" aria-expanded="${menuOpen}" aria-controls="site-menu" aria-label="${esc(menuOpen ? t.closeMenu : t.openMenu)}">${ICON_MENU}</button>
        <div class="site-menu-fold" id="site-menu"${menuOpen ? " data-open" : ""}><ul class="site-menu">${links}</ul></div>
      </nav>
      ${langSwitch(lang, t.language)}
    </div></header>`;
}

/** The TiPunchLabs mark and name, one link to its site (public/brand/, from the owner's logo). */
const credit = (lang: SiteLang): string =>
  `<a href="${CREDIT_URL}" target="_blank" rel="noopener"><img src="/brand/tipunchlabs-40.webp" srcset="/brand/tipunchlabs-40.webp 1x, /brand/tipunchlabs-80.webp 2x" alt="" width="40" height="32" loading="lazy" decoding="async"><strong>tipunchlabs</strong>${newTab(lang)}</a>`;

/**
 * The footer shared by every page, on ink like the header: the house's name, the credit, the
 * sections the menu leaves out, the licence.
 */
export function siteFooter({ lang, sections = SECTIONS }: Chrome): string {
  const t = STRINGS[lang];
  const links = sections
    .filter((section) => !section.menu && !section.within)
    .map((section) => `<li><a href="${section.route}">${esc(section.text[lang].nav)}</a></li>`)
    .join("");
  const licence = `<li><a href="${LICENCE_URL}${t.deed}" target="_blank" rel="noopener license">${esc(t.licence)} CC BY-NC 4.0${newTab(lang)}</a></li>`;
  return `
    <footer class="site-footer"><div class="footer-tree">${flowers(false)}</div><div class="contenu">
      <div class="footer-house">
        <p class="footer-name" lang="gcf">${esc(BRAND_NAME)}</p>
        <p class="footer-credit">${credit(lang)}</p>
      </div>
      <nav aria-label="${esc(t.footerNav)}"><ul class="footer-links">${links}${licence}</ul></nav>
    </div></footer>`;
}

/** A page's closing invitation: `body` (markup) and one link (`href`, `label`). */
export function band(title: string, body: string, href: string, label: string): string {
  return `
    <section class="band" aria-labelledby="bande-titre">
      <div><h2 id="bande-titre">${title}</h2>${body}</div>
      <a class="btn" href="${href}">${esc(label)}${ICON_ARROW}</a>
    </section>`;
}

/** The invitation to classes to write the next tale, leading to the "En classe" page. */
export function classesBand({ lang, sections }: Chrome): string {
  const label = sectionAt(CLASSES_ROUTE, sections)?.text[lang].nav ?? "";
  return band(esc(STRINGS[lang].classesInvite), "", CLASSES_ROUTE, label);
}

/** Link jumping over the navigation, shown on keyboard focus. */
export function skipLink(lang: SiteLang): string {
  return `<a class="site-skip" href="#contenu">${esc(STRINGS[lang].skip)}</a>`;
}

/**
 * A page of the site: the skip link, the shared header with `current` marked, the content opening
 * on `head` (the heading and what stands beside it; empty when `main` holds the heading), the
 * shared footer.
 */
export function page(chrome: Chrome, current: string, head: string, main: string): string {
  return `
    ${skipLink(chrome.lang)}
    ${siteHead({ ...chrome, current })}
    <main id="contenu" class="contenu page" tabindex="-1">
      ${head ? `<div class="page-head">${head}</div>` : ""}
      ${main}
    </main>
    ${siteFooter(chrome)}`;
}

/** The page of a section with no page written for it: its heading, its sentence, `content`. */
export function sectionPage(section: Section, chrome: Chrome, content: string): string {
  const text = section.text[chrome.lang];
  const head = `<h1>${esc(text.title)}</h1><p class="lede">${esc(text.description)}</p>`;
  return page(chrome, section.id, head, `${content}${classesBand(chrome)}`);
}

/**
 * Renders a page into `root` and again on every language change (made here, or on another page
 * before the browser brought this one back from its cache); wires the shared header (language
 * switch, small-screen menu, Escape). `view` gets the current language and menu state, `bind`
 * the fresh DOM. Returns `render`, for a page that redraws on its own state.
 */
export function mountPage(
  root: HTMLElement,
  view: (chrome: Chrome) => string,
  bind?: (root: HTMLElement) => void,
): { render(): void } {
  let menuOpen = false;
  // The built page and its title are in the default language.
  const builtTitle = document.title;
  const flower = bindFlamboyant();
  /** Opens or closes the menu where it stands: a page drawn again could not animate it. */
  const setMenu = (open: boolean): void => {
    menuOpen = open;
    const { openMenu, closeMenu } = STRINGS[getLang()];
    const toggle = root.querySelector<HTMLButtonElement>(".site-menu-toggle");
    toggle?.setAttribute("aria-expanded", String(open));
    toggle?.setAttribute("aria-label", open ? closeMenu : openMenu);
    root.querySelector("#site-menu")?.toggleAttribute("data-open", open);
    toggle?.focus();
  };
  const render = (): void => {
    const lang = getLang();
    root.innerHTML = view({ lang, menuOpen });
    const heading = root.querySelector("h1")?.textContent;
    document.title = lang === DEFAULT_LANG ? builtTitle : `${heading} — ${BRAND_NAME}`;
    root.querySelector(".site-menu-toggle")?.addEventListener("click", () => setMenu(!menuOpen));
    for (const button of root.querySelectorAll<HTMLButtonElement>("[data-lang]")) {
      button.addEventListener("click", () => {
        const next = button.dataset.lang as SiteLang;
        setLang(next);
        root.querySelector<HTMLButtonElement>(`[data-lang="${next}"]`)?.focus();
      });
    }
    flower(root);
    bind?.(root);
  };
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuOpen) setMenu(false);
  });
  onLang(render);
  // A page restored from the back/forward cache kept its old texts: follow the stored language.
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) syncLang();
  });
  render();
  void enterTitle(root);
  return { render };
}
