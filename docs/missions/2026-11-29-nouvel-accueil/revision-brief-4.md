# Revision R4 brief — nouvel-accueil (pilot → exec-accueil)

Read first: `mission.md` § « Revision R4 » (owner's words and answer, the pilot's reading of the
mockup, R4.1–R4.4, assumptions A1–A3, AC22–AC25) and the mockup
`evidence/owner-feedback/r4-maquette-pages.png`. Base: `b11b429`, branch `feat/nouvel-accueil`.
R3 corrected was not reviewed; its section-page work (Lapen/Zanba renders, landscape) is material you
can reuse where it fits the mockup's family.

## Order of work

1. Font + tokens + nav (R4.4, nav of the mockup, footer with « À propos »). Commit.
2. Home per the mockup (R4.1, R4.2, A2): hero type + arrow, framed scene with the R1/R2 mechanics
   (reuse, do not fork the scene module), the two tiles, the classes band. Commit.
3. `/en-classe` (A1) and the 301; `/contes`, `/lexique`, `/a-propos` in the same family (R4.3). Commit.
4. Verify AC22–AC25 plus the criteria still in force (AC1', AC2–AC11, AC13, AC16–AC19). Captures
   1440/768/390 under `evidence/r4/`, one capture of the home beside the mockup.

If the mockup cannot be followed on a point without changing the 3D tree, keep the tree and say so.

## Rules

Browser hygiene and model economy as in `mission.md` (GPU-backed headed Chrome for any 3D timing,
bounded and niced runs, stop your browsers/servers). Local commits only, no push. Do not touch the
base worktree or the `r3-misread` stash. Tale content and Creole spelling unchanged.

## Deliverable

`report.md`: a « Revision R4 » section at the top with `Verdict:` and `Version:` (last code SHA), what
changed per requirement, assumptions as applied, AC table with evidence, deviations, delegations.
Then stop.
