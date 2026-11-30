# Revision R2 brief — nouvel-accueil (pilot → exec-accueil)

Read first: `mission.md` § « Revision R2 » (owner's words, the pilot's assumption about the missing
Image #2, requirements R2.1–R2.6, criteria AC14–AC17), and the three screenshots in
`evidence/owner-feedback/r2-*.png`. Base: `c318d0c` (R1, local), branch `feat/nouvel-accueil`.

## Order of work

1. R2.1 + R2.2 (removals: tree intro block, invitation slot and every reference) — small, commit.
2. R2.3 (classes page → home section, 301, links) — commit.
3. R2.6 (ring rotation on every size) — reuse `ringCam`/`ringStop`; drop the phone-only branch rather
   than forking it; keep the shelf and the keyboard path. Commit.
4. R2.4 + R2.5 (still render of the scene as the home background, cross-fade to the live canvas at
   the same camera, no SVG décor left) — produce the still from the real scene in a GPU-backed
   headed Chrome (renderer recorded), one bounded run; keep the generator script in the repo so the
   still can be regenerated. Commit.
5. Verify AC2–AC17 that apply (AC1', AC10', AC13 from R1 still hold). Timed captures for AC16;
   widths 390/768/1024/1440 for AC17.

If the missing Image #2 turns out to make the assumption doubtful (e.g. something else on the tree
page clearly duplicates the home), stop after step 1 and say so in one line; do not guess further.

## Rules

Browser hygiene and model economy as in `mission.md`. Local commits only, no push. Do not remove the
base worktree. Tale content and Creole spelling unchanged.

## Deliverable

`report.md`: a « Revision R2 » section with `Verdict:` and `Version:` (last code SHA), what changed
per requirement, AC table with evidence under `evidence/r2/`, deviations, delegations. Then stop.
