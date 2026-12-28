# Architecture

## 1. Source: the v13 mockup

`design/mockup-v13-standalone.html` (2.1 MB) is a **Claude Design export**: a self-unpacking
bundle whose manifest holds gzip+base64 assets, rebuilt into blob URLs at runtime. Extracted
sources are in `design/v13/`.

| Asset                                        | Size             | Role                                                   |
| -------------------------------------------- | ---------------- | ------------------------------------------------------ |
| `template.html` (`<x-dc>` + `DCLogic` class) | 23 KB            | UI overlay, input handling, state machine              |
| `scene13.js`                                 | 44 KB            | Procedural 3D scene: `createScene(canvas, data)`       |
| `kont-data.js`                               | 15 KB            | `TALES` (3) + `PAGES` (12) with per-page `env`         |
| three.module.js r160                         | 1.27 MB          | 3D engine (not kept — replaced by the `three` package) |
| `konteur.png`                                | 936 KB, 600×1020 | Storyteller photo cut-out, rendered as a billboard     |
| 14 × woff2                                   | ~400 KB          | Cormorant Garamond (italic 500/600) + Quicksand        |

### Technologies in the mockup

| Layer        | Technology                                                                                                                                |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 3D           | Three.js r160 — `WebGLRenderer` (ACES filmic, sRGB), `FogExp2`, `InstancedMesh`, `Raycaster` picking                                      |
| Shaders      | 3 custom GLSL `ShaderMaterial`s: glow particles (leaves, fireflies, plankton, rain), water (moon reflection), sky dome (gradient + stars) |
| Textures     | Canvas 2D: painted book covers, soft sprites — no 3D models, everything procedural with a seeded PRNG                                     |
| UI runtime   | Claude Design `dc-runtime`: React 18.3.1 UMD + Babel standalone 7.29 loaded from unpkg, `<sc-if>` / `<sc-for>` / `{{ }}` templates        |
| Browser APIs | `requestAnimationFrame`, Pointer Events (wheel, mouse, touch drag), `document.fonts.ready`                                                |
| CSS          | `backdrop-filter`, `clamp()`, `text-wrap: balance/pretty`, `mix-blend-mode`, keyframes                                                    |

## 2. Experience flow

```
 home / library ──(press a book: it opens, 0.9 s)──► /lire/?conte=<id>&lire=<lang> ◄──► pages 1..12
       ▲                                                          │
       └────────────────── « Bibliothèque », Esc, browser back ───┘
```

- **The house**: « Pyébwa a Konesans ». The home shows the three latest books, the library
  every published one (`ready: true`); pending books stay in `src/books/` and are not shown. Until
  December 2026 the tales hung in a 3D tree at `/arbre/`: it is kept whole in the branch
  `archive/arbre-3d-ee570f1`, and its links lead to the reader.
- **World — Larivyè Klè**: a night river. Each page moves the camera along the water and
  interpolates `env`: sky, water level, moon, stars, rain, calabash count, dam / spring / tank.
- **Invitation to classes**: the page `/en-classe/` (`src/site/pages/classes.ts`) explains the
  collaboration and links to the owner's existing contact form; nothing is collected or stored by
  the site. Its first address `/contes-des-classes/` answers 301 to it (`netlify.toml`; the dev and
  preview servers do the same in `vite.config.ts`).
- **A class tale later**: it is an ordinary book folder (`book.ts` with `ready: true`, `story/`,
  `cover.ts`, a world in 2D or 3D). Its class credit fits the card texts and the story file; no
  school or author model is needed until a real tale asks for one.
- **Characters**: clicking Ti Kannot (bird) or Gwo Rako (crab) shows a speech bubble.
- **Languages**: Kréyòl / Français / English / Español switch, one language at a time.
- **Scène seule** (teaching option): a toggle hides the text card; the scene, page controls and
  language stay, the book's bubble is silent and the world may reframe (`BookHandle.setCardHidden`).
  Leaving the book resets it.

## 3. Architecture

Each book is isolated; the reader drives it through `src/app/contract.ts`. Original design:
[`docs/superpowers/specs/2026-09-29-universes-per-book-design.md`](../docs/superpowers/specs/2026-09-29-universes-per-book-design.md).

```
index.html ─ src/site/pages/home.entry.ts        home
contes/index.html ─ …/library.entry.ts           library
src/site/tale.html ─ …/tale.entry.ts             a tale's own page, emitted as contes/<id>/
src/site/section.html ─ …/section.entry.ts       proverbes, en-classe, a-propos: served and emitted per route
lire/index.html ─ …/reader.entry.ts ─ app/reader.ts     the reader
   ├─ app/                   shell: opening, reading UI, languages, load failures
   ├─ shared/                optional toolbox: createRng, lerp/clamp/smoothstep, three helpers
   └─ books/<id>/            one folder per book: book.ts, cover, story/<lang>.md, staging,
                             theme.css, world/ (Three.js, a lazy chunk)
arbre/index.html ─ …/old-tree.entry.ts           the former address of the tales
```

### Site pages

A multi-page Vite build: one HTML entry per route, no client router. No page but the reader loads
Three.js (`src/site/build.test.mjs`).

- **Sections** (`src/site/sections.ts`): one entry (route, texts in every language, `menu`) feeds
  the menu and the footer, and the `section-pages` plugin in `vite.config.ts` gives it a page. The
  reader and `/arbre/` are not sections: `isUnlisted` keeps them out of the sitemap and marks them
  `noindex`.
- **Tales** (`src/site/tales.ts`): the one list, from the registry's published books sorted by
  `order` then id. `latestTales` gives the home its three (the highest `order`, shown in reading
  order); the home's title follows their number (one, two, three, none).
- **A book as a volume** (`album.ts`, `CoverDesign` in the contract): cloth, letterless drawing
  (`cover/{360,720}.webp`, `art/editions/make_covers.py`), and the title as real text in the
  reader's language, sized in container units; binding, highlight and shadow are CSS. A book
  without a cover gets `PLAIN_COVER`.
- **From one page to another** (`page-turn.ts`, `site.css`): the site pages use the browser's view
  transitions between documents. The content leaves and arrives in the menu's order (home, library,
  proverbs, classes), under a header that stays; the title's words settle just after it, once
  per page load. Reduced motion, or a browser without these transitions, gets the plain page. The
  reader takes no part in them: its books open and close by themselves.
- **The opening and the closing** (`open-album.ts`): on a plain click or the keyboard's own
  activation, the volume lifts, its cover turns about the binding and the reader goes into the first
  page, the tale's real first scene (`opening/{wide,tall}.webp`, `qa/openings.mjs`), until it fills
  the window (1.66 s, `OPENING`); then the link is followed. Back from a tale the same movements run
  backwards and the book lies on its shelf again, focused (`restore`). The picture never leaves the
  window between the two pages: a short script in each page's HTML shows it from the first frame
  (`pyebwa:image` in `sessionStorage`), or the browser's cache brings the library back with the book
  open. Transforms and opacity only. A timeout follows the link whatever happens; Escape gives the
  book back; a new tab, reduced motion or no script get the plain link.
- **Language** (`src/site/lang.ts`): the Kréyòl / Français choice is stored in `localStorage`
  (`pyebwa:lang`), set on `<html lang>` and re-renders the page (`syncLang` when the page comes
  back from the browser's cache).

### Languages

`LANGS` (`src/app/contract.ts`) lists the languages, for the site and the tales alike: gcf, fr, en,
es. One is shown at a time; there is no bilingual display, and a former `lire=bi` link opens the
Kréyòl. The pages are built in French and drawn again in the chosen language (`lang.ts`,
`mountPage`); short texts are in `src/site/strings.ts` and `sections.ts`, the longer pages' in
`src/site/texts/`. The contact form sends the same French values whatever the language. The proverbs
are explained in the chosen language, in French when the site is in Kréyòl
(`meaningLang`). A tale without a story in the chosen language is read in Kréyòl (`storyFor`).

### The reader

`/lire/?conte=<id>&lire=gcf|fr|en|es` (`reader.entry.ts`). The address follows the language switch, so
a reload keeps it. An unknown tale goes to the library, which says so. The opening picture covers
the screen, coming slowly closer, until the world runs smoothly (`veil.ts`, `frames.ts`); the
scene appears from it, then the words and controls (`data-bare`). Leaving goes back to that picture. When a `world` cannot be built (no WebGL, a file
missing) the tale is read over that picture (`.app[data-still]`); when the text itself cannot be
fetched, `fallback.ts` offers a new try and the library. Leaving the page disposes the world; a page
back from the browser's cache loads again.

`/arbre/` keeps the links of the former tree: `oldTreeTarget` (`links.ts`) sends `?conte=` to the
reader, with its other parameters and its anchor, and anything else to the library.

### Input on smartphones

A tale's pages answer the wheel, the keyboard and vertical finger drags on computers and tablets.
On a smartphone (`isPhone()` in `src/shared/gesture.ts`: a touch screen whose short side is under
600 CSS px; never the window's width) they answer horizontal touches instead, and a mostly vertical
move only scrolls a long passage. `bindSwipe()` reads the touches there, for the shell
(`src/app/reader.ts`, `goPage`) and for Mila's own reading interface: right to left is one page
forward, left to right one back, within the tale. `qa/swipe.mjs` drives them with real touch input.

### Books with their own reading interface (Mila)

A book normally gives the shell a `world` and Markdown stories (`story/gcf.md` required); the shell
lays its shared reading UI over the world. A book whose experience is designed as a whole, text and
controls included, declares `immersive` instead (`BookManifest.immersive`, `ImmersiveWorld` in
`src/app/contract.ts`):

- The shell keeps the opening, Escape back to the library, the load failure screen and its
  language switch
  (`ReadingUI.open(stories, { langsOnly: true })`: the same language buttons and the same
  session language as every book). It shows no other part of its reading UI and no
  language panel, leaves page keys, wheel and touch to the world (`.app[data-immersive]`).
- The book still keeps its text in `story/<lang>.md` (gcf required), loaded by the registry. The
  world gets `text` (the story in the reading language) and
  `exit()` for its own way back; `setText()` changes the language on the same page without touching
  its scene; it must release everything in `dispose()`.
- `card.lang` names the language of the card texts (Kréyòl when absent); `card.titles` holds the
  title in another language, the same as that story file's.

`src/books/mila/` is the first such book: a port of the owner's prototype "Le monde de Mila V3"
(twelve pages, its own night palette, fonts, Three.js scene, sound and controls). Its French text
comes verbatim from the prototype; its Kréyòl is the owner's working translation (ruling MILA-GCF, linguistic validation pending). Interface strings without an approved Kréyòl
wording (page number, crab hint, "Relire le conte", sound and pause names) stay French, marked
`lang="fr"`.
Everything is scoped under `.mila`; the world is a lazy chunk (code, CSS, fonts). The prototype's
cover screen is not ported (ruling MILA-OPEN): the book in the library is the cover and the tale
opens on page 1 (`MilaScene.show(1)`, no camera flight). The sound starts on opening; where the
browser holds it until a gesture, the reader's first tap or key in the tale resumes it.

### A 2.5D painted garden (Mila et le calebassier magique)

`src/books/mila-calebassier/` is a `world` book: the shell gives it the shared reading interface and
the validated navigation (keys, wheel, buttons, one page per horizontal swipe on smartphones).

- **One master layout** (`world/layout.json`): Mila's house, the calabash tree, the gate, Man
  Ninon's house, the path. Blender builds the models from it (`art/mila-calebassier/scripts/`,
  seeded bpy scripts, GLB export) and the web engine stages the twelve pages in it.
- **Layers**: sky wash and ordered stars, far relief (painted ring), mid-garden masses and
  foreground cut-outs (painted billboards turning about the vertical only), 3D things (tree with two
  skinned branches, houses with a real bedroom, gate, props, the two figures). Painted layers are
  unlit and take the page's light key and the nearby warm lights; 3D surfaces are lit by the same
  key. `world/finish.ts` lays one brush over the frame; faces opt out through the frame's alpha.
- **Characters**: Mila is the underwater tale's figure, built by `src/shared/mila/` for both
  books; Man Ninon is built on the same plan (`world/ninon.ts`). `world/puppet.ts` poses either
  (walk cycle, stoop, head, two-bone arm IK towards hand tasks).
- **Page states** (`world/pages.ts`): each page is a function of its own clock filling one frame
  description (poses, owner of the hero calabash, branch bends, shutters, lights, stars). Nothing is
  kept between frames: a page can be entered directly, left mid-action and entered again; after its
  action a page holds its last state. The hero calabash is a single object blended between three
  anchors (branch socket, Mila's hands, bedside table).
- **Walk** (`world/puppet.ts`, `plantedWalk`): both figures walk on planted feet. The step phase
  comes from the distance walked, a foot stays where it lands while the body passes over it, each
  leg is solved to reach it, a move is cut into whole steps, and a foot follows what stands on
  the ground under its whole sole (`world/terrain.ts`: a height field of the set's solids; it
  lands on a root or steps over it). Each figure has her own `Step`
  (an older woman's, a child's). Mila's shoes are an option of the shared figure, off by default.
- **Cameras** (`staging.ts`): per page, a landscape and a portrait shot, each with an entry and a
  reading lens; the text is cleared by a view offset (`textShift`: the middle of what the text
  leaves on that screen), not by a crop, and a screen narrower than its design frame (16:10, 9:16)
  keeps that frame's horizontal view (`fitLens`). A page change is a wash (`world/finish.ts`):
  the picture of the page just left is kept and the new page soaks through it in 0.85 s, along the
  paper's tooth; a turn made during a change restarts from what is on the screen, so changes never
  stack. Under reduced motion it is a 0.25 s even cross-fade and pages show their final state.
- **QA**: `qa/calebassier/` is a dev-only viewer (page, instant, graybox); the world's handle
  carries a `probe` (seek, counters, `visibility()`: the share of each subject really drawn) and
  the canvas publishes `data-page`, `data-hero`,
  `data-settled` and `data-framing` (where the lens puts the fruit, faces, hands and lantern).

### A Christmas night on the same engine (Mila et le cantique oublié)

`src/books/mila-nwel/` is a `world` book built on `src/shared/garden/`, the painted engine first
written for the calabash tale and now shared by both (washes and finish, puppets, faces, lens,
light keys, render density, tree and textures). It adds no model file of its own.

- **The neighbourhood is code** (`src/shared/quarter/plan.ts`, `set.ts`, `src/shared/people/masonry.ts`): Man Yaya's terrace, the
  street and three houses, on one height field the figures walk on; the thirteen chairs are data.
- **Cast** (`src/shared/people/person.ts`, `world/cast.ts`): one parametric figure, twelve people; Mila stays
  `src/shared/mila/`. A pose may sit on a seat (`Pose.sit`).
- **Page states** (`world/pages.ts`): the same pure functions of a page's clock. `STATE` declares
  what each page leaves behind (lit houses, grains of light, where the chacha is) and
  `pages.test.ts` holds the timelines to it.

### Theme and language layers

- **Tokens**: `src/shared/theme/edition.css` holds the house's palette and type, for the pages and
  the reader; `tokens.css` maps the reader's own on them (`--reading-*`, focus ring); a
  book's `theme.css` overrides only those aliases. Since ruling TKR, Ti Kannot's text reads in the
  scene as in Mila's book: no parchment, light text with a dark halo over a soft shade on the scene
  layer (`.app-book::after`), a left column on wide screens and the top on portrait ones;
  `frameOffset` (`world/env.ts`) slides the subject right of the column, or below the text.
- **Languages**: the page is `lang="fr"`; Kréyòl UI and story text carry `lang="gcf"` explicitly
  (decision A5). The reading card follows the story shown. Bubbles take a plain string (the
  shell's current language) or `{ lang, text }` segments for a Kréyòl name or cry inside another language (decision T4).
- Owner decisions and their wording: `docs/redesign/decisions.md`.

### Ti Kannot's camera

- **Destination**: each page's shot (`staging.ts`) becomes six numbers (`shotVector` in
  `world/env.ts`): focus x/y/z, azimuth, elevation, log distance.
- **Progress**: a `Glide` (`world/glide.ts`) eases those numbers to the new shot in
  `moveSeconds(from, to)` seconds (1.6 to 3.4, longer for wide turns, long travels and big
  zooms). A new page mid-move starts from the current position, speed and acceleration, so rapid
  page turns and going back never jolt and never visit the skipped shots. Under reduced motion the
  camera cuts. The scene's weather, light and characters still follow the page blend (`pageF`).
- **Future narration**: a cue would call `lens.to(shotVector(shot, …), cueSeconds)` from
  `setPage` or a new handle method; the camera itself needs no change.

### The winds of the island (La marchande mystérieuse)

`src/books/marchande-vents/` is a `world` book on the same engine, with no model file and no sound.

- **Places** (`world/places/`): the market of Basse-Terre, La Soufrière, the Carbet falls, the
  Dumanoir avenue, the Pointe des Châteaux and the steps of Petit-Canal, built in code; the last
  page is Mila's courtyard from `src/shared/quarter/`, in the same morning light.
- **Pages** (`world/pages.ts`): pure functions of a page's clock; what the places animate travels
  in `Fx` (water, gust, dance, castle…). `pages.test.ts` holds that a page read again is the same.
- **Sitting down** (`world/settle.ts`): the puppet walks or sits; the page mixes the two posed
  skeletons to pass from one to the other.

## 4. Issues to fix during the port

| #   | Issue                                                                   | Fix                                                         |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | Bileng mode shows full `fr.b`; the `kr.g` gloss is never used           | Done — `kr.g` is gone; `story/fr.md` shows under the Kréyòl |
| 2   | Ti Kannot's world is hard-coded in the scene                            | Done — `src/books/<id>/world/`, discovered by the registry  |
| 3   | `speak()` parses dialogue by splitting on "–" and assumes speaker order | Structured dialogue lines with explicit speaker             |
| 4   | Mouse-only card selection; canvas has no text alternative               | Focusable DOM buttons for cards, `aria-live` text card      |
| 5   | `preserveDrawingBuffer: true`                                           | Remove                                                      |
| 6   | 936 KB PNG; unused Cyrillic/Vietnamese font subsets                     | WebP (~100 KB); latin + latin-ext only                      |
| 7   | Global PRNG seed → layout changes on remount                            | Done — one `createRng` per universe                         |
| 8   | Copy: "Glisez"; "Yé mistrikrik" (data) vs "Yé mistikrik" (bubble)       | Confirm spelling with the author                            |

## 5. Design decisions

| Decision | Choice                             | Why                                                        |
| -------- | ---------------------------------- | ---------------------------------------------------------- |
| Build    | Vite 8 + TypeScript 6              | Fast HMR; TS 7 not yet supported by typescript-eslint      |
| UI       | Vanilla TS                         | UI is a thin overlay; React only served the mockup runtime |
| 3D       | `three` npm package                | Tree-shaken (529 KB min vs 1.27 MB), typed                 |
| Hosting  | GitHub only (TiPunchLabs, private) | Single remote, GitHub Actions for CI                       |

## 6. Security

Static site, no backend, no secrets. No runtime CDN dependencies once ported (the mockup's unpkg
loads disappear).
