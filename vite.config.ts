import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { CLASSES_HREF, CLASSES_OLD_ROUTE, SECTIONS, type Section } from "./src/site/sections.ts";

/** Absolute path of a folder relative to this config file. */
const dir = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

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
 * - the old "Les contes des classes" page is redirected to its section of the home page, as
 *   netlify.toml does on the host.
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
      res.setHeader("Location", CLASSES_HREF);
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

/** The site's configuration for a section list; the default export uses SECTIONS. */
export function createConfig(sections: readonly Section[] = SECTIONS) {
  return defineConfig({
    // Multi-page site: an unknown path is a 404, as on the host, not the home page.
    appType: "mpa",
    plugins: [sectionPages(sections)],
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
