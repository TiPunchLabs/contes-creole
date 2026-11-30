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
| Textures     | Canvas 2D: painted book covers, soft sprites, film grain — no 3D models, everything procedural with a seeded PRNG                         |
| UI runtime   | Claude Design `dc-runtime`: React 18.3.1 UMD + Babel standalone 7.29 loaded from unpkg, `<sc-if>` / `<sc-for>` / `{{ }}` templates        |
| Browser APIs | `requestAnimationFrame`, Pointer Events (wheel, mouse, touch drag), `document.fonts.ready`                                                |
| CSS          | `backdrop-filter`, `clamp()`, `text-wrap: balance/pretty`, `mix-blend-mode`, keyframes                                                    |

## 2. Experience flow

```
 hub ──(click a ready card)──► dive ──► tale ◄──► pages 1..12
  ▲                          (1.7 s zoom + flash)   │
  └──────────── rise (1.1 s) ◄──── Esc / back ──────┘
```

Escape also cancels a book that is still opening (dive, loading, mount): the tree comes back at
that book's card, and a world whose mount ends afterwards is disposed, never shown.

- **Hub — Pyébwa a Konesans**: a tree of light on a tropical _morne_, drawn as a flamboyant whose
  leaf and flower sprays grow from its branches and twigs and sway with them in one wind
  (`src/tree/scene/canopy.ts`), turned about its foot so its fullest face meets the opening view
  (`FACING`, ruling CANOPY-FACE). The camera turns round it without end, one landmark per gesture
  (the opening view, then each card; see "Turning round the tree"). Book-cards hang from
  the branches, each one the way into its tale (click, tap, or keyboard focus on a transparent
  entry point over the near card; no fiche beside it). The Konteur sits at the foot of the tree;
  hovering him (or focusing his keyboard entry point) lights his lantern and shows his bubble, "Yé krik !…" then the hint « Cliquez ici pour accéder à un conte
  au hasard. » (ruling TREE-HOVER). Clicking or tapping him, or pressing Enter on his entry point,
  opens one of the eligible tales (`src/tree/random-tale.ts`: ready, with a world) at random, through the same dive as its card.
- **World — Larivyè Klè**: a night river. Each page moves the camera along the water and
  interpolates `env`: sky, water level, moon, stars, rain, calabash count, dam / spring / tank.
- **Invitation to classes** (M2, a page again since R4): the tree shows the published books only
  (`ready: true`, `src/tree/slots.ts`); pending books stay in `src/books/` but are not shown. The
  invitation to teachers is the page `/en-classe/` (`src/site/pages/classes.ts`, « En classe » in
  the menu): it explains the collaboration and links to the owner's existing contact form; nothing
  is collected or stored by the site. Its first address `/contes-des-classes/` answers 301 to it
  (`netlify.toml`; the dev and preview servers do the same in `vite.config.ts`).
- **A class tale later**: it is an ordinary book folder (`book.ts` with `ready: true`, `story/`,
  `cover.ts`, a world in 2D or 3D). Its class credit fits the card texts and the story file; no
  school or author model is needed until a real tale asks for one.
- **Characters**: clicking Ti Kannot (bird) or Gwo Rako (crab) shows a speech bubble.
- **Languages**: Kréyòl / Bileng / Français switch.
- **Scène seule** (teaching option): a toggle hides the text card; the scene, page controls and
  language stay, the book's bubble is silent and the world may reframe (`BookHandle.setCardHidden`).
  Leaving the book resets it.

## 3. Architecture

Each universe (the tree, every book) is isolated; the app shell drives them through
`src/app/contract.ts`. Full design: [`docs/superpowers/specs/2026-09-29-universes-per-book-design.md`](../docs/superpowers/specs/2026-09-29-universes-per-book-design.md).

```
index.html ─ src/site/pages/home.entry.ts        home page (no Three.js at first paint)
             └─ (after load, idle) site/hero-tree.ts ─ boot.ts   the real tree in the hero
contes/index.html ─ …/library.entry.ts           library, the template of a section page
src/site/section.html ─ …/section.entry.ts      shared page of the sections without their own
                                                 (lexique, en-classe, a-propos): served and emitted per route
arbre/index.html
└─ src/main.ts ─ boot.ts ─── boot of the tree page (`bootTree`: fonts, styles, shell, tree)
   ├─ app/                   shell: state machine (tree | dive | book | rise), registry,
   │                         story parser, reading UI, transitions, WebGL fallback
   ├─ shared/                optional toolbox: createRng, lerp/clamp/smoothstep, three helpers
   ├─ tree/                  tree universe: scene (landscape, tree, Konteur, cards), overlay
   ├─ books/<id>/            one folder per book: book.ts, story/<lang>.md, cover, staging,
   │                         theme.css, world/ (Three.js)
   └─ site/tree-bar.ts       the site bar over the tree (home, list, language)
```

### Site pages around the tree

The site is a multi-page Vite build: one HTML entry per route, no client router. Netlify serves
`/arbre/` from `arbre/index.html` and redirects `/arbre` to it (query kept), so direct access and
reload need no redirect rule; `vite.config.ts` gives the dev and preview servers the same redirect.
Leaving a page unloads it: the tree page also disposes the app on `pagehide` (render loop stopped,
WebGL context released) and reloads if the browser brings it back from its cache.

- **Sections** (`src/site/sections.ts`): one entry (route, texts in both languages, `menu` for the
  top menu) feeds the menu and the footer, and the `section-pages` plugin in `vite.config.ts` gives
  it a page: its own `<route>/index.html` when there is one (the tree, the library), otherwise the
  shared `src/site/section.html`, served at the route in dev and emitted as `<route>/index.html`
  by the build (`section.entry.ts` finds its section from the URL and mounts its view: the
  lexicon, the classes' page, the about page, or « soon » for an entry that has no view yet). A
  new section is one entry.
- **Tales** (`src/site/tales.ts`): the home's stack of tales, the library and the tree's list of tales (read and reached by keyboard, not shown) all
  read the registry's books through `treeSlots` (`src/tree/slots.ts`: the published books in order). A
  manifest's optional `card.hook` is the sentence shown in the library once it exists.
- **Language** (`src/site/lang.ts`): the Kréyòl / Français choice is stored in `localStorage`
  (`pyebwa:lang`), set on `<html lang>` (`gcf` / `fr`) and re-renders the page; a page the browser
  brings back from its back/forward cache reads the stored choice again (`syncLang`). Interface texts live
  in `src/site/strings.ts` and in each section entry. On the tree page it relabels the bar only: a
  tale's reading language stays the reading UI's own switch.
- **Links into the tree** (`src/site/links.ts`): `/arbre/?conte=<id>` opens the tree resting on that
  tale's card (the tree reads the parameter, `askedSlot`); `&lire=gcf|fr` then dives into the book
  in that language (`app.open`), which is how "Lire le conte" works: there is no reading page
  outside the tree.
- **Template** (`src/site/layout.ts`): `page` (skip link, navigation, a head, the main part,
  footer) is what every section page renders into, `sectionTitle` its display heading (the end in
  the accent colour on a second line), `band` the peach band that closes a page; `mountPage` wires
  the language switch, the phone menu and the page's motion.
- **One family, after the owner's mockups** (R4; `evidence/owner-feedback/r4-maquette-*.png` in the
  mission folder): the pages share the tokens of `tokens.css` (cream striped paper, navy ink and
  2 px outlines, a crimson accent that keeps 4.5:1 on every ground, peach and light-blue tiles, hard
  offset shadows) and the heavy condensed display face. `site.css` holds what every page shares
  (navigation bar: the name, the menu between two rules, the language switch; buttons; band;
  footer; motion), `home.css` the home (motto with its French line and arrow, the framed scene,
  the library tile holding « Sé kont-la » as a stack of cards, the lexicon tile, the classes'
  band), `pages.css` the section pages: library (search beside the title, the first tale as a
  book, the others as rows with a line drawing), lexicon (search, Mots / Proverbes tabs, a word
  put forward, a ruled list; the proverbs under their tab, each with its literal line and its moral; the words and proverbs are the hand-edited YAML files of `content/lexique/`, parsed and checked at build time and typed by `lexicon.ts`), classes (an open notebook, then the
  details), about (what the site is, two cards to contribute). Line drawings are inline SVG
  (`drawings.ts`). « À propos » and « L'arbre » are reached from the footer.
- **Motion** (`src/site/motion.ts`, `site.css`): on a page's first display its head rises in, one
  block after the other (`data-enter`); each `[data-reveal]` block rises in as it enters the
  window (IntersectionObserver); a page drawn again (language, menu) shows everything at once. A
  change of page is a cross-document view transition (`@view-transition`): the old page lifts
  away, the new one rises in, the navigation bar stays (`view-transition-name`). The built pages
  wait for their script before their first render (`blocking="render"`, the `first-render` plugin
  in `vite.config.ts`, which also preloads the display face), so the transition shows the page
  itself. Only opacity and `translate` move. Under `prefers-reduced-motion` none of it runs.
- **Konpè Lapen and Konpè Zanba**: renders of their 3D models were the pages' guides until R4.
  The R4 mockups show no character, so no page uses them; the pictures, the site module that drew
  them and their generator are kept outside the published site in `qa/characters/` (its README
  says how to bring them back) until the owner decides.
- **The framed scene: a still, then the scene** (`src/site/hero.ts`, `hero-tree.ts`): the home
  shows the tree scene in a rounded peach frame under the motto. It first paints with a still
  render of the real scene (`public/hero/tree-{wide,tall}-*.{avif,webp}`, made by
  `qa/hero-still.mjs` in a GPU Chrome; rerun it after any change to the scene, its cards or
  `showCam`). A landscape window gets the wide still in a 16:9 box that the frame crops a little,
  top and bottom; a phone or a portrait window (`TALL_QUERY`) gets the square one.
  After `load`, the fonts and an idle moment, and only with a mouse, motion welcome and a wide
  window (`liveTreeAllowed`), `home.entry.ts` imports the tree and starts it in the still's own
  box as the **quiet show** (`bootTree(stage, { ambient: true })`): its camera (`showCam`, the
  tree in the middle) depends on the stage's aspect alone, so the live scene draws the very
  picture of the still; once drawn it starts the show over and fades in over the still, holds
  that first picture, then eases into a slow turn about the trunk. The HUD is hidden and the tree
  takes no wheel, pointer or key (`TreeHandle.setAmbient`), so the page scrolls as usual; out of
  sight it is not drawn (`app.sleep`). A plain link to `/arbre/` (« Explorer l'arbre en 3D », on
  the frame's edge), or to a tale's card (`/arbre/?conte=<id>`: the cards of the library tile, the
  footer's tales; the tree then turns to that card, `app.rest`), grows that same canvas to full
  screen instead of loading the tree page: `history.pushState`, `setAmbient(false)`, the tree
  bar. The stage leaves the frame through the frame's own window (a `clip-path` that opens as it
  grows), the tree's interface fades in once it has grown, and the page under it turns into the
  tree page only when covered; Back (or the bar's « Accueil ») fades the interface out, then
  shrinks the stage into the frame's window again. One WebGL context all along, released on
  `pagehide`. The whole framed scene is a pointer target that presses that button (`bindSceneTap`
  in `hero.ts`: a click or a tap, not a drag). On phones and touch screens (`liveTreeMode`:
  `asked`) the tree is not started unasked, since building it holds the page for seconds there
  (Lighthouse mobile 68 against 99): the still picture stays, and the same link grows that picture
  to the window in place, the tree starting once it fills the window and fading in over it; back
  in the frame the scene stays alive. Choosing a tale (a card of the home's library tile; on
  `/contes/` its cover, « Lire le conte », its title, « Dans l'arbre ») grows the same stage from
  the clicked tile or cover instead of the frame, appearing over it as it starts, and the tree
  then opens that tale's book (`app.open`; « Dans l'arbre » rests on its card). `/contes/` has no
  frame: it starts the tree only then (`eager: false`), from the still picture fetched after
  `load`. Back with a book open loads the page left again; with the book closed the stage shrinks
  into the tile or the cover. In the first seconds of a desktop page, or without WebGL, the
  link is a change of page with a view transition in which the framed picture grows to the window
  and shrinks back on return (the part named `scene`, shared by `home.css` and
  `arbre/index.html`). Links opening a tale to read it (`&lire=`) and a reload at `/arbre/` get
  the tree page itself; under reduced motion the still stays and the change of page is a plain
  cross-fade.
  `src/style.css` is scoped by the `tree-page` class on `<html>` so the home can load it.
- **Fonts**: headings are set in Bricolage Grotesque (SIL Open Font License 1.1; the variable file
  with the width axis, for the condensed heavy cut), text in Figtree, both self-hosted from their
  Fontsource packages (`src/site/fonts.ts`). The tree page keeps Andika and loads Figtree for its bar only.

Isolation is enforced by ESLint `no-restricted-imports`: universes import only their own files,
`@shared/*` and `@app/contract`.

### Turning round the tree, and input on smartphones

On every screen the tree's climb is closed into a ring (`ringCam()` in `src/tree/scene/camera.ts`:
the climb's own path between the opening view and the last card, then round the back of the tree
down to the opening view), walked one landmark per gesture, without end either way: a swipe or a
mouse drag (the scene follows the finger or the pointer while it is down; `bindSwipe()` with its
`mouse` option), one gesture of the wheel whatever its length, or an arrow key. No bar is drawn over the
scene: the tales' list (`overlay/shelf.ts`) is read by screen readers and reached by Tab, each
entry turning the tree to its tale on focus and opening it on Enter.

A tale's pages answer the wheel, the keyboard and vertical finger drags on computers and tablets.
On a smartphone (`isPhone()` in `src/shared/gesture.ts`: a touch screen whose short side is under
600 CSS px; never the window's width) they answer horizontal touches instead, and a mostly
vertical move only scrolls a long passage. `bindSwipe()` reads the touches there too:

- the shell for books with a `world` (`src/app/app.ts`, `goPage`) and Mila's own reading interface
  (`src/books/mila/world/index.ts`, `go`): right to left is one page forward, left to right one
  back, within the tale's first and last page.

`qa/swipe.mjs` drives them with real touch input.

### Books with their own reading interface (Mila)

A book normally gives the shell a `world` and Markdown stories (`story/gcf.md` required); the shell
lays its shared reading UI over the world. A book whose experience is designed as a whole, text and
controls included, declares `immersive` instead (`BookManifest.immersive`, `ImmersiveWorld` in
`src/app/contract.ts`):

- The shell keeps the tree card, the dive and rise transitions, Escape back to the tree, the load
  error notice, the focus given back to the control that opened the book, and its language switch
  (`ReadingUI.open(stories, { langsOnly: true })`: the same Kréyòl / Bileng / Français buttons and
  the same session language as every book). It shows no other part of its reading UI and no
  language panel, leaves page keys, wheel and touch to the world, and hides its own vignette and
  grain (`.app[data-immersive]`).
- The book still keeps its text in `story/<lang>.md` (gcf required), loaded by the registry. The
  world gets `text` (the story in the reading language, plus the French `gloss` in Bileng) and
  `exit()` for its own way back; `setText()` changes the language on the same page without touching
  its scene; it must release everything in `dispose()`.
- `card.lang` names the language of the card texts (Kréyòl when absent), and `cover` may return a
  promise to be painted again once an image has loaded.
- Every tale's card has Mila's layout (ruling TREE-COVER): theme label, the book's picture in the
  cover window, sub-title, then a title that steps down from 50 to 40 and 34 px and ends with an
  ellipsis past three lines (`src/tree/scene/card-title.ts`). A book with a picture builds its
  `cover` with `imageCover()` from `@shared/cover` (crop as fractions of the source, alignment of
  the trim, background while loading); Ti Kannot's crop keeps the poster's island and leaves its
  painted lettering out.

`src/books/mila/` is the first such book: a port of the owner's prototype "Le monde de Mila V3"
(twelve pages, its own night palette, fonts, Three.js scene, sound and controls). Its French text
comes verbatim from the prototype; its Kréyòl is the owner's working translation (ruling MILA-GCF, linguistic validation pending). Interface strings without an approved Kréyòl
wording (page number, crab hint, "Relire le conte", sound and pause names) stay French, marked
`lang="fr"`.
Everything is scoped under `.mila`; the world is a lazy chunk (code, CSS, fonts) and only its card
picture (`assets/cover.webp`) loads with the tree.
The prototype's cover screen is not ported (ruling MILA-OPEN): the tree's card is the cover and the
dive lands on page 1 (`MilaScene.show(1)`, no camera flight). The sound starts on opening; where the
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

### Theme and language layers ("Veillée claire" redesign)

- **Tokens**: `src/shared/theme/tokens.css` holds the site-wide colours, fonts and the dusk-sky
  gradient. The tree maps them onto `--tree-*` aliases, the reading frame onto `--reading-*`; a book's
  `theme.css` overrides only those aliases. Since ruling TKR, Ti Kannot's text reads in the scene as in
  Mila's book: no parchment, light text with a dark halo over a soft shade on the scene layer
  (`.app-book::after`), a left column on wide screens and the top on portrait ones; `frameOffset`
  (`world/env.ts`) slides the subject right of the column, or below the text.
  The inline loader in `arbre/index.html` runs before the bundle and repeats the token values literally.
  The 3D scene's colours live in `src/tree/scene/palette.ts` (sRGB twins of the tokens).
- **Languages**: the page is `lang="fr"`; Kréyòl UI and story text carry `lang="gcf"` explicitly
  (decision A5). The reading card follows the story shown. Bubbles take a plain string (the
  shell's current language) or `{ lang, text }` segments for bilingual lines (decision T4).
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
