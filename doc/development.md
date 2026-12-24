# Development

## Prerequisites

| Tool       | Version                      |
| ---------- | ---------------------------- |
| Node.js    | ≥ 22.12 (Vite 8 requirement) |
| pnpm       | ≥ 10                         |
| pre-commit | any recent                   |

## Setup

```bash
pnpm install
pre-commit install
```

## Running locally

```bash
pnpm dev        # http://localhost:5173 (home), /contes/, /lire/?conte=mila&lire=fr …, HMR
pnpm build      # tsc -b && vite build → dist/
pnpm preview    # serve dist/
```

The original mockup can still be opened directly: `xdg-open design/mockup-v13-standalone.html`
(it needs network access — its runtime pulls React and Babel from unpkg).

## Code quality

```bash
pnpm lint           # eslint
pnpm typecheck      # tsc --noEmit
pnpm format:check   # prettier
pre-commit run -a   # everything, as in the git hook
```

## Testing

```bash
pnpm test           # vitest run
pnpm test:watch
```

Tests are co-located (`*.test.ts`). `src/books/books.test.ts` and `src/books/v13-conversion.test.ts`
guard the book manifests and the tale content; `src/isolation.test.ts` guards the universe import rules.

Visual and accessibility checks run by hand on a local GPU, never in CI: see
`qa/README.md`.

## Conventions

- Conventional Commits, GitHub Flow (`feat/…`, `fix/…` branches + PR to `main`).
- Tale text is authored content: keep it byte-identical when moving it around.

## Adding a section

Add one entry to `SECTIONS` in `src/site/sections.ts` (route, icon, texts in every language):
that is all. The menu or the footer lists it, and the section gets a working page
at its route in `pnpm dev`, `pnpm preview` and the production build: the `section-pages` plugin in
`vite.config.ts` serves and emits the shared page `src/site/section.html` (the « bientôt » page on
the section template, titled from the entry) for every section that has no `<route>/index.html` of
its own. `src/site/build.test.mjs` builds the site with a demo entry to guard it.

When the section gets real content, give it its own `<route>/index.html` and entry script (as
`contes/index.html` and `src/site/pages/library.entry.ts`); the plugin then builds that file
instead. Kréyòl texts follow `docs/kreyol/AGENT_RULES.md`.

## Adding a tale

Add `src/books/<id>/` with `book.ts` (`ready: true`, the next `order`), `story/gcf.md`,
`story/fr.md`, `story/en.md` and `story/es.md`, the card's `titles` and `themes`, a `world/`, and `cover.ts` (`CoverDesign`): the home, the library, the tale's page, the
sitemap and the former links follow. Without a cover it gets a plain one with its title. Draw the
cover without lettering (4:5, 360 and 720 px wide) and take its opening pictures with
`ONLY=<id> node qa/openings.mjs`.

## Language notes

A book may ship `src/books/<id>/langue/fr.md`, shown in the "Lang kréyòl" panel (burger, top right).
No tale ships one today: the owner's rule TKP-EDU keeps explanations out of the tales, so Ti
Kannot's notes moved to `docs/explanations/ti-kannot/langue/fr.md`, kept for a future explanatory
page and still checked against the tale by `books.test.ts`. The format:

```markdown
---
lang: fr
title: Lang kréyòl
---

## « té ka » : ce qui durait {#te-ka}

Short takeaway, visible to everyone.

> Bonmaten, larivyè-la **té ka** chanté. {ye-krik}
> Le matin, la rivière chantait.

### Pou alé pli lwen

Optional detail, collapsed.
```

An example is two `>` lines: the Kréyòl sentence ending with the `{page-id}` it comes from, then its
translation. `pnpm test` fails if the sentence is not found verbatim on that page of `story/gcf.md`.
Notes carry no `draft` marker (owner decision 2026-11-25: Kréyòl is published without one, the owner
corrects it over time). The front matter still accepts `draft: true`, which shows a badge in the panel.

## Troubleshooting

| Symptom                          | Cause / fix                                                                   |
| -------------------------------- | ----------------------------------------------------------------------------- |
| A tale over a still picture      | WebGL disabled or a world file missing: see the console, `chrome://gpu`       |
| `typescript-eslint` peer warning | TypeScript bumped to 7.x — stay on `~6.0` until typescript-eslint supports it |
| Build warns chunk > 500 kB       | Three.js; expected until code-splitting per tale world                        |
