# Review brief 1 — contes-creole licence-readme (pilotage → Codex)

- Mission `contes-creole/2026-12-02-licence-readme`; folder `docs/missions/2026-12-02-licence-readme/` in the worktree `/home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/licence-readme`.
- Read first (lean): `mission.md`, `report.md` (same folder).
- Version under review: change commit `42cdecd` (branch head `0928825` adds only the report). Diff: `git diff 2c38960 0928825`.
- Cycle 1 of 3. Output: `review-1.md` in the mission folder only (untracked is fine). No network except none needed: the report saved the official legal code checksum (sha256 41003d4a…); compare the committed LICENSE body against it with `tail -n +27 LICENSE | sha256sum`.

## Focus

1. LICENSE: body byte-identical to the official CC BY-NC 4.0 legal code; header accurate (scope, attribution, commercial permission contact, MIT history, third parties) and not contradicting the legal code; `end-of-file-fixer` exclusion limited to LICENSE.
2. package.json `CC-BY-NC-4.0`; no remaining MIT claim for the project (third-party MIT notice in `src/books/mila/world/underwater.ts` must stay).
3. README.md / README.fr.md: flag switchers, same sections and meaning, MIT-history note, licence in plain words, quick start correct and minimal; the content updates beyond translation (published tales, « Documentation » section) are accurate against the repo.
4. Nothing under `src/` or site output changed (report: `dist` identical to 2c38960).

## Required header

```
VERDICT: PASS | PASS_WITH_RESERVATIONS | CHANGES_REQUESTED
Version: 0928825525d207dfb72e9c38c4e0faf78969cf17
Reviewer: codex
```

Then findings `F<k> [blocker|major|minor] file:line — problem — expected fix`, AC1–AC6 table, reservations.

When `review-1.md` is final, signal the pilot with this single plain command: `/home/xgueret/.local/libexec/agent-workflow/aw-review-signal contes-creole/2026-12-02-licence-readme review-1.md <VERDICT>`.
