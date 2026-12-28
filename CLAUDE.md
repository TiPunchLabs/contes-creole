# contes-creole — Pyébwa a Konesans

Illustrated Guadeloupean Creole tales (Kréyòl / French / English / Spanish, one at a time): a library of books, each opening
on its own Three.js world. The name is written « Pyébwa a Konesans » (one b, owner's
ruling of 2026-12-24); the pages' signature and titles take it from `src/shared/brand.ts`.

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
  site/                        # the house's pages: deep green header and footer, warm white paper, rounded sheets tinted with each cover's hue, one
                               # burnt orange accent (palette "Mango"); Fredoka condensed (headings, name), Andika, Newsreader (tale text, covers)
                               # (fonts.ts, @shared/theme/{edition,polices}.css, site.css). No Three.js on them (build.test.mjs).
                               # album.ts (a book as a volume: cloth, drawing, title as real text), page-turn.ts (page changes, titles), open-album.ts (the opening:
                               # the cover turns while the page melts into the sky through a few wisps, never from the book, shared/passage/; focus back on the book), ahead.ts (the tale's files fetched meanwhile, from the list "/contes/<id>/fichiers.json" the build writes), tales.ts (the one
                               # tale list, from the registry; latestTales: the home's three), sections.ts (routes: menu, footer,
                               # build entries), links.ts (reader links, former /arbre/ links), layout.ts, flamboyant.ts (the tree in flower: header on the home, footer), strings.ts, texts/ (the longer pages, per language), lang.ts,
                               # proverbs.ts, pages/ (home, library, tale: "/contes/<id>/", proverbs, classes, about, contact (one form for classes, corrections and messages; Netlify Forms), soon,
                               # notfound; reader.entry.ts: "/lire/?conte=<id>&lire=<lang>"; old-tree.entry.ts: "/arbre/")
                               # static.ts (build only, loaded by vite.config.ts through Vite's module runner): each page's content
                               # written into the built HTML in French, its head (canonical on the public origin, Open Graph,
                               # icons, JSON-LD), sitemap.xml, robots.txt, llms.txt
  app/                         # the reader, shared by every book
    reader.ts                  # state machine idle | opening | book | leaving, global keys, a tale read without its world
    contract.ts                # BookManifest, BookWorld, CoverDesign, OpeningPicture, Story types + defineBook()
    registry.ts                # discovers books/*/book.ts, sorts by `order`, loads stories lazily
    story/parse.ts             # Markdown story parser (no dependency)
    language/parse.ts          # langue/<lang>.md parser (language notes)
    language-panel/            # "Lang kréyòl" burger + dialog, over the tale
    reading-ui/                # back and language buttons, text card, page counter and buttons, bubble
    loader.ts                  # the percentage while a tale is prepared: steps from reader.ts, files from the world (`ctx.loading`)
    veil.ts, backdrop.ts, bubble.ts, fallback.ts, languages.ts
  shared/                      # optional toolbox: random.ts (createRng), math.ts, paging.ts (createPager), gesture.ts (isPhone, bindSwipe: smartphone swipes), brand.ts, three/ helpers
                               # passage/ (the way into a tale: a parachutist's fall through misty clouds, down to the scene that rises to its place, and back up when it is left, transforms and fades alone; nuage-{1,2}.webp are made by art/passage/make_clouds.py)
                               # garden/ (the painted engine of the two garden tales: paint, finish, puppet, faces, lens, light, assets/)
                               # mila/ (Mila's procedural figure, arm IK and texture painters, shared by her two tales)
                               # people/ (the parametric figure, clothes, masonry painters and the friend at the gate) and quarter/
                               # (Man Yaya's neighbourhood), shared by mila-nwel and marchande-vents
  books/
    ti-kannot/                 # book.ts, cover.ts (CoverDesign; cover/{360,720}.webp, opening/{wide,tall}.webp), staging.ts, theme.css, story/{gcf,fr,en,es}.md, world/
    mila/                      # immersive book (own reading UI, shell's language switch): book.ts, cover.ts,
                               # cover/, opening/, story/{gcf,fr,en,es}.md, world/ (port of the owner's prototype)
    mila-calebassier/          # 2.5D watercolour garden: book.ts, cover.ts, staging.ts (camera presets), theme.css,
                               # story/{gcf,fr,en,es}.md (gcf = owner-corrected over time), assets/{glb,tex}, world/ (layout.json,
                               # pages.ts timelines, garden.ts, paint.ts, finish.ts)
    marchande-vents/           # six places of the island on the same painted engine: book.ts, cover.ts, staging.ts, theme.css,
                               # story/{gcf,fr,en,es}.md, world/ (places/*.ts built in code, the last one Mila's courtyard from shared/quarter;
                               # pages.ts timelines, sachets.ts, threads.ts, settle.ts); no sound. Cover: art/editions/vents-cover.mjs; QA: qa/vents.mjs
    mila-nwel/                 # Christmas night in a lotissement, on the same painted engine: book.ts, cover.ts, staging.ts, theme.css,
                               # story/{gcf,fr,en,es}.md, world/ (cast.ts; set, plan, props and furniture in shared/quarter; pages.ts: STATE + timelines;
                               # score.ts: the carol and every sound, as data, whose BEATS the gestures read; instruments.ts, sound.ts: WebAudio, no recording;
                               # touch.ts: the chacha and the ka answer the reader)
    zanba/, konpe-lapen/       # manifest only (book.ts), ready: false — kept, not shown
index.html                     # home page; lire/index.html = the reader; arbre/index.html = the former 3D tree's address, a light
                               # page sending its links to the reader or the library
404.html                       # the page of an unknown address (Netlify serves it with status 404); src/site/tale.html = the page
                               # of every published tale, emitted as contes/<id>/index.html
contes/index.html              # the library's page; a section without its own index.html (proverbes, en-classe, a-propos) is served and
                               # built from src/site/section.html by the section-pages plugin (vite.config.ts); no client router
content/lexique/               # the proverbs, hand-edited YAML (proverbes.yaml, README in French; mots.yaml: the former lexicon's words, not shown);
                               # parsed and checked at build time (vite.config.ts yamlContent, src/site/proverbs-content.ts)
public/                        # favicon.ico, favicon-32.png, apple-touch-icon.png, icon-{192,512}.png, og/ (share image: art/editions/share-image.mjs);
                               # icons made by art/brand/make_icons.py from art/brand/tipunchlabs-mark.png, never edited by hand; site.webmanifest
public/brand/embleme.svg       # the house's emblem, made by art/editions/make_emblem.py; /contes-des-classes/ is a 301 to /en-classe/ (netlify.toml)
art/editions/                  # make_covers.py (the letterless cover drawings), make_emblem.py, share-image.mjs; qa/openings.mjs takes the opening pictures
art/mila-calebassier/          # sources of that tale: bpy and painter scripts, README (rebuild); masters and .blend git-ignored
doc/                           # architecture.md, development.md
```

## Code style

- English identifiers, comments and commits (Conventional Commits). Tale **content** stays in
  Kréyòl / French — never "fix" Creole spelling without asking.
- Strict TypeScript; no `any`. Docstrings on functions, no obvious inline comments.
- Universes: each `src/books/<id>/` is isolated (ESLint `no-restricted-imports`).
  They may import only their own files, `@shared/*` and `@app/contract`. Add a book = add a folder
  with `book.ts` (+ `story/gcf.md`, `cover.ts`, `staging.ts`, `world/` when ready); the home and the library follow.
- The tales are generated with AI, as the about page and each tale's page say; an original creation has `original: true` in its
  `book.ts` card and gets the « Création originale » flag. Only the owner says which tale is one.
- The home shows the three highest `order` published books, the newest first; `order` is the publication order (no dates are recorded).
- Tale text lives in `src/books/<id>/story/<lang>.md` (gcf required, fr, en, es: a published tale has the four). The site and the
  tales share the languages of `LANGS` (`contract.ts`); every new text is written in the four. Format: spec §4 in
  `docs/superpowers/specs/2026-09-29-universes-per-book-design.md`.
- Language notes live in `src/books/<id>/langue/fr.md` (optional; none in a tale since TKP-EDU, Ti Kannot's
  are kept in `docs/explanations/ti-kannot/langue/fr.md`), format in
  `docs/superpowers/specs/2026-10-04-kreyol-language-notes-design.md` §2. Every Kréyòl example is
  quoted verbatim from `story/gcf.md` (enforced by `books.test.ts`); no `draft: true` (owner decision
  2026-11-25: Kréyòl is published without a draft marker, the owner corrects it over time). The panel never changes the tale's mechanics.
- Any Kréyòl you write or edit (tale, notes, UI strings, `index.html`) follows
  `docs/kreyol/AGENT_RULES.md` (gcf, GEREC conventions, source hierarchy, no mixing with other
  creoles; uncertain cases go to `docs/kreyol/variants.md`, never into the text).
- Each universe owns its own seeded RNG (`createRng`).
- The former 3D tree is kept in the local branch `archive/arbre-3d-ee570f1`, not in this code.
- Each world's mount disposes whatever it built if it throws.
- `src/books/mila-calebassier/assets/` and `src/shared/garden/assets/` are generated: change `art/mila-calebassier/scripts/` or
  `world/layout.json` and rebuild (`art/mila-calebassier/README.md`), never edit a GLB or a texture by hand.
- Smartphones get the garden's large sheets at half size (`rt_*.phone.webp`, made by `phone_textures.py` after `paint_layers.py`;
  chosen in `src/shared/garden/assets.ts`, and in `src/site/ahead.ts` for the files fetched ahead). The build gzips the GLB files under
  their own name (`packedModels` in `vite.config.ts`); `src/shared/garden/model.ts` unpacks them.
- Drawing cost: `src/shared/three/pace.ts` caps the pictures a second (60; 30 on a smartphone, and on a computer once a garden page has played,
  `stage.rest`); smartphones start at one pixel a point with a light brush (`LIGHT` in `finish.ts`), and `density.ts` goes coarser if they still
  struggle. No `mix-blend-mode` or `backdrop-filter` over a tale's canvas: the browser would blend the whole screen again at every frame.
- Mila is one character in two tales: her build lives in `src/shared/mila/`; a change there must
  leave the underwater tale's frames unchanged (`qa/mila-underwater.mjs`). The garden tales' own face and proportions for her are in
  `src/shared/garden/mila.ts`.
- In a garden tale nobody spins on their feet or passes through anything: turns are walked (`leaving`, `reaching`, `curve`,
  `turnRound` in `src/shared/garden/moves.ts`), and `qa/gestures.mjs`, `qa/contacts.mjs` and `qa/faces.mjs` are run on each tale changed.
- Mila never leaves the frame on a phone, on any page she plays in (owner's rule); `qa/mila-framing.mjs` checks it.
- Package manager: pnpm only.

## Gotchas

- TypeScript is pinned to `~6.0`: typescript-eslint 8.x does not support TS 7 yet.
- `design/v13/scene13.js` imports `'__THREE__'` — a placeholder the mockup runtime replaced at
  load time. Port it to `import * as THREE from "three"`.

## Hosting

GitHub only — `TiPunchLabs/contes-creole` (private). Terraform lives in
`~/Workspace/02-infrastructure/contes-creole/`.
