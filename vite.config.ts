import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { runnerImport, type Connect, type Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { parse as parseYaml } from "yaml";
import { AHEAD_FILE } from "./src/site/ahead.ts";
import { checkProverbsFile } from "./src/site/proverbs-content.ts";
import {
  CLASSES_OLD_ROUTE,
  CLASSES_ROUTE,
  NOT_FOUND_ROUTE,
  OLD_TREE_ROUTE,
  READER_ROUTE,
  SECTIONS,
  taleIdAt,
  type Section,
} from "./src/site/sections.ts";
import { BRAND_NAME } from "./src/shared/brand.ts";
import type * as Static from "./src/site/static.ts";

/** Absolute path of a folder relative to this config file. */
const dir = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/**
 * Content files (the `.yaml` files under `content/`, hand-edited) are parsed when the site is built or tested and
 * imported as plain data: no parser and no fetch in the browser. The proverbs' file is checked
 * on the way (proverbs-content.ts).
 */
function yamlContent(): Plugin {
  return {
    name: "yaml-content",
    transform(code, id) {
      if (!/\.ya?ml$/.test(id.split("?")[0])) return null;
      const data: unknown = parseYaml(code);
      // A faulty proverbs file stops the build here, naming the entry.
      try {
        checkProverbsFile(id, data);
      } catch (error) {
        this.error(error instanceof Error ? error.message : String(error));
      }
      return { code: `export default ${JSON.stringify(data)};`, map: null };
    },
  };
}

/** The page every section without an `index.html` of its own is served from. */
const TEMPLATE = "src/site/section.html";
/** The page every tale's own page ("/contes/<id>/") is served from. */
const TALE_TEMPLATE = "src/site/tale.html";
/** The page of an unknown address, at the root of the site: the host serves it with status 404. */
const NOT_FOUND = NOT_FOUND_ROUTE.slice(1);

const ALIAS = {
  "@app": dir("./src/app"),
  "@shared": dir("./src/shared"),
  "@books": dir("./src/books"),
};

let staticSite: Promise<typeof Static> | undefined;

/**
 * The site's own account of its pages (src/site/static.ts: the tales' pages, each page's content
 * and head, the root files), loaded once through Vite's module runner: it reads the same views,
 * tale registry and content files as the pages themselves.
 */
function site(): Promise<typeof Static> {
  staticSite ??= runnerImport<typeof Static>(dir("./src/site/static.ts"), {
    root: dir("."),
    configFile: false,
    logLevel: "warn",
    plugins: [yamlContent()],
    resolve: { alias: ALIAS },
  }).then((result) => result.module);
  return staticSite;
}

/** Pages that are no section of the site: the reader, and the former address of the tales. */
const OTHER_ROUTES = [READER_ROUTE, OLD_TREE_ROUTE];

/** Whether a route has a hand-written page (the library, the reader) rather than the shared one. */
const hasOwnPage = (route: string): boolean => existsSync(dir(`.${route}index.html`));

/** Escapes a text for an HTML attribute or text node. */
const esc = (text: string): string =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** The shared tale page with one tale's title and description. */
const fillTale = (html: string, tale: Static.TalePage): string =>
  html
    .replaceAll("__TALE_TITLE__", esc(tale.title))
    .replaceAll("__TALE_DESCRIPTION__", esc(tale.description));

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
 *   the host;
 * - every published tale gets its own page under the library, "/contes/<id>/", from the shared
 *   tale page (TALE_TEMPLATE), served and emitted the same way;
 * - the page of an unknown address (NOT_FOUND) is built with the others, and the preview server
 *   answers an unknown address with it and status 404, as the host does.
 */
function sectionPages(sections: readonly Section[]): Plugin {
  const routes = [...sections.map((section) => section.route), ...OTHER_ROUTES];
  const shared = sections.filter((section) => !hasOwnPage(section.route));
  const sharedAt = (url: string | undefined): Section | undefined =>
    shared.find((section) => section.route === (url ?? "").split("?")[0]);

  const pathOf = (url: string | undefined): string => (url ?? "").split("?")[0];

  const closingSlash: Connect.NextHandleFunction = (req, res, next) => {
    // The host takes a sent form, then shows the page it names: here only the page is shown.
    if (req.method === "POST") req.method = "GET";
    const [path, query] = (req.url ?? "").split("?");
    if (`${path.replace(/\/$/, "")}/` === CLASSES_OLD_ROUTE) {
      res.statusCode = 301;
      res.setHeader("Location", CLASSES_ROUTE);
      res.end();
      return;
    }
    if (!routes.includes(`${path}/`) && !taleIdAt(`${path}/`)) return next();
    if (path.endsWith("/")) return next();
    res.statusCode = 301;
    res.setHeader("Location", `${path}/${query ? `?${query}` : ""}`);
    res.end();
  };
  const serveShared: Connect.NextHandleFunction = (req, _res, next) => {
    if (sharedAt(req.url)) req.url = `/${TEMPLATE}`;
    else if (!hasOwnPage(pathOf(req.url)) && taleIdAt(pathOf(req.url)))
      req.url = `/${TALE_TEMPLATE}`;
    next();
  };

  return {
    name: "section-pages",
    enforce: "post",
    config: () => ({
      build: {
        rolldownOptions: {
          // One HTML entry per page: the home, the pages written by hand (the library, the
          // reader…) and the shared section page.
          input: {
            main: dir("./index.html"),
            ...Object.fromEntries(
              routes
                .filter(hasOwnPage)
                .map((route) => [route.replaceAll("/", ""), dir(`.${route}index.html`)]),
            ),
            ...(shared.length ? { section: dir(`./${TEMPLATE}`) } : {}),
            tale: dir(`./${TALE_TEMPLATE}`),
            notfound: dir(`./${NOT_FOUND}`),
          },
        },
      },
    }),
    configureServer(server) {
      server.middlewares.use(closingSlash);
      server.middlewares.use(serveShared);
    },
    configurePreviewServer(server) {
      server.middlewares.use(closingSlash);
      // After the built files: an unknown address gets the 404 page, as on the host. The address
      // of a page reaches this point already rewritten to its `index.html`.
      return () =>
        server.middlewares.use((req, res, next) => {
          const out = resolve(server.config.root, server.config.build.outDir);
          const file = resolve(out, `.${decodeURIComponent(pathOf(req.url))}`);
          if (file.startsWith(out) && existsSync(file) && statSync(file).isFile()) return next();
          const page = resolve(out, NOT_FOUND);
          res.statusCode = 404;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(existsSync(page) ? readFileSync(page) : "Not found");
        });
    },
    transformIndexHtml: {
      order: "pre",
      async handler(html, ctx) {
        html = html.replaceAll("%BRAND%", esc(BRAND_NAME));
        const section = sharedAt(ctx.originalUrl);
        if (section) return fill(html, section);
        const id = ctx.originalUrl && taleIdAt(pathOf(ctx.originalUrl));
        const tale = id && (await site()).talePages().find((entry) => entry.id === id);
        return tale ? fillTale(html, tale) : html;
      },
    },
    async generateBundle(_options, bundle) {
      const page = bundle[TEMPLATE];
      if (page?.type === "asset") {
        for (const section of shared)
          this.emitFile({
            type: "asset",
            fileName: `${section.route.slice(1)}index.html`,
            source: fill(String(page.source), section),
          });
        delete bundle[TEMPLATE];
      }
      const talePage = bundle[TALE_TEMPLATE];
      if (talePage?.type === "asset") {
        for (const tale of (await site()).talePages())
          this.emitFile({
            type: "asset",
            fileName: `${tale.route.slice(1)}index.html`,
            source: fillTale(String(talePage.source), tale),
          });
        delete bundle[TALE_TEMPLATE];
      }
    },
  };
}

/**
 * Writes, beside each tale's page, the list of the files its reader asks for (AHEAD_FILE): the
 * library fetches them while the book opens (src/site/ahead.ts). The world comes first.
 */
function taleFiles(): Plugin {
  return {
    name: "tale-files",
    apply: "build",
    enforce: "post",
    async generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((file) => file.type === "chunk");
      /** A chunk with everything it brings along: chunks, styles, pictures, models. */
      const gather = (fileName: string, found: Set<string>): void => {
        const chunk = chunks.find((file) => file.fileName === fileName);
        if (!chunk || found.has(fileName)) return;
        found.add(fileName);
        for (const name of chunk.viteMetadata?.importedCss ?? []) found.add(name);
        for (const name of chunk.imports) gather(name, found);
        for (const name of chunk.viteMetadata?.importedAssets ?? []) found.add(name);
      };
      for (const { id, route } of (await site()).talePages()) {
        const own = new RegExp(`/books/${id}/(world/index\\.ts|story/[^/]+\\.md)`);
        const reader = chunks.filter((file) => file.isEntry && file.name === "lire");
        const parts = chunks.filter((file) => own.test(file.facadeModuleId ?? ""));
        if (!parts.length || !reader.length) this.error(`no reader's files found for "${id}"`);
        const files = new Set<string>();
        for (const chunk of parts) gather(chunk.fileName, files);
        const shell = new Set<string>();
        for (const chunk of reader) gather(chunk.fileName, shell);
        // The reader knows every tale: their covers are not for this one. Its fonts come in several
        // alphabets: the page picks its own.
        for (const name of shell) if (/\.(js|css)$/.test(name)) files.add(name);
        const list = [...files].filter((name) => !/\.woff2?$/.test(name)).map((name) => `/${name}`);
        this.emitFile({
          type: "asset",
          fileName: `${route.slice(1)}${AHEAD_FILE}`,
          source: JSON.stringify(list),
        });
      }
    },
  };
}

/**
 * Packs the 3D models (gzip, under the same name): the host compresses texts, not them, and they
 * are more than halved. The loader unpacks them (src/shared/garden/model.ts).
 */
function packedModels(): Plugin {
  return {
    name: "packed-models",
    apply: "build",
    enforce: "post",
    generateBundle(_options, bundle) {
      for (const file of Object.values(bundle))
        if (file.type === "asset" && file.fileName.endsWith(".glb"))
          file.source = new Uint8Array(gzipSync(file.source, { level: 9 }));
    },
  };
}

/** Reads back a text escaped for HTML (`esc`). */
const unesc = (text: string): string =>
  text.replace(
    /&(amp|lt|gt|quot|#39);/g,
    (_, name: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[name]!,
  );

/** The route a built page is served at: "/" for index.html, "/contes/" for contes/index.html. */
const routeOf = (fileName: string): string => `/${fileName.replace(/index\.html$/, "")}`;

/**
 * Makes every built page readable and findable as it is delivered, before any script runs
 * (src/site/static.ts says what and why):
 * - its content, as its view draws it in French, is written into `#page` (the reader gets a
 *   `<noscript>` text instead); the page's script draws it again on load;
 * - its head gets the icons and, unless it is unlisted (404, reader), its canonical address, link preview
 *   and structured data, from the title and description the page already carries;
 * - sitemap.xml (the pages to be found, as built: no list kept by hand), robots.txt and llms.txt
 *   are written at the root.
 */
function staticPages(sections: readonly Section[]): Plugin {
  return {
    name: "static-pages",
    apply: "build",
    enforce: "post",
    async generateBundle(_options, bundle) {
      const { pageBody, pageHead, readerNoscript, rootFiles } = await site();
      const pages: Static.PageFacts[] = [];
      // The views name the pictures of the books by their source file, as in dev: here they get
      // the names they are built under.
      const built = new Map<string, string>();
      for (const file of Object.values(bundle))
        if (file.type === "asset")
          for (const source of file.originalFileNames) built.set(`/${source}`, `/${file.fileName}`);
      const withAssets = (content: string): string =>
        content.replace(/\/src\/[^"\s,]+/g, (source) => built.get(source) ?? source);
      for (const file of Object.values(bundle)) {
        if (file.type !== "asset" || !file.fileName.endsWith(".html")) continue;
        const html = String(file.source);
        const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
        const description = /<meta\s+name="description"\s+content="([^"]*)"/.exec(html)?.[1];
        if (!title || !description)
          this.error(`${file.fileName}: a page needs a <title> and a meta description`);
        const page = {
          route: routeOf(file.fileName),
          title: unesc(title),
          description: unesc(description),
        };
        pages.push(page);
        const body = pageBody(page.route, sections);
        const [slot, content] =
          page.route === OLD_TREE_ROUTE
            ? ["</body>", "</body>"]
            : body === null
              ? ['<div id="app"></div>', `${readerNoscript()}\n    <div id="app"></div>`]
              : ['<div id="page"></div>', `<div id="page">${withAssets(body)}</div>`];
        if (!html.includes(slot)) this.error(`${file.fileName}: no ${slot} to fill`);
        // Function replacements: the content is written as it is, "$" included.
        file.source = html
          .replace(slot, () => content)
          .replace("</head>", () => `  ${pageHead(page, sections)}\n  </head>`);
      }
      pages.sort((a, b) => a.route.localeCompare(b.route));
      for (const [fileName, source] of Object.entries(rootFiles(pages, sections)))
        this.emitFile({ type: "asset", fileName, source });
    },
  };
}

/** The title face's file for Latin text, among the built assets: the site pages' and the reader's. */
const SITE_FONT = /fredoka-latin-wdth-normal.*\.woff2$/;
const READER_FONT = /newsreader-latin-wght-normal.*\.woff2$/;

/**
 * The first render of a built site page: it waits for the page's script (`blocking="render"`),
 * since the pages are drawn by that script and a change of page must show the page itself, never an
 * empty one (the reader: the tale's first picture); and the title face is preloaded, so the
 * headings are set in it from that first render. The former address of the tales shows nothing.
 */
function firstRender(): Plugin {
  return {
    name: "first-render",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (ctx.path.startsWith(OLD_TREE_ROUTE)) return html;
        const face = ctx.path.startsWith(READER_ROUTE) ? READER_FONT : SITE_FONT;
        const font = Object.keys(ctx.bundle ?? {}).find((name) => face.test(name));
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
    plugins: [
      yamlContent(),
      sectionPages(sections),
      firstRender(),
      packedModels(),
      taleFiles(),
      staticPages(sections),
    ],
    resolve: { alias: ALIAS },
  });
}

export default createConfig();
