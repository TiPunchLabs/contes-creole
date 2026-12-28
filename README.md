# Pyébwa a Konesans — Kont Gwadloup

🇬🇧 **English** | 🇫🇷 [Français](README.fr.md)

A small house of illustrated tales inspired by French Caribbean culture, to read online. Pick a book in the library:
its cover turns, and the tale opens in its own animated world, page by page, in Kréyòl, French,
English or Spanish.

Online: <https://contes-creoles.tipunchlabs.fr/>

Tales published so far: **Ti Kannot é Gwo Rako** (a little bird, a greedy crab and a river running
dry), **Mila et le lambi qui avait perdu son chant**, **Mila et le calebassier magique**,
**Mila et le cantique oublié** and **La marchande mystérieuse**.

## Quick start

With Node.js ≥ 22.12 and pnpm ≥ 10 installed:

```bash
git clone https://github.com/TiPunchLabs/contes-creole.git
cd contes-creole
pnpm install
pnpm dev
```

Then open <http://localhost:5173/>: the home page, with the library at `/contes/`. If port 5173 is
taken, Vite picks the next free one and prints the address. The tales' worlds are drawn with WebGL;
without it a tale is still read, over its opening picture.

## Prerequisites

- Node.js ≥ 22.12
- pnpm ≥ 10
- A WebGL-capable browser
- [pre-commit](https://pre-commit.com/), to contribute

## Setup

```bash
pnpm install
pre-commit install   # git hooks, for contributors
```

## Usage

```bash
pnpm dev          # dev server on http://localhost:5173
pnpm build        # type-check + production build into dist/
pnpm preview      # serve the production build
pnpm test         # vitest
pnpm lint         # eslint
pnpm format       # prettier
```

## Documentation

- [`doc/architecture.md`](doc/architecture.md): how the site, the reader and the books fit together.
- [`doc/development.md`](doc/development.md): tooling, tests, quality checks.

The first design reference, a Claude Design mockup, is kept in `design/` and is never edited.

## License

[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) (Creative Commons
Attribution-NonCommercial 4.0 International) for the whole repository: tales, illustrations, 3D
assets, code and documentation. The full text is in [LICENSE](LICENSE).

In plain words:

- **Non-commercial use is free.** You may read, copy, share and adapt the project, provided you
  credit it: « Pyébwa a Konesans — Kont Gwadloup », by TiPunchLabs, with a link to
  <https://contes-creoles.tipunchlabs.fr/> or to this repository, the name of the licence, and a
  note of the changes you made.
- **Commercial use requires prior written permission.** Ask through the
  [contact form](https://contes-creoles.tipunchlabs.fr/contact/).

Versions published before this change were under the MIT License and remain so: an MIT grant
cannot be withdrawn retroactively. CC BY-NC 4.0 applies from the commit that introduced it onwards.

Third-party material (npm dependencies, fonts, code adapted from other projects) keeps its own
licence, stated where it is used.
