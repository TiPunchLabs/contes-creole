import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { parse as parseYaml } from "yaml";
import { checkLexiconFile } from "./src/site/lexicon-content.ts";
import {
  CLASSES_OLD_ROUTE,
  CLASSES_ROUTE,
  SECTIONS,
  TREE_ROUTE,
  type Section,
} from "./src/site/sections.ts";

/** Absolute path of a folder relative to this config file. */
const dir = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/**
 * Content files (the `.yaml` files under `content/`, hand-edited) are parsed when the site is built or tested and
 * imported as plain data: no parser and no fetch in the browser. The lexicon's files are checked
 * on the way (lexicon-content.ts).
 */
function yamlContent(): Plugin {
  return {
    name: "yaml-content",
    transform(code, id) {
      if (!/\.ya?ml$/.test(id.split("?")[0])) return null;
      const data: unknown = parseYaml(code);
      // A faulty lexicon file stops the build here, naming the entry.
      try {
        checkLexiconFile(id, data);
      } catch (error) {
        this.error(error instanceof Error ? error.message : String(error));
      }
      return { code: `export default ${JSON.stringify(data)};`, map: null };
    },
  };
}

/** The page every section without an `index.html` of its own is served from. */
const TEMPLATE = "src/site/section.html";

/** Whether a route has a hand-written page (the tree, the library) rather than the shared one. */
const hasOwnPage = (route: string): boolean => existsSync(dir(`.${route}index.html`));

/** Escapes a text for an HTML attribute or text node. */
const esc = (text: string): string =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** The shared section page with one section's title and description. */
const fill = (html: string, section: Section): string =>
  html
    .replaceAll("__SECTION_TITLE__", esc(section.text.fr.title))
    .replaceAll("__SECTION_DESCRIPTION__", esc(section.text.fr.description));

/**
 * Gives every section of the list a page, so an entry in SECTIONS is all a new section needs:
 * - a section without `<route>index.html` gets the shared page (TEMPLATE): served at its route by
 *   the dev server, emitted as `<route>index.html` by the build;
 * - `/route` is redirected to `/route/` in dev and preview, as the host does (Netlify answers a
 *   page path without its closing slash with a redirect to the folder);
 * - the first address of the classes' page is redirected to "/en-classe/", as netlify.toml does on
 *   the host.
 */
function sectionPages(sections: readonly Section[]): Plugin {
  const routes = sections.map((section) => section.route);
  const shared = sections.filter((section) => !hasOwnPage(section.route));
  const sharedAt = (url: string | undefined): Section | undefined =>
    shared.find((section) => section.route === (url ?? "").split("?")[0]);

  const closingSlash: Connect.NextHandleFunction = (req, res, next) => {
    const [path, query] = (req.url ?? "").split("?");
    if (`${path.replace(/\/$/, "")}/` === CLASSES_OLD_ROUTE) {
      res.statusCode = 301;
      res.setHeader("Location", CLASSES_ROUTE);
      res.end();
      return;
    }
    if (!routes.includes(`${path}/`)) return next();
    res.statusCode = 301;
    res.setHeader("Location", `${path}/${query ? `?${query}` : ""}`);
    res.end();
  };
  const serveShared: Connect.NextHandleFunction = (req, _res, next) => {
    if (sharedAt(req.url)) req.url = `/${TEMPLATE}`;
    next();
  };

  return {
    name: "section-pages",
    enforce: "post",
    config: () => ({
      build: {
        rolldownOptions: {
          // One HTML entry per page: the home, the pages written by hand (the tree, the library)
          // and the shared section page.
          input: {
            main: dir("./index.html"),
            ...Object.fromEntries(
              routes
                .filter(hasOwnPage)
                .map((route) => [route.replaceAll("/", ""), dir(`.${route}index.html`)]),
            ),
            ...(shared.length ? { section: dir(`./${TEMPLATE}`) } : {}),
          },
        },
      },
    }),
    configureServer(server) {
      server.middlewares.use(closingSlash);
      server.middlewares.use(serveShared);
    },
    configurePreviewServer: (server) => void server.middlewares.use(closingSlash),
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const section = sharedAt(ctx.originalUrl);
        return section ? fill(html, section) : html;
      },
    },
    generateBundle(_options, bundle) {
      const page = bundle[TEMPLATE];
      if (!page || page.type !== "asset") return;
      for (const section of shared)
        this.emitFile({
          type: "asset",
          fileName: `${section.route.slice(1)}index.html`,
          source: fill(String(page.source), section),
        });
      delete bundle[TEMPLATE];
    },
  };
}

/** The display face's file for Latin text, among the built assets. */
const DISPLAY_FONT = /bricolage-grotesque-latin-wdth-normal.*\.woff2$/;

/**
 * The first render of a built site page: it waits for the page's script (`blocking="render"`),
 * since the pages are drawn by that script and a change of page (view transition) must show the
 * page itself, never an empty one; and the display face is preloaded, so the headings are set in
 * it from that first render. The tree page keeps its loader as first render.
 */
function firstRender(): Plugin {
  return {
    name: "first-render",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (ctx.path.startsWith(TREE_ROUTE)) return html;
        const font = Object.keys(ctx.bundle ?? {}).find((name) => DISPLAY_FONT.test(name));
        const preload = font
          ? `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${font}">\n  `
          : "";
        return html
          .replace('<script type="module"', '<script type="module" blocking="render"')
          .replace("</head>", `${preload}</head>`);
      },
    },
  };
}

/** The site's configuration for a section list; the default export uses SECTIONS. */
export function createConfig(sections: readonly Section[] = SECTIONS) {
  return defineConfig({
    // Multi-page site: an unknown path is a 404, as on the host, not the home page.
    appType: "mpa",
    plugins: [yamlContent(), sectionPages(sections), firstRender()],
    resolve: {
      alias: {
        "@app": dir("./src/app"),
        "@shared": dir("./src/shared"),
        "@tree": dir("./src/tree"),
        "@books": dir("./src/books"),
      },
    },
  });
}

export default createConfig();
