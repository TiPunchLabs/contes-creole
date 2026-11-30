# Correction brief 1 — review-1 (CHANGES_REQUESTED) on 815e59d

Read review-1.md. In the worktree, smallest change, small commits:
- F1 [major] AC4: adding an entry to `SECTIONS` alone must give a working section in dev, preview
  and production build. Generate the ordinary section page from the shared template/config (e.g. a
  small Vite plugin emitting `<route>/index.html` from one template, or one shared entry served for
  every section route) — no hand-made HTML per section. Keep `/` and `/arbre/` as they are. Add a
  test that builds with a temporary demo section (or an equivalent check of the build input) and
  update doc/development.md.
- F2 [major] AC6: on `pageshow` with `persisted: true`, site pages re-read the stored language and
  update `<html lang>`, labels and subscribers. Regression test for: home in French → /contes/ →
  choose Kréyòl → Back (bfcache restore) → home in Kréyòl. Extend qa/site.mjs with that Back
  sequence if cheap.
- Address review reservations only if trivial; list the others in report.md.
Rerun format:check, lint, typecheck, test, build, qa/site.mjs. Update report.md (Version = new code
SHA, finding statuses), commit, then stop. Still no push.
