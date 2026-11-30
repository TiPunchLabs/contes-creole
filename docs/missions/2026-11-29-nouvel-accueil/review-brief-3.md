# Review brief 3 — contes-creole/2026-11-29-nouvel-accueil (review 3 of max 5, covers owner revisions R1–R4)

Same rules as review-brief-1.md (AGENTS.md format rule 3, scratch under /tmp/codex-review/, write ONLY
/home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil/docs/missions/2026-11-29-nouvel-accueil/review-3.md, no write in the worktree, no 3D/WebGL performance run; headless functional checks
and screenshots allowed, bounded, niced, stopped afterwards).

- Version **bbd3bd4** (docs a08f3c0 and report a427d1e on top). Previous reviewed version 7c74ead
  (review-2.md PASS_WITH_RESERVATIONS). Diff: `git -C /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil diff 7c74ead bbd3bd4 -- . ':!docs'`.
- Read: mission.md sections « Revision R1 », « Revision R2 », « Consolidated acceptance criteria »,
  « Revision R3 corrected » (R3'.2 renders only; its home parts are superseded), « Revision R4 » and
  its three addenda (R4.1–R4.11, A1–A6, AC22–AC28; AC20/AC21 superseded); report.md « Revision R4 »
  section (the R1–R3 sections only as needed); mockups evidence/owner-feedback/r4-maquette-*.png and
  evidence/r4/compare/*.jpg.
- Check, in this order:
  1. Correctness/regressions: the framed scene (still → deferred live → grow to /arbre/ and back,
     tale cards through the same path, one WebGL context, dispose), /arbre/ direct access unchanged
     except no climb bar (climb by wheel/keys/swipe still works), /en-classe/ + redirects
     (public/_redirects or netlify.toml) from the old classes URL, search fields and Mots/Proverbes
     tabs (keyboard, empty states), language switch, HTML escaping.
  2. Motion (R4.5/R4.6): prefers-reduced-motion honoured, no scroll-jacking, no layout shift, all
     widths (no desktop-only branch), view transitions degrade cleanly.
  3. Nothing lost from the home (AC25 list), accessibility (focus visible, contrast numbers, labels),
     Lighthouse evidence plausibility, licence of the self-hosted font, no unused heavy assets shipped
     in the build (public/characters/ is unused per the report: say if it ships).
  4. The whole deliverable against the criteria in force; rerun typecheck, lint, format:check, test,
     build (to /tmp).
- Mockup fidelity is the owner's call: note only clear omissions of a mockup block.
- Verdict PASS / PASS_WITH_RESERVATIONS / CHANGES_REQUESTED; findings F<k> [blocker|major|minor]
  file:line — problem — expected fix; AC table with the evidence you checked.
