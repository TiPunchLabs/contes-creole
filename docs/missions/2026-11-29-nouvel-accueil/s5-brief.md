# S5 brief — push and draft PR (pilot go 2026-11-29, after review-2 PASS_WITH_RESERVATIONS)

1. Check the remote uses `git@github-xgueret:TiPunchLabs/contes-creole.git` (`ssh -T git@github-xgueret`
   → Hi xgueret). Push `feat/nouvel-accueil` (set upstream to origin/feat/nouvel-accueil, not main).
2. Open a DRAFT PR to main (`gh pr create --draft`): description = S1 constat + choices + answers to
   the spec's open questions + AC table + known limits (async opening on leave, bfcache proven by
   unit tests only, qa/m1 and qa/tree pre-existing failures) + Kréyòl/placeholder tables (or a link
   to report.md) + review history. Before/after captures: link the committed evidence images
   (`before/`, `after/`, `compare/`) via their GitHub URLs on the branch. End the body with:
   🤖 Generated with [Claude Code](https://claude.com/claude-code)
3. Find the Netlify deploy preview of the PR (check status / bot comment; wait for it, bounded). Put
   its URL in the PR description. If there is no preview, say so and stop there.
4. On the preview: direct access and reload of /arbre, /arbre/?conte=<id>, /contes, /lexique,
   /a-propos (curl status + final URL), and one Lighthouse mobile run on `/` (performance and
   accessibility). Record in evidence/preview/ and update AC3/AC10 in report.md; commit and push
   that report update.
Do not merge, do not mark the PR ready, do not touch main. Then stop.
