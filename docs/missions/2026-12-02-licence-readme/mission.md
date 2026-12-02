# Mission: non-commercial licence, bilingual README and quick start

- Mission id: `contes-creole/2026-12-02-licence-readme`; folder `docs/missions/2026-12-02-licence-readme/` (this repo).
- Pilot `pilotage` (agent-workflow, terminal t2). Executor: separate Claude Code session. Reviewer: Codex. Cap: 2 correction cycles (max 3 reviews).
- Owner request, verbatim, 2026-12-02: « il faut une licence moins permissive je veux une licence ouverte tous projets commerciaux doit me demander l'autorisation, pour tout autre utilisation faire référence au projet — il faut un readme en français et en anglais — ajouter un quick start aussi ».

## Decisions (owner, 2026-12-02)

- LICENCE: « CC BY-NC 4.0 partout » — one licence for the whole repository (tales, illustrations, 3D assets, code).
- SHIP: « Oui, jusqu'à la fusion » — after the pilot's check and a Codex PASS/PASS_WITH_RESERVATIONS: push the branch, open the PR, merge it (merge commit, delete branch), fast-forward the main checkout, remove the worktree with `trash` + prune. No preview gate: the displayed site does not change (if any change touches what the site displays, stop and tell the pilot).

## Expected result

1. `LICENSE`: the full, unmodified legal code of Creative Commons Attribution-NonCommercial 4.0 International (official text from creativecommons.org: `https://creativecommons.org/licenses/by-nc/4.0/legalcode.txt`), preceded by a short header: copyright `© 2026 TiPunchLabs`, the work covered (whole repository), the attribution expected (project name « Pyébwa a Konesans — Kont Gwadloup », TiPunchLabs, link to the repository/site), and « commercial use requires prior written permission: contact … » (use the contact already published by the project or the repository's GitHub owner; if none exists, put a placeholder line and ask the pilot via BLOCKED, do not invent an email).
2. `package.json` `license` → `CC-BY-NC-4.0` (SPDX). Any other licence mention in the repo (README, docs, site metadata, `art/*/README.md` « Licence and provenance ») made consistent; third-party dependencies keep their own licences (say so in one line).
3. State in the READMEs that versions published before this change were under MIT and remain so (an MIT grant cannot be withdrawn retroactively); the new licence applies from this commit on.
4. Bilingual README following the TiPunchLabs pair convention: `README.md` (English) and `README.fr.md` (French), each with the flag switcher right under the H1 (`🇬🇧 **English** | 🇫🇷 [Français](README.fr.md)` / `🇬🇧 [English](README.md) | 🇫🇷 **Français**`). Same content and meaning in both; keep the Kréyòl names as they are.
5. A « Quick start » / « Démarrage rapide » section near the top of both READMEs: the shortest path from clone to the site running locally (clone, `pnpm install`, `pnpm dev`, URL), verified by actually running it in a fresh worktree; then the existing Setup/Usage detail.
6. Licence section of both READMEs: CC BY-NC 4.0 in plain words (free non-commercial use with attribution to the project; commercial use only with permission), link to the deed and to `LICENSE`.

## Acceptance criteria

| AC  | Criterion                                                                                                                                          | Verification |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| AC1 | `LICENSE` = header + official CC BY-NC 4.0 legal code, byte-identical to the official text (diff against the downloaded file)                      | diff output  |
| AC2 | `package.json` license `CC-BY-NC-4.0`; no remaining « MIT » claim for the project (grep, excluding node_modules, lockfile and third-party notices) | grep output  |
| AC3 | README.md + README.fr.md exist, flag switchers, same sections and meaning, MIT-history note                                                        | review       |
| AC4 | Quick start works as written in a fresh clone/worktree (`pnpm install`, `pnpm dev` answers on the stated URL)                                      | command log  |
| AC5 | Site output unchanged (`pnpm build` OK; `dist` diff limited to nothing or a licence string, explained); pre-commit / `pnpm lint` pass              | outputs      |
| AC6 | report.md in this folder: `Verdict:`, `Version:` = head SHA, diff summary, model and delegations                                                   | file         |

## Limits

- Worktree `../contes-creole-worktrees/licence-readme` (or the project's worktree convention from its CLAUDE.md), branch `docs/licence-readme` from `main` `2c38960`. Respect the project's own CLAUDE.md rules.
- No legal advice beyond applying the chosen licence; no edit of the CC legal text.
- Model economy: mechanical checks (download/diff, grep, install/dev run) to a Sonnet/Haiku subagent; list delegations.
- Signal: when report.md is final `hc send t2 "REPORT READY contes-creole/2026-12-02-licence-readme report.md Verdict=<v> Version=<sha>"`; on a blocking question `hc send t2 "BLOCKED contes-creole/2026-12-02-licence-readme <one line>"`. Delivery (push/PR/merge) only when the pilot says go.
