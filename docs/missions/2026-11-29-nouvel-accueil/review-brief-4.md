# Review brief 4 — contes-creole/2026-11-29-nouvel-accueil (review 4 of max 5)

Same rules as review-brief-3.md. Write ONLY /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil/docs/missions/2026-11-29-nouvel-accueil/review-4.md.

- Version **bc2b9f8** (report commit 123eef3 on top). Previous: bbd3bd4 (review-3.md, CHANGES_REQUESTED
  F3 major, F4 minor). Correction diff: `git -C /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil diff bbd3bd4 bc2b9f8 -- . ':!docs'`.
- Read review-3.md, correction-brief-2.md, report.md « Review-3 corrections ».
- Check: F3 (dispose terminal; both reproduced cases fixed in the app, not the tests; no regression
  in open/leave/immersive paths; the home grow/shrink and tale-card paths); F4 (build output no
  longer contains the character renders; files kept outside the published folder; no broken
  reference); any regression from these two commits. Rerun typecheck, lint, format:check, test,
  build (to /tmp). Keep the review-3 reservations if still true.
- Verdict PASS / PASS_WITH_RESERVATIONS / CHANGES_REQUESTED; findings F<k> [blocker|major|minor]
  file:line — problem — expected fix; AC table limited to AC2 and the criteria these commits touch.
