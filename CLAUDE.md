# contes-creole — Pyébwa a Konesans

Interactive 3D Guadeloupean Creole tales (Kréyòl / French / bilingual), built with Three.js.

**Project type**: node-frontend — Vite 8 + TypeScript 6 + Three.js r186, vanilla (no UI framework).

## Commands

```bash
pnpm install
pnpm dev            # dev server
pnpm build          # tsc -b && vite build
pnpm typecheck
pnpm test           # vitest run
pnpm lint           # eslint (flat config)
pnpm format         # prettier --write
```

## Structure

```
design/                        # reference only — never edited, excluded from lint/format
  mockup-v13-standalone.html   # original Claude Design export (self-unpacking bundle)
  v13/                         # extracted sources: template.html, scene13.js, kont-data.js, konteur.png
docs/superpowers/              # spec + plan for the universes-per-book architecture
src/
  main.ts                      # boot of the tree page (/arbre/): bootTree (boot.ts: fonts, styles, shell + tree), the site bar
  boot.ts                      # bootTree(root, { ambient }): shared by the tree page and the home's live hero (site/hero-tree.ts)
  site/                        # site pages around the tree, after the owner's mockups (R4): cream paper, navy outlines, the heavy
                               # display face Bricolage Grotesque (OFL, fonts.ts). No Three.js at first paint; hero-tree.ts brings the
                               # real tree into the home's framed scene after load, as the tree's "quiet show", and grows it to full
                               # screen in place (on touch screens the still grows and the tree starts then; the frame is a tap target; a tale chosen on
                               # the home or in the library grows it from that tale's tile or cover and opens the book). sections.ts (one entry per section: menu, footer, build entries), tales.ts (tale list
                               # from the registry), lexicon.ts (the lexicon's words), lang.ts (global Kréyòl/Français), strings.ts,
                               # links.ts (/arbre/?conte=<id>&lire=<lang>), layout.ts (nav, footer, page template, closing band),
                               # motion.ts (text and blocks rising in; page changes are view transitions, site.css), drawings.ts
                               # (inline SVG line drawings), hero.ts (the still pictures of the scene, public/hero/, made by
                               # qa/hero-still.mjs), tree-bar.ts, site.css + home.css + pages.css,
                               # (the renders of Konpè Lapen and Konpè Zanba are on no page since R4: kept in qa/characters/)
                               # pages/ (home, library, lexicon, classes: "En classe", about, soon: a section still to come,
                               # tale: a tale's own page "/contes/<id>/", notfound: the 404 page)
                               # static.ts (build only, loaded by vite.config.ts through Vite's module runner): each page's content
                               # written into the built HTML in French, its head (canonical on the public origin, Open Graph,
                               # icons, JSON-LD), sitemap.xml, robots.txt, llms.txt
  app/                         # shell shared by every universe
    app.ts                     # state machine tree | dive | book | rise, transitions, global keys
    contract.ts                # TreeUniverse, BookManifest, BookWorld, Story types + defineBook()
    registry.ts                # discovers books/*/book.ts, sorts by `order`, loads stories lazily
    story/parse.ts             # Markdown story parser (no dependency)
    language/parse.ts          # langue/<lang>.md parser (language notes)
    language-panel/            # "Lang kréyòl" burger + dialog, over the tale
    reading-ui/                # text card, language switch, page counter and buttons, back button, bubble
    transition.ts, backdrop.ts, bubble.ts, fallback.ts, languages.ts, notice.ts
  shared/                      # optional toolbox: random.ts (createRng), math.ts, paging.ts (createPager), gesture.ts (isPhone, bindSwipe: smartphone swipes), cover.ts (imageCover), three/ helpers
                               # mila/ (Mila's procedural figure, arm IK and texture painters, shared by her two tales)
  tree/                        # tree universe: index.ts (mountTree), slots.ts (the published books, ?conte=<id>), random-tale.ts (Konteur),
                               # scene/, overlay/, assets/konteur.png
  books/
    ti-kannot/                 # book.ts, cover.ts (owner's poster cropped, assets/cover.webp), staging.ts, theme.css, story/{gcf,fr}.md, world/
    mila/                      # immersive book (own reading UI, shell's language switch): book.ts, cover.ts,
                               # assets/cover.webp, story/{gcf,fr}.md, world/ (port of the owner's prototype)
    mila-calebassier/          # 2.5D watercolour garden: book.ts, cover.ts, staging.ts (camera presets), theme.css,
                               # story/{gcf,fr}.md (gcf = owner-corrected over time), assets/{glb,tex}, world/ (layout.json,
                               # pages.ts timelines, garden.ts, paint.ts, finish.ts)
    zanba/, konpe-lapen/       # manifest only (book.ts), ready: false — kept, not shown in the tree
index.html                     # home page; arbre/index.html = the 3D tree (old home, with its loader);
404.html                       # the page of an unknown address (Netlify serves it with status 404); src/site/tale.html = the page
                               # of every published tale, emitted as contes/<id>/index.html
contes/index.html              # the library's page; a section without its own index.html (lexique, en-classe, a-propos) is served and
                               # built from src/site/section.html by the section-pages plugin (vite.config.ts); no client router
content/lexique/               # the lexicon's words and proverbs, hand-edited YAML (mots.yaml, proverbes.yaml, README in French);
                               # parsed and checked at build time (vite.config.ts yamlContent, src/site/lexicon-content.ts)
public/                        # favicon.ico, favicon-32.png, apple-touch-icon.png, icon-{192,512}.png, og/ (share image): made by
                               # art/brand/make_icons.py from art/brand/tipunchlabs-mark.png, never edited by hand; site.webmanifest
public/hero/                   # still renders of the tree scene (AVIF, WebP); /contes-des-classes/ is a 301 to /en-classe/ (netlify.toml)
art/mila-calebassier/          # sources of that tale: bpy and painter scripts, README (rebuild); masters and .blend git-ignored
doc/                           # architecture.md, development.md
```

## Code style

- English identifiers, comments and commits (Conventional Commits). Tale **content** stays in
  Kréyòl / French — never "fix" Creole spelling without asking.
- Strict TypeScript; no `any`. Docstrings on functions, no obvious inline comments.
- Universes: `src/tree/` and each `src/books/<id>/` are isolated (ESLint `no-restricted-imports`).
  They may import only their own files, `@shared/*` and `@app/contract`. Add a book = add a folder
  with `book.ts` (+ `story/gcf.md`, `cover.ts`, `staging.ts`, `world/` when ready).
- Tale text lives in `src/books/<id>/story/<lang>.md` (gcf required, fr, en). Format: spec §4 in
  `docs/superpowers/specs/2026-09-29-universes-per-book-design.md`.
- Language notes live in `src/books/<id>/langue/fr.md` (optional; none in a tale since TKP-EDU, Ti Kannot's
  are kept in `docs/explanations/ti-kannot/langue/fr.md`), format in
  `docs/superpowers/specs/2026-10-04-kreyol-language-notes-design.md` §2. Every Kréyòl example is
  quoted verbatim from `story/gcf.md` (enforced by `books.test.ts`); no `draft: true` (owner decision
  2026-11-25: Kréyòl is published without a draft marker, the owner corrects it over time). The panel never changes the tale's mechanics.
- Any Kréyòl you write or edit (tale, notes, UI strings, `index.html`) follows
  `docs/kreyol/AGENT_RULES.md` (gcf, GEREC conventions, source hierarchy, no mixing with other
  creoles; uncertain cases go to `docs/kreyol/variants.md`, never into the text).
- Each universe owns its own seeded RNG (`createRng`). The tree scene is built in the v13 random
  order (`createLandscape` → `createLightTree` → `createSky`, one `createRng(11)`) — reordering
  changes the layout.
- Each world's mount disposes whatever it built if it throws.
- `src/books/mila-calebassier/assets/` is generated: change `art/mila-calebassier/scripts/` or
  `world/layout.json` and rebuild (`art/mila-calebassier/README.md`), never edit a GLB or a texture by hand.
- Mila is one character in two tales: her build lives in `src/shared/mila/`; a change there must
  leave the underwater tale's frames unchanged (`qa/mila-underwater.mjs`).
- Package manager: pnpm only.

## Gotchas

- TypeScript is pinned to `~6.0`: typescript-eslint 8.x does not support TS 7 yet.
- `design/v13/scene13.js` imports `'__THREE__'` — a placeholder the mockup runtime replaced at
  load time. Port it to `import * as THREE from "three"`.

## Hosting

GitHub only — `TiPunchLabs/contes-creole` (private). Terraform lives in
`~/Workspace/02-infrastructure/contes-creole/`.
