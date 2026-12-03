# Report — favicon, 404 page, SEO + GEO/AEO

Mission: contes-creole/2026-12-02-favicon-404-seo
Verdict: PASS
Version: 345946d (the last change to the site; the commit after it adds this report and the preview evidence only, no code)
Branch: feat/favicon-404-seo (from main 9d42050), pushed; PR #58 open, not merged
Preview: https://6b10c30abb780aec5a6a297b--contes-creoles.netlify.app (Netlify deploy permalink of 345946d, immutable)
Model: Claude Fable 5.2 (executor: design, code, texts, judgement); mechanical checks delegated to Sonnet subagents (see Delegations)

## Summary

The site now has icons from the cleaned TiPunchLabs mark, a 404 page in its own style, and is readable
and findable as delivered: every built page carries its content in the HTML, a canonical address on
`https://contes-creoles.tipunchlabs.fr`, link-preview tags with a 1200x630 image and structured data.
`robots.txt`, `sitemap.xml` and `llms.txt` are written by the build. Each published tale has a page of
its own at `/contes/<id>/`. The same 16-item static audit goes from 2 pass / 1 partial / 13 fail to
15 pass / 1 partial / 0 fail. AC1 to AC10 are verified, AC1 with one limit (no capture of a real
browser tab, see Deviations). Six points are for the owner to confirm (Decisions); none blocks the
preview test.

## What was built

- Icons. `art/brand/make_icons.py` (Pillow, `uv run --with pillow --with numpy`) cleans the owner's
  export and writes everything under `public/`. The source alpha was measured: the shapes are at alpha
  250 to 254 over a haze at alpha 1 to 15, so the alpha is stretched to plain 0 and 255 with smooth
  edges, the mark is cropped and centred on a 1024 px square (`art/brand/tipunchlabs-mark.png`, the
  committed master). Outputs: `favicon.ico` (16, 32, 48), `favicon-32.png`, `apple-touch-icon.png`
  (180, on the site's cream, no alpha), `icon-192.png`, `icon-512.png`, `site.webmanifest`. The owner's
  file outside the repository is untouched. No `favicon.svg`: the source is a raster export and no
  tracing tool gives a faithful vector of it.
- 404 page. `404.html` at the root, drawn by `src/site/pages/notfound.ts` with the site's navigation and
  footer: « Page introuvable », the Kréyòl line « Nou pa touvé pon kont. » (the library's existing
  string, no new Kréyòl written), links to the home, the library and the tree. `noindex`, no canonical,
  every address absolute. `vite preview` answers an unknown address with it and status 404, as Netlify
  does.
- Content in the HTML. `src/site/static.ts`, loaded by the build through Vite's module runner, renders
  each page's own view in French into `#page`; the page's script draws it again on load (same views, so
  no second copy of the texts). The tree page gets a `<noscript>` text (what it is, the tales as links);
  the home adds one `<noscript>` sentence saying what the site is, since its drawn page opens on the
  motto alone.
- Head of every page, from one function (`pageHead`): icons, canonical, Open Graph, Twitter card,
  JSON-LD. The share image `public/og/pyebwa-a-konesans.jpg` is the existing still of the tree scene
  cut to 1200x630.
- Tale pages. `/contes/ti-kannot/`, `/contes/mila/`, `/contes/mila-calebassier/`, one per published
  book of the registry (`src/site/tale.html`, `pages/tale.ts`): number and theme, title, « Li kont-la »
  and « Lire le conte » into the tree, then the tale's first page word for word in Kréyòl and in
  French. No tale text was written or changed.
- Structured data. Home: `WebSite` and `Organization` (TiPunchLabs, logo). Tale pages: `Book` (name,
  `inLanguage` gcf and fr, publisher, licence CC BY-NC 4.0, url) and a three-step `BreadcrumbList`.
  Library and tree: `ItemList` of the three books. About: `AboutPage`. Every page under the home: a
  `BreadcrumbList`.
- Root files, written by the build from the pages it emits: `sitemap.xml` (9 addresses), `robots.txt`,
  `llms.txt` (what the site is, tales, sections, licence and attribution, in French).
- About page: « En bref », four answers (Qui, Quoi, Pour qui, Licence).
- `netlify.toml`: one header rule added, so the web manifest is served as `application/manifest+json`
  (the first preview served it as `application/octet-stream`). Redirects unchanged; Netlify serves
  `404.html` by itself.

A3, crawlers: `robots.txt` is `User-agent: *` / `Allow: /` plus the sitemap line, so every crawler is
allowed, search engines and AI crawlers alike, training bots included. To refuse training later while
keeping citation, add `Disallow: /` groups for the training agents (for example `GPTBot`,
`Google-Extended`, `CCBot`, `ClaudeBot`) in `robots()` of `src/site/static.ts` and leave the answer
and search agents (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Googlebot`, `Bingbot`) allowed.

## Verification

| AC   | Status   | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1  | VERIFIED | `evidence/dist-checks.md`, section AC1: the four icon links on all 10 built pages; `favicon.ico` holds 16, 32 and 48; apple-touch 180x180 without alpha; the manifest parses and its two icons exist. Legibility: `evidence/favicon-16-32-48-light-dark.png` (the three frames on a light and a dark tab colour, enlarged). Limit: no capture of a real tab                                                                             |
| AC2  | VERIFIED | `evidence/preview-checks.md` §2: `/nimporte/quoi/profond` on the preview answers 404 with the page, `noindex`, its stylesheets at absolute `/assets/` addresses, each 200; screenshot `evidence/smoke-preview/404.png`                                                                                                                                                                                                                  |
| AC3  | VERIFIED | `evidence/dist-checks.md`, section AC3 (table of the 9 indexable pages): titles and descriptions all unique, each canonical is the A1 origin plus the route, Open Graph and Twitter tags complete, the image is a 1200x630 JPEG                                                                                                                                                                                                         |
| AC4  | VERIFIED | `evidence/dist-checks.md`, section AC4: `robots.txt` with its `Sitemap:` line; `sitemap.xml` well formed, its 9 addresses are exactly the indexable pages (no 404, no `/contes-des-classes/`). The list comes from the built pages (`staticPages` in `vite.config.ts`), and `build.test.mjs` asserts it equals the canonicals                                                                                                           |
| AC5  | VERIFIED | `evidence/dist-checks.md`, section AC5: every JSON-LD block parses; types and fields as listed above, on the home and on each of the three tale pages                                                                                                                                                                                                                                                                                   |
| AC6  | VERIFIED | `evidence/dist-checks.md`, section AC6: without JavaScript every page has exactly one `h1` and from 413 (tree) to 2137 (classes) characters of text; before: 0 on five pages, 37 on the tree                                                                                                                                                                                                                                            |
| AC7  | VERIFIED | `evidence/preview-checks.md` §3: every address of `llms.txt` answers 200 on the preview (origin rewritten to the preview host, since the new pages are not in production yet); external addresses checked as they are                                                                                                                                                                                                                   |
| AC8  | VERIFIED | `pnpm format:check`, `pnpm lint --max-warnings=0`, `pnpm typecheck`, `pnpm build` exit 0; `pnpm test` 60 files, 548 tests; pre-commit hooks passed on every commit, no `--no-verify`; CI `quality` on PR #58: see Repository state. `qa/site.mjs` on the local preview: 315/315. Smoke of the 3D pages on the deploy preview, 6 of 6 (tree boots, each tale page opens its book, the home's live tree, the 404): `preview-checks.md` §6 |
| AC9  | VERIFIED | `evidence/audit-before.md` (2 / 1 / 13) and `evidence/audit-after.md` (15 / 1 / 0), same 16 items, same method; see Audit below                                                                                                                                                                                                                                                                                                         |
| AC10 | VERIFIED | this file                                                                                                                                                                                                                                                                                                                                                                                                                               |

Tests added: `src/site/build.test.mjs` (a real build in memory: pages emitted, unique titles and
descriptions, canonicals, icons, one `h1`, JSON-LD parses, the 404 page, sitemap against canonicals,
`llms.txt`, the `<noscript>` texts) and `src/site/site.test.ts` (tale page, 404 page, about answers,
routes).

## Audit before and after

Static audit of the build as a crawler without JavaScript reads it, 16 items. The `aeo-audit` skill
was invoked for the baseline; it writes a scored file at the project root, which a read-only audit of
a build folder could not do, so its axes were mapped onto the 16-item list, used unchanged for both
runs.

| Item                                          | Before  | After   |
| --------------------------------------------- | ------- | ------- |
| Favicon set, 404 page                         | FAIL    | PASS    |
| Unique titles, unique descriptions            | PASS    | PASS    |
| Canonical, Open Graph, Twitter card           | FAIL    | PASS    |
| robots.txt, sitemap.xml, llms.txt             | FAIL    | PASS    |
| JSON-LD                                       | FAIL    | PASS    |
| Content readable without JavaScript, headings | FAIL    | PASS    |
| Factual about block                           | FAIL    | PASS    |
| Language markup (`lang="gcf"` on Kréyòl)      | PARTIAL | PASS    |
| Image alt texts                               | FAIL    | PARTIAL |

Remaining gaps, none blocking: the hero picture keeps `alt=""` (the existing code declares it
decorative; left as it is); four descriptions are under 120 characters (tree 81, library 70, lexicon
59, about 78: existing copy, not rewritten); one share image for all pages; no `lastmod` in the
sitemap; no `llms-full.txt`.

## Deviations, limits and risks

- AC1, tab capture. Headless Chrome has no tab strip, and no headed browser was opened on the owner's
  screen for it. The evidence is the sheet of the real `favicon.ico` frames on tab colours. At 16 px the
  lime slice reads as a shape; the four glyphs inside it are not legible below 48 px. The owner's
  preview test will show the real tab.
- « Tale page ». The mission speaks of tale pages, and the site had none (a tale is
  `/arbre/?conte=<id>`, whose canonical is `/arbre/`). A page per tale was added: decision D1.
- `mission.md` was passed through Prettier (table alignment only) so that `pnpm format:check` passes in
  CI, as in the previous mission.
- `vite.config.ts` gained a local-preview handler answering unknown addresses with `404.html`, so the
  404 could be tested before the deploy preview.
- The project `CLAUDE.md` structure block names the new files.
- Canonical and `og:url` point at production on the preview too: intended. The preview answers with
  `x-robots-tag: noindex` (Netlify's own, on deploy previews); production sends no such header
  (`preview-checks.md` §5).
- Risk, low: the build now loads `src/site/static.ts` through Vite's module runner (`runnerImport`,
  marked experimental in Vite 8). A Vite upgrade may need this call adjusted; `build.test.mjs` would
  fail at once.
- Not done, out of scope: rewriting short descriptions, a share image per tale, the full text of the
  tales in the HTML.

## Repository state

- Commits on the branch: 2439ca6 (the work), 6813987 (review fixes: `<noscript>` sentence on the home,
  no `author` on the books, 44 px touch targets; evidence), 345946d (the manifest's media type in
  `netlify.toml`), then this report.
- 32 files changed against main at 345946d, evidence included. The built pages are the same at
  6813987 and 345946d (only `netlify.toml` differs), so `evidence/dist-checks.md` and the two audits,
  made on the build of 6813987, hold for 345946d.
- Pushed to `origin/feat/favicon-404-seo`; PR #58 open; nothing merged; production untouched.
- CI and Netlify on 345946d: `quality` pass (GitHub Actions, Node 22), `netlify/contes-creoles/deploy-preview`
  pass. On 6813987 both passed too.
- Local servers and browsers started for the checks are stopped.
- Evidence in the repository: `evidence/` (audits, static checks, preview checks, two screenshots, the
  smoke script). The other four smoke screenshots are in
  `~/.local/share/contes-creole-qa/2026-12-02-favicon-404-seo/smoke-preview/`.

## Decisions required

None blocks the owner's test of the preview.

- D1 — Tale pages `/contes/<id>/`. New public addresses, listed in the sitemap and `llms.txt`. Options:
  keep (recommended: each tale gets an address a search engine or an assistant can cite, with its own
  title, opening and `Book` data), or remove them and keep the books as a list on the library only.
- D2 — In the library, « Conte n° N » is now a link to the tale's page (the only visible change on an
  existing page besides D3). Options: keep (the tale pages are then reachable by links, which indexing
  needs), or move the link elsewhere.
- D3 — About page, « En bref ». The « Pour qui ? » answer (« Pour les enfants, leurs familles et les
  classes du primaire de Guadeloupe. ») is new wording, also in `llms.txt`; « Qui ? » says TiPunchLabs
  « le conçoit et le publie ». To confirm or reword.
- D4 — Author of the tales. The `Book` data names TiPunchLabs as publisher and no author, since the
  story files name none. If the owner wants an author named, it is one field in `book()` of
  `src/site/static.ts`.
- D5 — AI training crawlers are allowed (A3). See the A3 paragraph for how to restrict them.
- D6 — Favicon at small sizes. The icons are the owner's mark scaled down as it is: at 16 and 32 px the
  lime slice is recognisable as a shape, its four glyphs are not readable (they appear from 48 px).
  Options: keep the faithful mark (done, what the request asked), or draw a simplified mark for 16 and
  32 px (the slice and its segments only), which needs the owner's agreement on the drawing.

## Recommendations (owner's accounts, A5)

- Google Search Console: add the property `https://contes-creoles.tipunchlabs.fr/` (DNS or HTML-tag
  verification), submit `https://contes-creoles.tipunchlabs.fr/sitemap.xml`, then « Inspection de
  l'URL » on the home and one tale page to ask for indexing.
- Bing Webmaster Tools: add the site (it can import from Search Console), submit the same sitemap.
  Bing's index also feeds ChatGPT search and Copilot.
- After the merge, check a link preview once (for example in a messaging app) and the rich-results
  test of Google on a tale page.

## Delegations

- Sonnet subagent 1: baseline audit of the build of main (`evidence/audit-before.md`).
- Sonnet subagent 2: script over `dist` for AC1, AC3, AC4, AC5, AC6, AC7 (`evidence/dist-checks.md`)
  and the audit after (`evidence/audit-after.md`).
- Sonnet subagent 3, run twice (on the preview of 6813987, then again on the final head 345946d, whose
  results are the ones kept): HTTP statuses, 404, link checks of `llms.txt` and the sitemap, the browser
  smoke (`evidence/preview-checks.md`, `evidence/smoke-preview/`). The first run found the manifest's
  media type, fixed in 345946d.
- Done by the executor on Fable: the approach, all code, texts and tests, the icon cleaning and its
  visual check, the smoke script (`evidence/smoke.mjs`), `qa/site.mjs` and the local smoke, this report.
- One review by the advisor model before the build and one before the push; its points were applied.

## Next action

Pilot's check of the preview, Codex review of 345946d, then the owner's test of the preview and the
decisions D1 to D6. No merge by the executor. Safe to proceed; nothing is blocked.
