# Mission — 2026-11-29-nouvel-accueil

Project: `contes-creole` (Pyébwa a Konesans). Worktree:
`/home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil`, branch
`feat/nouvel-accueil`, base `cbae7f5` (origin/main). Pilot: Claude Code `pilotage`. Mission folder:
`docs/missions/2026-11-29-nouvel-accueil/` (committed with the branch).

## Objective (owner, 2026-11-29)

« nouvelle mission contes-creole (dans une nouvelle branch) en te basant sur le document ». The
document is copied in full in `spec.md` (French, authoritative for behaviour). The home page stops
being the 3D tree: it becomes an entry page presenting the project and its sections; the current
animation moves to `/arbre` unchanged; a shared navigation where a section is one config entry; a
first section page `/contes` that is the template for the next ones; `/lexique` and `/a-propos`
are simple « bientôt » pages.

## References

- `spec.md`: requirements, routes, visual identity, data, bilingualism, accessibility,
  performance, acceptance criteria, open questions. Read it fully.
- `design-ref/`: the owner's Design canvas « Pyébwa a Konesans — page d'accueil », piste A, as HTML
  sources (open them in a browser; `{{ }}` are template values, the `<script type="text/x-dc">` at
  the end holds the values). `Main.dc.html` = Accueil (1440), `A-Arbre.dc.html` = page de l'arbre,
  `A-Contes.dc.html` = bibliothèque/rubrique, `A-Mobile.dc.html` = accueil mobile (390).
  `Descente.dc.html` (piste B) and `Portail.dc.html` (piste C) are rejected alternatives: do not
  implement them. The mockups load Fraunces/Figtree from Google Fonts: in the app use the existing
  self-hosted `@fontsource` approach.
- Project rules: `CLAUDE.md`, `doc/architecture.md`, `doc/development.md`. Universes stay isolated
  (ESLint `no-restricted-imports`); tale text lives in `src/books/<id>/story/`. Never change Creole
  spelling of existing content.

## Pilot's notes from a first read (to confirm, not assumptions to keep blindly)

- Stack: Vite 8 + TypeScript + Three.js r186, vanilla, no UI framework, no router. `vite.config.ts`
  already has several `input` entries (`contes-des-classes/index.html` is a second page without
  Three.js). A multi-page build (one HTML entry per route) may be simpler than a client router;
  choose the simplest option that meets the AC (direct access + reload on Netlify, back button,
  /arbre loads Three.js only there) and justify it.
- `src/app/app.ts` drives the tree | dive | book | rise state machine: the « reading » of a tale
  already exists inside the app (dive into a book). Say whether a tale can be opened directly
  (deep link) without the tree; otherwise follow the spec fallback (`/arbre?conte=<id>`).
- `src/app/registry.ts` discovers `books/*/book.ts` (`order`, `ready`): likely the single source of
  tales. Prefer deriving the shared tale list from it over a hand-written copy.
- Existing language switch: `src/app/languages.ts` / `reading-ui`. Reuse it for the global
  Kréyòl/Français choice where possible.
- An archived, unmerged branch `origin/feat/accueil-veillee` exists from an older, different home
  idea: do not base on it.

## Steps

- S1 Read and plan: the « constat » of spec step 1 (stack, entry point, scene init, where tales and
  texts live, language mechanism, routing choice, deep link answer, current serif font). Write it in
  `report.md` (it becomes the PR description base). Continue without waiting unless a blocking
  contradiction appears.
- S2 Implementation, spec steps 2–6, small readable commits (Conventional Commits, English).
- S3 Verification (spec step 7 + AC below), evidence in `evidence/`.
- S4 Codex review (pilot routes it), corrections; max 3 reviews (project setting).
- S5 After a review PASS/PASS_WITH_RESERVATIONS and the pilot's go: push the branch and open a
  DRAFT pull request with before/after captures and the Netlify branch preview link (the owner's
  spec asks for this PR). The owner checks the preview and decides the merge.

## Acceptance criteria

| id   | criterion                                                                                                                                                                                                                                 | verification                                                                                               |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| AC1  | `/` renders without loading Three.js nor 3D models                                                                                                                                                                                        | build output / chunk graph + network log of `/` (no three chunk, no model/texture request)                 |
| AC2  | `/arbre` behaves exactly like the old home (rotate, scroll, click a card, dive into a tale and back, Sé kont-la bar, title block) plus « ← Accueil » and « Voir en liste »; render loop stopped and WebGL resources released when leaving | existing tests + scripted functional run (headless OK for function) + before/after captures; dispose check |
| AC3  | `/arbre`, `/contes`, `/lexique`, `/a-propos` work on direct access and reload (Netlify rules), browser back returns to the previous page                                                                                                  | `pnpm build && pnpm preview` direct loads + Netlify config reasoning; branch preview after S5              |
| AC4  | Adding a section = one config entry; it appears in the menu, the home cards and the footer                                                                                                                                                | unit test + a demo entry added in a test only                                                              |
| AC5  | One tale source shared by home bar, tree bar and library                                                                                                                                                                                  | code + test                                                                                                |
| AC6  | Kréyòl/Français choice global, stored, sets `document.documentElement.lang` (`gcf`/`fr`), applies on every page                                                                                                                           | test + run                                                                                                 |
| AC7  | Depth effect off with `prefers-reduced-motion: reduce` and on touch screens                                                                                                                                                               | test (emulated media)                                                                                      |
| AC8  | Render matches the piste A mockups at 1440 px and 390 px (visual = mockup, behaviour = spec)                                                                                                                                              | side-by-side captures in `evidence/`                                                                       |
| AC9  | Accessibility: real links/buttons, visible focus, full keyboard path, contrast ≥ 4.5:1, decorative SVG `aria-hidden`, touch targets ≥ 44 px, mobile menu `aria-expanded`                                                                  | axe or Lighthouse a11y + keyboard walk notes                                                               |
| AC10 | Lighthouse mobile on `/` ≥ 90 performance and accessibility; fonts `display=swap`, ≤ 2 families on `/`                                                                                                                                    | Lighthouse JSON on the preview build                                                                       |
| AC11 | No regression: `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build`, existing `qa/` checks, the `/contes-des-classes/` page still works                                                                          | outputs                                                                                                    |
| AC12 | Every new Kréyòl string and every placeholder text (accroches, À propos) listed in `report.md` for the owner's review; placeholders visible as such                                                                                       | report table                                                                                               |

## Limits and authorizations

- Authorized: code, tests, docs and local commits in the worktree; local dev/preview servers (stop
  them when done); reading the inspiration sites.
- Not authorized without the pilot's go: push, PR (S5 only), anything on main or other worktrees.
  Not authorized at all: merge, production deploy, editing tale content or Creole spelling.
- Open questions of the spec: pick the simplest option, write it in `report.md` (and later the PR).
- Browser hygiene (agent-workflow rule): any FPS/perf measurement of the 3D scene only in a
  GPU-backed headed Chrome (renderer checked and recorded), bounded runs (~20 s), `nice -n 19`;
  headless only for functional checks and screenshots; stop your browsers and servers.
- Model economy: delegate mechanical work (test runs, captures, Lighthouse, parsing) to cheaper
  subagents; list delegations in `report.md`.
- Keep it simple: no UI framework, no heavy router; smallest structure that makes a new section a
  config entry.

## Deliverable

`report.md` in this folder: `Verdict:` and `Version:` (commit SHA), S1 constat, choices and open
question answers, AC table with evidence paths, Kréyòl/placeholder table (AC12), deviations,
delegations. Then stop and wait for the pilot.

## Definition of Done

AC1–AC12 with evidence; Codex review PASS/PASS_WITH_RESERVATIONS; draft PR with captures and
preview link; owner checked the preview and the Kréyòl strings; owner decides the merge; tabs and
worktree closed after merge.

## Revision R1 (owner, 2026-11-29)

Owner feedback on preview #56 (screenshot `evidence/owner-feedback/2026-11-29-preview-hero.png`):
« dans cette zone il faut intégrer l'animation de l'arbre et quand on choisit accéder à l'arbre
cette animation passe au premier plan, tout le reste des pages doit avoir un design cohérent ;
l'exécuteur a gardé le design de la maquette mais la maquette était là pour orienter et je ne vois
pas les éléments repris des sites d'inspiration ».

Owner decisions 2026-11-29:

- Tree integration: « Vraie 3D différée » — the home first paints with the SVG landscape; the real
  3D scene then loads after first paint and takes the hero's tree zone (auto-rotating, no scroll
  hijack); « Explorer l'arbre en 3D » expands that same scene to full screen and the URL becomes
  `/arbre`. SVG stays on mobile/touch and `prefers-reduced-motion`.
- Framing: revision inside this mission, same executor and PR #56; `review_cycles_max` 3 → 5.
  The mockups orient, they are no longer pixel truth.

Criteria changed by R1 (replace AC1 and AC8; the others stay):

| AC    | Criterion                                                                                                                                                                                                                                                                                                                                                                                                    | Verification                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| AC1'  | `/` first paint (LCP) needs no Three.js nor model; the 3D chunk is requested only after `load` + idle, never on touch/mobile or reduced-motion; the hero SVG stays the fallback                                                                                                                                                                                                                              | network waterfall (headless OK for requests) + bundle graph                                     |
| AC8'  | One coherent visual language on `/`, `/arbre` bar, `/contes`, `/lexique`, `/a-propos` (tokens, type, layered landscape frames, cards); the inspiration recipe is visibly applied: layered landscape with light depth and a « descent » into the décor (cmem.ai), left/right foreground plants framing the scene, homogeneous section cards, sober nav with one primary action, column footer (depi.security) | captures 1440/390 of every route + a short table « inspiration element → where » in `report.md` |
| AC13  | Hero → full screen: clicking « Explorer l'arbre en 3D » grows the live hero scene to full screen without reload, URL `/arbre`, back returns to `/` with the hero restored; direct access to `/arbre` unchanged (AC2); no WebGL context leak after 3 round trips                                                                                                                                              | GPU headed Chrome check recorded + `renderer.info`/context count                                |
| AC10' | Lighthouse mobile on `/` ≥ 90 perf and a11y still holds (mobile gets SVG); desktop Lighthouse on `/` recorded                                                                                                                                                                                                                                                                                                | Lighthouse JSON                                                                                 |

## Revision R2 (owner, 2026-11-29)

Owner request after looking at R1 (verbatim):
« commit ce qui a déjà été fait ; enlève [Image #2] de la version 3d elle n'est plus nécessaire
puisque ces informations ; enlève cette entrée de l'arbre [Image #3] ; supprimer cette page
[Image #4] et intégrer son contenu dans l'accueil (respecte le design de l'accueil lors de cette
intégration) ; [Image #5] au chargement et après on a encore des éléments de l'ancien design qui
apparaissent ; remplacer le fond par un visuel de l'arbre 3d ; améliorer aussi la transition entre
l'image de la page d'accueil et l'arbre 3d ; appliquer la mécanique de rotation infinie autour de
l'arbre 3d qui a été mise en place pour l'affichage mobile lorsqu'on veut choisir un conte à toutes
tailles d'affichage mobile et aussi l'affichage desktop ».

Screenshots: Image #3 = `evidence/owner-feedback/r2-tree-invitation-card.png` (tree card « Histoire
à inventer — Le prochain conte »); Image #4 = `r2-contes-des-classes-page.png` (page
`/contes-des-classes/`); Image #5 = `r2-home-loading-old-design.png` (home hero: live 3D tree with
the R1 SVG hills, side plants and red triangles still around it). Image #2 did not reach the pilot.

Pilot assumption (reversible, owner may correct): Image #2 = the tree page's intro block
(`tree-intro`: « Pyébwa a Konesans », « Chak fèy sé on kont. », « Tourne autour de l'arbre… »),
whose information is now on the home.

"Commit": R1 is already committed locally (08a1e2c code, c318d0c report); nothing uncommitted.

Requirements R2:

- R2.1 Remove the tree page's intro block (assumption above) on all sizes; keep the climb bar,
  shelf and the « ← Accueil / Voir en liste » bar.
- R2.2 Remove the « Le prochain conte / Histoire à inventer » invitation slot from the tree
  (`treeSlots` / `invitation.ts`), its overlay link and its `?conte=invitation` deep link; the
  home's « Sé kont-la » bar loses its « + Le prochain conte » item too (one source).
- R2.3 Delete the page `/contes-des-classes/` (entry, code, tests, QA check) and integrate its
  content as a section of the home, in the home's design (cards, tokens, type), with an anchor
  (`/#contes-des-classes` or similar). Old URL: Netlify 301 to that anchor. Update every link
  (À propos, footer, nav) to the new anchor. Content text unchanged (no rewriting).
- R2.4 Home background = a visual of the 3D tree, not the R1 SVG landscape: first paint shows a
  still render of the real scene (same framing as the live hero, optimised AVIF/WebP with
  responsive sizes) instead of SVG hills, side plants and red triangles; the live 3D replaces the
  still in place without any old-design element showing before, during or after loading. Mobile,
  touch and reduced-motion keep the still (no live 3D). The rest of the site follows the same
  visual family (no leftover R1 SVG décor that clashes); executor states what changed per page.
- R2.5 Transition still → live → full screen: no jump in framing, colour or scale; a cross-fade
  from the still to the live canvas at identical camera; then the R1 grow to full screen.
- R2.6 The phone « ring » climb (endless sideways rotation around the tree, `ringCam` /
  `ringStop`, one landmark per gesture) becomes the tale-choosing mechanic on every size: tablets
  and desktop too. Desktop inputs: wheel, drag, arrow keys and the shelf move to the next/previous
  tale without end; keyboard and screen-reader access kept (AC9).

Criteria added/changed by R2 (others stay): AC14 intro block gone, invitation slot gone, no dead
link (`qa/site.mjs` + link check); AC15 classes content on the home, old URL 301 → anchor
(preview curl), page removed from the build; AC16 no SVG décor visible at 0 / 0.5 / 2 / 5 s
on desktop and on phone (timed captures); still and live frames match (side-by-side capture);
AC17 ring rotation on 390, 768, 1024, 1440 widths with wheel, drag, keys and touch (functional
headless checks + one GPU headed check, browser hygiene); AC10' still holds (Lighthouse mobile
≥ 90 on `/` with the still image).

Review: one Codex review (cycle 3) covers R1 + R2 together.

## Consolidated acceptance criteria and Definition of Done (after R2, pilot 2026-11-29)

In force: AC1' (replaces AC1), AC2–AC7, AC8' (replaces AC8), AC9, AC10' (replaces AC10), AC11,
AC12, AC13 (R1), AC14–AC17 (R2). AC2 now reads « `/arbre` keeps the tale interactions (rotate,
click a card, dive into a tale and back, Sé kont-la bar, « ← Accueil / Voir en liste ») », minus
what R2 removes (intro block, invitation slot) and with the ring rotation of AC17 on every size.
AC11 drops the `/contes-des-classes/` page check (page removed by R2; AC15 covers its content).

Definition of Done (replaces the original):

1. Every criterion above VERIFIED with evidence in `report.md` on one named version, except AC8'
   and AC12 which are the owner's judgement.
2. One Codex review (cycle 3) of R1 + R2: PASS or PASS_WITH_RESERVATIONS; a CHANGES_REQUESTED uses
   cycles 4–5 at most.
3. Pushed to PR #56; Netlify preview checked by the executor (routes, 301, Lighthouse mobile).
4. Owner checks the preview (AC8') and the Kréyòl strings (AC12), or accepts placeholders.
5. Owner decides the merge; after merge: production URL checked, tabs (executor, reviewer, server)
   closed, base worktree removed with the owner's OK, branch kept.

## Revision R3 (owner, 2026-11-29)

Owner after R2 (verbatim): « le rendu ne me convient pas : plutôt que d'utiliser un screenshot de
l'arbre, intègre plutôt des personnages Kompé Lapin et Kompé Zamba, inspire-toi de https://cmem.ai/ ;
utilise cette même inspiration pour le design général des pages ». (His screenshot did not reach
the pilot; it is the R2 home with the tree still.)

Owner decisions 2026-11-29:

- « Hors de l'accueil »: the home hero no longer shows the tree (no still, no live 3D). It shows
  Konpè Lapen and Konpè Zanba in the layered illustrated landscape. « Explorer l'arbre en 3D » goes
  to `/arbre` with a polished transition (e.g. zoom or fade through the landscape). R1's in-hero live
  scene and AC13 are withdrawn; `/arbre` itself keeps R2 (no intro block, no invitation, ring
  rotation on every size).
- « Illustration vectorielle »: flat vector characters in the cmem.ai manner, recognisable from the
  existing 3D models (silhouettes, colours, Lapen small and clever, Zanba big and hungry, as in
  `src/tree/index.ts` lines). SVG, light, accessible (`aria-hidden` decoration, or a short alt if
  meaningful).

Requirements R3:

- R3.1 Study cmem.ai in a headed browser (reduced captures in `evidence/inspiration/`): its mascot
  use, layered landscape, depth/« descent » between sections, section rhythm, cards, type, nav,
  footer. Write a short « what we take / what we leave » table (no SaaS tone).
- R3.2 Home hero = layered landscape + the two characters (posed, a light idle animation allowed,
  off under reduced motion), slogan and buttons as now.
- R3.3 Same inspiration across every page (`/`, `/contes`, `/lexique`, `/a-propos`, the `/arbre`
  bar): characters may reappear as guides in sections (e.g. Lapen near « Un conte pour commencer »,
  Zanba near the classes section), same landscape family, tokens, cards. Executor proposes, owner
  judges (AC8').
- R3.4 Transition home → `/arbre`: no blank or old-design flash; describe and capture it.
- R3.5 Remove the R2 still-render pipeline and the in-hero 3D code that no longer serves (keep the
  `/arbre` scene untouched beyond R2).

Criteria after R3: AC13 withdrawn; AC16 becomes « no tree still or old SVG décor on the home; the
landscape + characters show from first paint, no flash at 0 / 0.5 / 2 s »; AC18 « both characters
present, recognisable (side-by-side with the 3D models), vector, Lighthouse mobile ≥ 90 kept »;
AC19 « inspiration table and captures; same family on every route ». Others unchanged. DoD
unchanged (one Codex review covers R1 + R2 + R3).

### R3 addendum (owner, 2026-11-29)

Owner, with a capture of the home's « Sé kont-la » bar (tales 1–3) and of « Explorer l'arbre en
3D »: « ces boutons ne semblent pas attachés au même effet que [Explorer l'arbre en 3D] ».
R3.6: every tale of the « Sé kont-la » bar (and every « Dans l'arbre → » link of the home) leaves
for `/arbre?conte=<id>` through the SAME transition as « Explorer l'arbre en 3D » (R3.4), then the
tree rests on that tale. One shared transition function; AC: captured frames for one tale button
identical in kind to the Explore button's.

## Revision R3 corrected (owner, 2026-11-29) — supersedes R3 and its decisions

The pilot misread the owner's R3 request and had the home changed. Owner: « pourquoi l'accueil a
été modifié, ce qu'il fallait modifier c'était les autres pages ». Executor interrupted; nothing of
R3 committed (work in progress left uncommitted on top of `8e186af`).

Owner decisions 2026-11-29:

- Home: « Accueil de R2 tel quel » — keep the R2 home exactly (still of the tree, live scene in
  place, grow to `/arbre`), plus only the R3 addendum: every « Sé kont-la » tale button (and
  « Dans l'arbre → » link) leaves through the same transition as « Explorer l'arbre en 3D » and
  rests on that tale. AC13 and AC16 are back as in R1/R2.
- Other pages (`/contes`, `/lexique`, `/a-propos`): « oui mais il faudrait une modélisation 3D
  lisse comme celle utilisée pour représenter Kompé Lapin et Kompé Zamba » — no tree picture as
  background; Konpè Lapen and Konpè Zanba shown as smooth 3D renders of the EXISTING character
  models of the tree scene (not flat vector), staged in the cmem.ai manner (mascot as guide in a
  layered landscape, short sections, cards); the same inspiration drives these pages' design.

Requirements R3' (replace R3.1–R3.5):

- R3'.1 Study cmem.ai (keep the R3 inspiration captures/table if already made).
- R3'.2 Render the existing Lapen and Zanba models from the scene (same materials, smooth shading,
  transparent background, a few poses/angles), GPU-backed headed Chrome or the project's render
  path, bounded runs; keep the generator script in the repo; optimised AVIF/WebP, responsive sizes.
- R3'.3 `/contes`, `/lexique`, `/a-propos`: replace the tree background with a layered landscape and
  the rendered characters as guides; cmem.ai-inspired sections, cards, type; same tokens as the home.
- R3'.4 Home: back to the R2 state + R3.6 (shared transition for tale buttons). No other home change.
- Criteria: AC13, AC16 as after R2; AC18 « Lapen and Zanba renders from the 3D models on the three
  pages, recognisable, light (Lighthouse mobile ≥ 90 on each) »; AC19 « inspiration table; same
  family on the three pages »; AC20 « home identical to R2 except the tale-button transition
  (diff + captures) ».

### R3 corrected — addendum 2 (owner, 2026-11-29)

Owner (verbatim): « tout comme https://cmem.ai/ il faudrait créer la même harmonie entre les
rubriques de la page d'accueil ; actuellement c'est assez fade, il faut créer un même style ».

- R3'.5 Home sections below the hero (« Sé kont-la » bar area, section cards, « Un conte pour
  commencer », the classes section, footer): one harmonious style in the cmem.ai manner — sections
  that flow into each other through the landscape (layered transitions / « descent »), a short
  affirmative title per section, one consistent card style, rhythm of colour and spacing, the
  characters (Lapen/Zanba renders of R3'.2) as guides where it helps. Same family as `/contes`,
  `/lexique`, `/a-propos`. Content and texts unchanged.
- The hero stays exactly as after R2 (still → live tree, grow to `/arbre`) plus R3.6.
- AC20 becomes « home hero identical to R2 except the tale-button transition »; new AC21 « home
  sections share one cmem.ai-inspired style with the other pages (captures 1440/390 of the whole
  home, before/after) ».

## Revision R4 (owner, 2026-11-29) — mockup for the home and the pages reached from it

Owner (verbatim): « utilise cette maquette pour revoir la composition complète des pages, pas de
l'arbre 3d mais des pages accessibles via l'accueil ». Mockup:
`evidence/owner-feedback/r4-maquette-pages.png`. Pilot question, owner answer (2026-11-29): the mockup
applies to the home **and** to the other pages (« Accueil + autres pages »); the 3D tree itself is not
changed. This supersedes R2.4/R2.5 (full-bleed tree background on the home), R3'.4, R3'.5 and AC20/AC21.

What the mockup shows (pilot's reading):

- Nav in a rounded bar: logo « Pyébwa a Konesans » (« Konesans » in red), links Bibliothèque, Lexique,
  En classe, Kréyòl/Français switch.
- Hero: very heavy display type, « Chak fèy sé » navy, « on kont. » red; on its right, after a
  vertical rule, « Chaque feuille est un conte. » with a hand-drawn arrow pointing down to the scene.
- A wide rounded frame (peach border) holding the tree scene, with the pill button « Explorer l'arbre
  en 3D ↗ » overlapping its bottom-right edge.
- Two tiles: « Bibliothèque » with a stack of tale cards (« Ti Kannot é Gwo Rako ») and spark strokes;
  a vertical rule; « Lexique et proverbes » on a light-blue tile with a big red quote mark.
- A peach band: « Et si le prochain conte venait de votre classe ? » (« votre classe » in red) and the
  button « En classe ↗ ».
- Cream paper background with faint vertical stripes, navy outlines, sticker/poster feel.

Requirements R4:

- R4.1 Home = exactly the mockup's blocks in that order, at 1440 and stacked cleanly at 390/768.
- R4.2 The framed scene keeps the R1/R2 mechanics: still render as first paint, deferred live scene,
  « Explorer l'arbre en 3D » grows it to full screen `/arbre` and Back shrinks it (AC1', AC13). The tale
  cards of the Bibliothèque tile open a tale with the same transition (R3.6).
- R4.3 `/contes` (Bibliothèque), `/lexique`, `/a-propos` and the classes content take the same family:
  display type, frames, tiles, colours, background; Lapen/Zanba renders (R3'.2) may stay as guides.
- R4.4 Typography: an open-licence heavy display font close to the mockup, self-hosted, licence noted.

Assumptions (reversible, pilot; report them, do not ask):

- A1 « En classe » = its own page `/en-classe` holding the classes content now on the home; the old
  classes URL's 301 points there.
- A2 Home blocks absent from the mockup leave the home: « Sé kont-la » tales go into the Bibliothèque
  tile (its stacked cards); « Un conte pour commencer » and the rubric cards are dropped from the home
  (their content stays reachable via /contes and the nav); « À propos » moves to the footer.
- A3 Texts of the mockup are taken as written; tale content and Creole spelling unchanged elsewhere.

Criteria (replace AC20/AC21; the others still apply):

| id   | criterion                                                                                                                                                                             | verification                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| AC22 | Home composition matches the mockup block by block; clean stacking at 390/768                                                                                                         | capture 1440 beside the mockup + block checklist; captures 390/768 |
| AC23 | Framed scene: still first, live deferred, grow to `/arbre` and back; tale cards share the transition                                                                                  | timed captures, AC13/R3.6 evidence                                 |
| AC24 | `/contes`, `/lexique`, `/a-propos`, `/en-classe` in the same family as the home                                                                                                       | captures 1440/390 of each                                          |
| AC25 | Nothing lost: every text/link removed from the home is reachable elsewhere (list); redirects valid; Lighthouse mobile ≥ 90 on home and pages; red-on-cream contrast AA; focus visible | list, `_redirects` check, Lighthouse, contrast numbers             |

Reviews: Codex review 3 (not yet run) will cover R1–R4 together on the R4 SHA.

### R4 addendum — transitions (owner, 2026-11-29)

Owner (verbatim): « améliorer la transition d'ouverture et de fermeture lorsqu'on clique sur le bouton
explorer l'arbre en 3D, et aussi les transitions entre les rubriques dans la page d'accueil et les
autres pages ; tu peux t'inspirer des effets de transition (texte, changement de rubrique) du site
https://depi.security/ (il ne s'agit pas de changer le style mais d'appliquer les mêmes effets de
transition) ».

- R4.5 Open/close of « Explorer l'arbre en 3D »: smoother, continuous grow from the frame to full
  screen and back (no jump, flash or blank frame; UI of `/arbre` fades in after the grow, out before
  the shrink).
- R4.6 Study depi.security's motion (headed browser, short screen recordings or frame captures in
  `evidence/inspiration/depi-motion/`): how text enters (e.g. masked line/word reveals, stagger),
  how one section hands over to the next while scrolling, and how pages change. Apply the same
  _effects_ to the home sections and to page changes between home, `/contes`, `/lexique`,
  `/a-propos`, `/en-classe` (e.g. cross-document View Transitions). Style (colours, type, layout) stays
  the R4 mockup's.
- Constraints: `prefers-reduced-motion` → plain fades or none; no scroll-jacking that blocks reading;
  no layout shift (CLS stays as before); Lighthouse mobile ≥ 90 kept; light JS (CSS / View Transitions
  / IntersectionObserver first, a library only if justified in the report).
- AC26 Explore open/close is continuous both ways (timed captures or a short recording, GPU-backed
  headed Chrome). AC27 motion table « depi.security effect → where applied », text reveals and
  section/page transitions visible in recordings; reduced-motion behaviour shown; CLS and Lighthouse
  unchanged or better.
- Owner (2026-11-29, verbatim): « appliquer ces effets de transition à tous les affichages mobile et
  desktop ». R4.5/R4.6 apply at every width (390, 768, 1024, 1440 at least), touch included; no
  desktop-only branch. AC26/AC27 evidence at 390 and 1440 minimum.

### R4 addendum 2 — page mockups (owner, 2026-11-29)

Owner (verbatim): « complément de design à prendre en compte et à intégrer », with four mockups in
`evidence/owner-feedback/`: `r4-maquette-bibliotheque.png`, `r4-maquette-lexique.png`,
`r4-maquette-en-classe.png`, `r4-maquette-a-propos.png`. They replace the pilot's generic R4.3 for
these pages: each page follows its mockup block by block (same nav, type, colours as the home).

- R4.7 `/contes` (Bibliothèque): title « Bibliothèque / de contes » + search field « Rechercher un
  conte » (filters the list client-side); first tale as a large featured card (book cover drawing
  with its title, « Lire le conte ↗ »); the other tales as rows on light-blue tiles with a line
  illustration each (lambi shell, calabash), one key word of the title in red.
- R4.8 `/lexique`: title « Lexique et / proverbes », search field « Rechercher un mot », tabs
  « Mots » / « Proverbes », a featured word on a light-blue tile (big red quote mark, kreyòl word |
  French), then a ruled list of words, link « Voir tous les mots ».
- R4.9 `/en-classe`: title « Et si le prochain conte venait de votre classe ? », an open notebook
  holding the intro (left page, with a pen drawing) and three checked steps (right page), button
  « Proposer un conte de classe ↗ » (existing proposal link).
- R4.10 `/a-propos`: title « À propos / du projet » with the side line, a peach tile (« Pyébwa a
  Konesans réunit des contes à lire en créole guadeloupéen et en français. » + sheet/pencil drawing),
  « Contribuer » with two tilted cards « Signaler une correction » / « Proposer une contribution »
  (existing contact/contribution links).
- Line illustrations (book, shell, calabash, notebook, pen, sheet) drawn as light inline SVG in the
  mockups' hand-drawn navy/red style; no raster weight.
- Assumptions (reversible, report them): A4 mockup texts are used as written; the pages' existing
  detailed content (classes steps and proposal details, about text, full lexicon) stays reachable,
  placed under the mockup blocks in the same style (AC25 « nothing lost »). A5 if a mockup feature has
  no data (e.g. no proverbs yet), show the control with an honest empty state and say so. A6 the
  Lapen/Zanba renders are not on these mockups: drop them from these pages unless one fits without
  changing the composition.
- AC24 becomes: each of the four pages matches its mockup block by block at 1440, stacks cleanly at
  390/768 (capture beside each mockup); search fields and the Mots/Proverbes tabs work with keyboard.

### R4 addendum 3 — remove the climb bar (owner, 2026-11-29)

Owner (verbatim): « supprimer [capture] dans la vision 3D », capture
`evidence/owner-feedback/r4-climb-bar.png`: the vertical bar with a navy thumb on the right of
`/arbre`, i.e. `.tree-climb` / `.tree-climb-thumb` (`src/tree/overlay/overlay.ts:104`,
`overlay.css:67-120,194-205`). R4.11: remove it on every size, with its CSS, its update code and its
tests; the climb itself (wheel, keys, swipe, ring rotation) is unchanged. AC28: bar absent at
390/1440, climb still works (keyboard + wheel), tests green.

## Revision R5 — hero zone and mobile parity (owner, 2026-11-30)

Owner (verbatim), with `evidence/owner-feedback/r5-hero-zone.png` (home hero frame with the live tree, « Explorer l'arbre en 3D » button at its lower right): « rendre la zone cliquable en plus du bouton » and « pourquoi dans l'affichage mobile on n'a pas la même anime et le même effet de transition ? À la place on a une photo fixe et zéro transition comparé à la version desktop ».

Pilot reading: the mobile still comes from R1 AC1' (`src/site/hero.ts` `LIVE_QUERIES`: fine pointer, hover, no reduced motion, ≥ 1000 px), chosen by the pilot for Lighthouse mobile and battery, never an owner decision. R4 addendum already required R4.5/R4.6 at every width, touch included; the mobile open transition is missing.

- R5.1 The whole hero frame (the scene area) opens the tree like the button: same handler, one accessible control (no nested interactive elements; the button stays the labelled control, the frame is a pointer/tap target with `cursor: pointer`; keyboard path unchanged). A drag/rotation gesture on the frame, if any, must not trigger opening (tap/click only).
- R5.2 Mobile and touch get the same live hero scene and the same open/close transition as desktop. Gate only on `prefers-reduced-motion` (reduced motion keeps the still + a simple fade) and on WebGL unavailability; remove the pointer/hover/width conditions. Keep the 3D chunk after `load` + idle (first paint still the still image, cross-fade to live). Touch on the home hero must not capture page scroll.
- R5.3 Budget: Lighthouse mobile on `/` ≥ 90 perf (supersedes AC1' « never on touch/mobile » and AC10' « mobile gets SVG »). If live-on-mobile cannot keep ≥ 90 or stutters on a GPU-backed mobile emulation, keep the still on mobile **but** run the same grow-to-full-screen transition from the still into `/arbre`, and say so in the report (fallback, not a silent choice).
- AC29 Click/tap anywhere on the hero frame opens `/arbre` with the transition (390 and 1440); a drag does not; button and keyboard unchanged; a11y (axe/Lighthouse a11y) unchanged.
- AC30 At 390 (touch emulation) and 1440: live hero scene (or documented R5.3 fallback) and continuous open/close transition, recordings or timed captures in `evidence/r5/`; GPU renderer recorded; Lighthouse mobile ≥ 90 JSON; reduced motion shown; no WebGL context leak after 3 round trips on mobile.

### R5 addendum — TiPunchLabs credit in the footer (owner, 2026-11-30)

Owner (verbatim), with `evidence/owner-feedback/r5-footer.png` (current footer: « Pyébwa a Konesans », « tipunchlabs ka prézanté Kont Gwadloup », columns Rubriques / Sé kont-la) and the logo `evidence/owner-feedback/r5-tipunchlabs-logo-source.png` (green lime slice, transparent PNG, owner file `~/Images/tipunchlabs/`): « il faut que TiPunchLabs référence https://xgueret.tipunchlabs.fr/ et utilise aussi le logo, et intègre-le au pied de page correctement et qu'il s'adapte à la charte graphique ».

- R5.4 « tipunchlabs » in the footer credit links to `https://xgueret.tipunchlabs.fr/` (external link, `rel="noopener"`, accessible name naming TiPunchLabs); the logo sits with the credit and is part of the same link (one link, not two).
- R5.5 Logo asset derived from the source, never the 1.4 MB original: a small optimised file (SVG if a clean trace is practical, otherwise WebP/PNG at 1x/2x of the displayed size), with width/height set (no CLS), `alt` empty when inside the named link.
- R5.6 « S'adapte à la charte graphique » — assumption A7 (cheap, reversible): the logo keeps its shape but is shown in the footer's palette (single-tone or duotone using the existing tokens, e.g. the peach accent of « Konesans » on the navy background) so it does not clash with the navy/peach/cream footer; size aligned with the brand line (about the cap height of « Pyébwa a Konesans » × 1.5), hover/focus like the footer links. Also produce a capture with the original green colours in `evidence/r5/` so the owner can choose; ship the palette version.
- AC31 Footer at 390 and 1440 shows the logo + linked credit, correct link target, visible focus, contrast AA for the text, no CLS, Lighthouse a11y unchanged; asset size reported; side-by-side capture palette vs original colours.
- R5.7 (owner, 2026-11-30, `evidence/owner-feedback/r5-footer-remove-tagline.png`): « suppression de la mention "ka prézanté Kont Gwadloup" » → the footer credit keeps only the logo + linked « tipunchlabs » (`src/site/layout.ts:117`). The tree loader line `arbre/index.html:128` (« ka prézanté kont gwadloup ») is a different place and stays unless the owner says otherwise.
- R5.8 (owner, same day, `evidence/owner-feedback/r5-classes-sign-remove.png`): « supprimer aussi » the line « Contes Créoles, un projet TiPunchLabs » (`src/site/pages/classes.ts:90`, `.classes-sign`) and its now-unused CSS. Tests updated; AC31 captures show both removals.
- D-R5 (owner, 2026-11-30): « on accepte, ok pour A » — mobile keeps the still at rest and goes live on open (R5.3 fallback accepted as the R5.2 outcome).

### R5 addendum 2 — tree shelf and direct tale opening (owner, 2026-11-30)

- R5.9 Owner (verbatim), `evidence/owner-feedback/r5-tree-shelf-remove.png` (the « Sé kont-la » bar with the three numbered tales at the bottom of the 3D view): « désactiver cette barre dans l'affichage 3D, elle ne doit plus être visible ». Remove the shelf from the tree view at every width (`src/tree/overlay/shelf.ts`, `overlay.ts:113`). Keep a keyboard and screen-reader path to each tale (the near-card and storyteller entry points stay; if the shelf was the only keyboard route to a given tale, provide an equivalent non-visual one, e.g. visually hidden list or roving focus on the cards) and say which in the report.
- R5.10 Owner (verbatim), `evidence/owner-feedback/r5-library-tiles.png` (the home « Bibliothèque » tile listing the three tales): « les clics doivent amener à l'ouverture directe de l'histoire en passant par l'arbre 3D, idem pour les contes listés via la route "contes/" ». A click on a tale in the home Bibliothèque tile and on each tale of `/contes/` goes to the 3D tree and opens that tale's book directly (no second click), with the transitions already in place (home: the R4/R5 growth; from `/contes/`: page transition into `/arbre`, then the tree's own opening of the book). Back returns to where the click came from. Direct `/arbre` access and the tree's own interactions unchanged (AC2).
- AC32 Shelf absent in the 3D view at 390/768/1440, keyboard path to every tale shown (recording or QA log), axe/Lighthouse a11y unchanged.
- AC33 From the home tile and from `/contes/`, one click per tale opens its book in the tree at 390 and 1440 (each of the 3 tales), back returns to the origin; timed captures in `evidence/r5/`; no WebGL context leak.
- R5.11 Owner (verbatim), `evidence/owner-feedback/r5-contes-card.png` (a `/contes/` tale card: book cover « Ti Kannot é Gwo Rako », « Lire le conte », « Dans l'arbre »): « on doit avoir le même genre de transition d'ouverture lorsqu'on choisit un conte que ce qu'on fait sur la page d'accueil ». Choosing a tale on `/contes/` (the card's cover, « Lire le conte », « Dans l'arbre ») and in the home Bibliothèque tile opens with the home's growth transition: the clicked element (cover or tile) grows to full screen into the tree, which then opens that tale's book (R5.10). Same timing and easing as the home Explore opening, reduced-motion fallback as on the home. This replaces the « page transition into /arbre » wording of R5.10 for `/contes/`. AC33 evidence includes timed captures of this growth at 390 and 1440.

### Criteria triage (pilot, 2026-11-30, owner « il faudra fermer ou traiter »)

Registry criteria aligned with review-3: superseded/withdrawn AC8 (→AC8', then R4), AC13 (withdrawn R3), AC15 (R4 A1 → /en-classe/), AC18/AC19 (R4/A6), AC20/AC21 (R4) removed from the registry (kept here as history). Passed per review-3 VERIFIED: AC1 (as AC1'), AC12, AC14, AC22, AC24, AC28. Still open for review-5 and the owner's preview: AC16, AC17, AC23, AC25, AC26, AC27, AC29–AC33.

### R5 addendum 3 — proverbs in the Lexique (owner, 2026-11-30)

Owner text (verbatim, pasted):

```
SE AN LANMEN KA LAVE LOT
- traduction littérale : c'est une main qui lave l'autre
- morale : Il faut savoir s'aide rles uns les autres !

CABRIT AW FAI BEF
- traduction littérale : ton cabri fait des boeufs
- morale : les choses avancent !
```

then « la bonne expression "kabrit aw ka fè bèf" », then:

```
LANMOU A PA ZABOKA
- traduction littérale : l'amour n'est pas un avocat
- morale : le vrai amour ne meurt pas
```

Placement, owner answer (2026-11-30): « Onglet du Lexique ».

- R5.12 Add a « Proverbes » tab to `/lexique/` (same tab pattern, keyboard roving, same row design as the word list): each proverb with its literal translation and its moral. Data in one source file (easy to extend), not hard-coded in the view.
- Kréyòl spelling: proverb 2 is exactly « kabrit aw ka fè bèf » (owner's correction). Proverbs 1 and 3 keep exactly the owner's letters (« se an lanmen ka lave lot », « lanmou a pa zaboka »), sentence case, no accent added by the executor; list them in the report for the owner's KREYOL-TEXTS reading. French: only obvious typos fixed (« s'aider les uns les autres », « bœufs »); wording otherwise verbatim.
- Tab label and any new UI string in Kréyòl/French like the other tabs; new strings listed in the report.
- AC34 `/lexique/` shows the Proverbes tab at 390 and 1440 with the 3 proverbs (texts as above), tab reachable and switchable by keyboard, a11y unchanged; captures in `evidence/r5/`.
- R5.13 Owner (verbatim, 2026-11-30): « adapte le contenu à la rubrique et stocke-le dans des fichiers au bon format pour faciliter la gestion du contenu ».
  - The Lexique already has an empty `PROVERBS` list and a Proverbes slot (`src/site/lexicon.ts`); fill that slot rather than adding a parallel tab. Adapt the proverb content to the rubric: same voice and layout as the word rows (Kréyòl first, then the French literal translation, then the moral), short headings/labels in the site's Kréyòl/French pattern.
  - Move the Lexique content (words **and** proverbs) out of TypeScript into human-editable content files, e.g. `content/lexique/mots.yaml` and `content/lexique/proverbes.yaml` (YAML preferred for hand editing; JSON acceptable if a YAML loader is not justified — say which and why). Loaded at build time, typed, validated by a test (required fields, no empty value, no duplicate), and a short `content/lexique/README.md` (FR) saying how to add a word or a proverb. No runtime fetch, no new heavy dependency.
  - The spelling rules of R5.12 still apply.
- AC34 extended: content files + README + validation test present; adding an entry to the YAML and rebuilding shows it on `/lexique/` (shown in the report).

## Owner approval — go to production (2026-11-30)

Owner on the three points of R5 addendum 2 (« Dans l'arbre » rests on the card; Back from an open book reloads; reduced motion on /contes/ without growth): « 1. ok 2. ok 3. ok » — accepted as delivered.
Owner (verbatim): « il faut aller jusqu'à la livraison en prod à partir de maintenant et ainsi clean toutes les [critères] ». Covers, for this mission: Codex review-5 (last cycle), corrections in scope, push `feat/nouvel-accueil` to PR #56, Netlify preview checks, merge PR #56 into main (merge commit) = production deploy, production checks, criteria closure, cleanup (worktrees incl. the executor's base worktree, dev server tab, executor and reviewer tabs). Pilot reading: the shipped palette logo (A7) and the provisional Kréyòl strings (KREYOL-TEXTS) go to production as they are; the owner can change them afterwards.
