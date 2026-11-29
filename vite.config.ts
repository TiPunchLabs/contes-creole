import { fileURLToPath } from "node:url";
import type { Connect, Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { SECTIONS } from "./src/site/sections.ts";

/** Absolute path of a folder relative to this config file. */
const dir = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/** Every page besides the home: one per section, plus "Les contes des classes". */
const ROUTES = [...SECTIONS.map((section) => section.route), "/contes-des-classes/"];

/**
 * Serves `/arbre` like the host does: Netlify answers a page path without its closing slash with
 * a redirect to the folder, where the dev and preview servers would fall back to the home page.
 */
function closingSlash(): Plugin {
  const redirect: Connect.NextHandleFunction = (req, res, next) => {
    const [path, query] = (req.url ?? "").split("?");
    if (!ROUTES.includes(`${path}/`)) return next();
    res.statusCode = 301;
    res.setHeader("Location", `${path}/${query ? `?${query}` : ""}`);
    res.end();
  };
  return {
    name: "closing-slash",
    configureServer: (server) => void server.middlewares.use(redirect),
    configurePreviewServer: (server) => void server.middlewares.use(redirect),
  };
}

export default defineConfig({
  // Multi-page site: an unknown path is a 404, as on the host, not the home page.
  appType: "mpa",
  plugins: [closingSlash()],
  build: {
    rolldownOptions: {
      // One HTML entry per route: the home, each section (Three.js loads on the tree page only),
      // and "Les contes des classes". A section added to SECTIONS brings its page with it.
      input: {
        main: dir("./index.html"),
        ...Object.fromEntries(
          ROUTES.map((route) => [route.replaceAll("/", ""), dir(`.${route}index.html`)]),
        ),
      },
    },
  },
  resolve: {
    alias: {
      "@app": dir("./src/app"),
      "@shared": dir("./src/shared"),
      "@tree": dir("./src/tree"),
      "@books": dir("./src/books"),
    },
  },
});
