# Report — licence, bilingual README, quick start

Mission: contes-creole/2026-12-02-licence-readme
Verdict: PASS
Version: 42cdecd (the change; this report is the commit after it, report only)
Branch: docs/licence-readme (from main 2c38960), worktree `../contes-creole-worktrees/licence-readme`; local commits only, nothing pushed, no PR
Model: Claude Fable 5.2 (executor); checks delegated to one Sonnet subagent (see Delegations)

## Summary

The repository moves from MIT to CC BY-NC 4.0 (owner decision). `LICENSE` is a 26-line header followed by
the official legal code, byte for byte. `README.md` (English) and `README.fr.md` (French) carry the flag
switcher, a quick start, and the licence in plain words with the MIT-history note. `package.json` declares
`CC-BY-NC-4.0`. The built site is byte-identical to the build of 2c38960. AC1 to AC6 are verified.

## Diff summary (2c38960..42cdecd, 7 files)

- `LICENSE`: MIT text replaced. Header: project name, `© 2026 TiPunchLabs`, scope (whole repository),
  expected attribution (name, TiPunchLabs, link to the site or the repository), commercial use by prior
  written permission, MIT history, third parties, source of the text, a dashed rule. Then the legal code.
- `README.md`: rewritten in place. Flag switcher, site link, published tales, Quick start, Prerequisites,
  Setup, Usage, Documentation, License.
- `README.fr.md`: new, same sections and meaning in French. Kréyòl names kept as they are.
- `package.json`: `"license": "CC-BY-NC-4.0"` added (there was no `license` field).
- `art/mila-calebassier/README.md`: one sentence in « Licence and provenance » naming CC BY-NC 4.0.
- `.pre-commit-config.yaml`: `end-of-file-fixer` now excludes `LICENSE` (see Deviations).
- `docs/missions/2026-12-02-licence-readme/mission.md`: copied from the main checkout, where it is untracked.

## Verification

| AC  | Status   | Evidence                                                                                                                                                                                                                                                                                                 |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1 | VERIFIED | `git show HEAD:LICENSE \| tail -n +27 \| cmp - legalcode.txt` → exit 0, on the committed blob, against two separate downloads of `https://creativecommons.org/licenses/by-nc/4.0/legalcode.txt` (both sha256 `41003d4a74749c0220e33dd415042164b5a1093ed401f36277234f772d22d3d0`, 408 lines, 19347 bytes) |
| AC2 | VERIFIED | `package.json:6: "license": "CC-BY-NC-4.0"`. `git grep -n -w MIT -- . ':!pnpm-lock.yaml' ':!design'`: no hit claims MIT for the project (classified below)                                                                                                                                               |
| AC3 | VERIFIED | Both files exist with the two switcher lines of the mission, the same nine blocks in the same order, and the MIT-history paragraph in each. Review of meaning: mine, to be confirmed by the reviewer                                                                                                     |
| AC4 | VERIFIED | Fresh `git clone` of the branch into the scratch directory: `pnpm install` exit 0 (lockfile untouched), `pnpm dev` printed `Local: http://localhost:5173/`, `curl` 200 on `/` and on `/arbre/`, title `Pyébwa a Konesans — Kont Gwadloup`; server stopped, port closed                                   |
| AC5 | VERIFIED | `pnpm build` exit 0; `diff -r <dist of 2c38960> dist` → no output, exit 0. `pnpm format:check`, `pnpm lint --max-warnings=0`, `pnpm typecheck` exit 0; `pnpm test` 60 files, 542 tests passed. The pre-commit hooks passed on the commit (no `--no-verify`)                                              |
| AC6 | VERIFIED | this file                                                                                                                                                                                                                                                                                                |

Remaining « MIT » mentions, classified:

- History note, intended (mission item 3): `LICENSE:18`, `README.md:75`, `README.fr.md:79-80`.
- Third-party notice, must stay: `src/books/mila/world/underwater.ts:9` (MIT notice of Abyssal Garden,
  whose shader ideas were adapted) and `src/books/mila/world/scene.ts:654` (comment pointing to it).
- Records of past missions, not edited: `docs/missions/2026-11-17-mila-underwater/*` (the same upstream),
  this mission's `mission.md`, and three binary evidence files of `2026-11-29-nouvel-accueil` (chance bytes).

Other rights statements: a grep for « droits réservés », « rights reserved », « © », « copyright »,
« open source », « creative commons », « domaine public » in `src/`, the HTML entry pages, `public/`,
`content/`, `doc/`, `netlify.toml` and `vite.config.ts` finds only the third-party notice in
`underwater.ts` (and chance bytes in images). The site states no licence and nothing contradicts the new
one. The three tales the READMEs name are the `ready: true` books, which is what the tree shows
(`treeSlots` in `src/tree/slots.ts`).

Links checked (HTTP 200): the deed, `deed.fr`, `https://contes-creoles.tipunchlabs.fr/`,
`https://xgueret.tipunchlabs.fr/`.

## Choices made

- Contact for commercial permission: the contact form the site already publishes
  (`CONTACT_URL` in `src/site/links.ts`, `https://xgueret.tipunchlabs.fr/#tp-contact`). No email invented.
- Attribution links: the site (`homepageUrl` of the GitHub repository) and the repository. `gh repo view`
  reports the repository as PUBLIC (the project's CLAUDE.md still says private).
- Nothing under `src/`, no HTML entry page and no site metadata was touched: the site carried no licence
  mention, and adding one would change what the site displays.
- Fonts (SIL OFL), npm dependencies and the adapted shader keep their own licences: one line in each
  README and in the `LICENSE` header.

## Deviations and observations

- `.pre-commit-config.yaml`: the official text ends with a blank line, which `end-of-file-fixer` would
  remove and so break AC1. The hook now skips `LICENSE` only. Not listed in the mission; needed by it.
- `mission.md` in the branch was passed through Prettier (table alignment only, 8 lines) so that
  `pnpm format:check` passes in CI. The untracked original in the main checkout is unchanged, and will
  block the fast-forward of main at delivery unless it is moved aside first.
- README content beyond a translation: the old README said « First tale » and « the port … is in
  progress », both out of date. The intro now names the three published tales and the site URL, and
  « Project status » became « Documentation » (two links, one line on `design/`). Say so if the old
  wording should come back.
- `pre-commit` is listed as a prerequisite for contributors only; the quick start does not need it.
- `docs/missions/2026-11-23-mila-calebassier/asset-register.md` still says « Licence: the project's own
  (private repository) »: a past mission record, left as it is; it stays true by reference.
- The dev server listened on the IPv6 loopback; `http://localhost:5173/` answered. If port 5173 is busy
  Vite takes the next one: both READMEs say so.
- No legal advice was given beyond applying the chosen licence. One fact for the owner: CC BY-NC covers
  code too but is not a software licence in the usual sense (Creative Commons advises against it for
  software); the owner's decision « partout » was applied as given.

## Delegations

- Sonnet subagent, one run: fresh-clone quick start (AC4), second download and `cmp` of the legal code
  (AC1), build and `dist` diff, format/lint/typecheck/tests (AC5), the MIT grep (AC2). All six checks
  passed; it wrote only in the scratch directory.
- Done by the executor: worktree, the baseline build of 2c38960, the texts, the commit.

## Next action

Pilot's check and Codex review of 42cdecd, then the go for delivery (push, PR, merge commit, fast-forward
of main, worktree to the trash). No decision is blocking.
