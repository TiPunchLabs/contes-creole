# Mission: favicon, 404 page, SEO + GEO/AEO

- Mission id: `contes-creole/2026-12-02-favicon-404-seo`; folder `docs/missions/2026-12-02-favicon-404-seo/` in the worktree `/home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/favicon-404-seo` (branch `feat/favicon-404-seo`, from `main` `9d42050`, created by the pilot).
- Pilot `pilotage` (agent-workflow, terminal t2). Executor: separate Claude Code session (Fable, per project `executor_args`). Reviewer: Codex. Cap: 2 correction cycles (max 3 reviews).
- Owner request, verbatim, 2026-12-02: « mission contes-creole: utilise [Image #13] comme favicon, et créé aussi une page 404, et aussi SEO (Search Engine Optimization) : améliorer son référencement dans les moteurs de recherche classiques, notamment Google et Bing. GEO (Generative Engine Optimization) et AEO (Answer Engine Optimization) : améliorer sa découvrabilité, sa compréhension et ses possibilités de citation par les moteurs de recherche génératifs et les agents IA, comme ChatGPT, Perplexity ou Gemini. »
- Image #13 = `/home/xgueret/Images/tipunchlabs/Image ChatGPT 28 nov. 2026, 11_18_40.png` (TiPunchLabs lime-slice logo: code, circuit, gear, brain; PNG RGBA 1402x1122).

## Structuring assumptions (reversible, pilot)

- A1 Canonical origin: `https://contes-creoles.tipunchlabs.fr/` (README). All canonical URLs, sitemap, OG URLs, JSON-LD use it.
- A2 Logo source alpha is suspect: pilot measured 846763 fully transparent px, 721867 partially transparent, only 4414 fully opaque — likely a soft/fake transparency with a speckled fringe. Clean it (solid opaque shapes, crisp transparent background, no halo), pad to a square, and check legibility at 16 and 32 px. Keep the source file outside the repo untouched; commit a cleaned master (follow existing conventions, e.g. next to `public/brand/`) plus generated icons.
- A3 AI crawlers: the owner wants citation by ChatGPT, Perplexity, Gemini → `robots.txt` allows all crawlers (search and AI), no blocking of training bots. State this choice in `report.md` (one line: which bots are allowed, how to restrict training bots later if the owner wants).
- A4 Language: the site is French + Kréyòl on the same pages (`lang="fr"`); no hreflang unless separate-language URLs exist. Mark Kréyòl passages with `lang="gcf"` where the markup already separates them — do not restructure pages for it.
- A5 No external account action: submission to Google Search Console / Bing Webmaster Tools needs the owner's accounts → recommendation only.

## Expected result

1. **Favicon set** from the cleaned logo: `favicon.ico` (16/32/48), `favicon.svg` only if a faithful vector is practical (otherwise skip, say so), PNG 32 + `apple-touch-icon.png` 180 (opaque background suited to iOS), 192/512 PNG + `site.webmanifest` (name, short_name, colours from the site palette). `<link>` tags on **every** HTML page the build emits (home, arbre, contes, section pages, books, 404).
2. **404 page**: `404.html` at the root of `dist` (Netlify serves it with status 404), in the site's visual style (reuse the existing site shell/CSS, no 3D scene), French + a short Kréyòl line, links to home / contes / arbre, `noindex`. Works for deep unknown paths (absolute asset URLs).
3. **SEO** (Google, Bing): unique `<title>` and meta description per page; `<link rel="canonical">`; Open Graph + Twitter card tags with a real 1200x630 share image (from existing art/hero, committed); `robots.txt` with `Sitemap:`; `sitemap.xml` generated at build time from the real page list (no hand-maintained list); meaningful headings and `alt` texts where missing on pages touched; `netlify.toml` redirects unchanged except what is needed.
4. **GEO / AEO**: JSON-LD — `WebSite` + `Organization` (TiPunchLabs, logo) on home; a `CreativeWork`/`Book`-type entry per tale page (name, inLanguage `fr`/`gcf`, author/publisher, license `https://creativecommons.org/licenses/by-nc/4.0/`, url); `BreadcrumbList` where pages are nested. Content readable without JavaScript/WebGL: check what text a crawler sees on each page (`curl` of the built HTML); if key text (tale titles, summaries, what the site is) exists only in canvas/JS, add server-rendered summary text in the HTML (visible or a proper `<noscript>` — no hidden-text cloaking). `llms.txt` at the root (what the site is, its sections, links to main pages, licence and attribution). A short factual « À propos » answer block (who, what, for whom, licence) if none exists, reusing existing copy.
5. Audit before/after: run the `aeo-audit` skill (or an equivalent checklist) on the build; record findings before and after in `report.md`.

## Acceptance criteria

| AC   | Criterion                                                                                                                                           | Verification                                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| AC1  | Favicon set from the cleaned logo; legible at 16/32 in a tab; apple-touch and manifest valid; links on every emitted page                           | tab screenshot + `grep` over `dist/**/*.html` |
| AC2  | `dist/404.html` styled, `noindex`; on the deploy preview `/nimporte/quoi/profond` returns HTTP 404 with that page, styles loaded                    | `curl -I` + screenshot on preview             |
| AC3  | Every indexable page: unique title + description, canonical on the A1 origin, OG/Twitter with the 1200x630 image                                    | script over `dist` (table in report)          |
| AC4  | `robots.txt` + build-generated `sitemap.xml` listing exactly the indexable pages (no 404, no redirect sources)                                      | files + count vs page list                    |
| AC5  | JSON-LD parses, types/fields as above, on home and every tale page                                                                                  | validator output                              |
| AC6  | Built HTML of each main page contains its title + a meaningful summary without JS                                                                   | `curl` excerpts (titles only in report)       |
| AC7  | `llms.txt` present; all its links return 200 on the preview                                                                                         | link check output                             |
| AC8  | No regression: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, pre-commit pass; 3D pages still boot (headless functional smoke only)      | outputs + screenshots                         |
| AC9  | Audit before/after recorded                                                                                                                         | report section                                |
| AC10 | `report.md`: `Verdict:`, `Version:` = head SHA, preview URL bound to that head, model + delegations, A3 line, recommendations (Search Console/Bing) | file                                          |

## Limits and delivery

- Work in the worktree above only. Respect the project's `CLAUDE.md`. Do not touch the main checkout (it holds an uncommitted `docs/missions/2026-12-02-licence-readme/report.md` that is not yours).
- No rewriting of the tales; no visual redesign; no new runtime dependency unless justified (build-time tools for icons are fine, or Pillow via `uv run --with pillow`).
- Preview gate (owner rule 2026-12-01), authorized up to step 3: local server tests → push the branch and open a PR → Netlify deploy preview of the **final** head → rerun checks on the preview URL. **No merge**: the pilot checks the preview, then the owner tests it and decides.
- Browser hygiene: headless only for functional checks/screenshots, no performance measurement; `nice -n 19`; bounded runs; headed browsers, if any, on the laptop screen (eDP-1); stop your browsers and servers when done.
- Model economy: design/code decisions on your model; mechanical work (icon exports, curl/link checks, JSON-LD parsing, audit runs, evidence assembly) to Sonnet/Haiku subagents; list delegations and confirm your own model in `report.md`.

## Signals

- When `report.md` is final: `hc send t2 "REPORT READY contes-creole/2026-12-02-favicon-404-seo report.md Verdict=<v> Version=<sha> Preview=<url>"`.
- On a genuine blocker: `hc send t2 "BLOCKED contes-creole/2026-12-02-favicon-404-seo <one line>"`.
