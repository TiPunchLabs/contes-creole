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
