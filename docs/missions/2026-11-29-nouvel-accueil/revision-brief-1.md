# Revision R1 brief — nouvel-accueil (pilot → exec-accueil)

Read first: `mission.md` § « Revision R1 » (owner feedback, decisions, AC1'/AC8'/AC10'/AC13), the
owner screenshot `evidence/owner-feedback/2026-11-29-preview-hero.png`, `spec.md` § « Sites
d'inspiration ». Base: `7c74ead` (+ docs commits up to `5b52933`), branch `feat/nouvel-accueil`.

## What the owner said

The hero's right zone (where the drawn tree is) must hold the real tree animation; choosing to go to
the tree brings that animation to the foreground. All pages must share one coherent design. The
mockups were an orientation, not a template, and the inspiration sites' elements are not visible.

## Work

1. Hero 3D (AC1', AC13)
   - Keep the SVG hero as first paint. After `load` + `requestIdleCallback`, and only on a
     fine-pointer, non-reduced-motion, wide viewport, dynamically import the existing scene and mount
     it in the hero's tree zone: auto-rotate, no scroll/drag capture on the home, cards not
     clickable there (or clicking a card = go to `/arbre?conte=<id>`), cross-fade from SVG tree.
   - « Explorer l'arbre en 3D »: grow the same live canvas to full screen (CSS transition or View
     Transitions API), `history.pushState('/arbre')`, enable the full `/arbre` interactions and bar.
     Back → shrink to the hero. Direct access to `/arbre` keeps today's behaviour (AC2).
   - Reuse the scene module; do not fork it. One WebGL context at a time; dispose on real leave.
   - If the scene's camera/composition cannot frame well in the hero zone, adjust only camera
     framing for the hero mode, not the scene content.
2. Coherent design (AC8')
   - Open cmem.ai and depi.security in a headed browser (captures at reduced size into
     `evidence/inspiration/`) and apply the recipe in the spec: layered landscape with light depth and
     a « descent » into the décor between sections, left/right foreground plants framing the hero,
     homogeneous cards, sober nav with one primary action, column footer. No SaaS tone.
   - Same tokens, type scale, landscape frames and card style on `/contes`, `/lexique`,
     `/a-propos` and the `/arbre` bar. You may depart from the mockups where it improves coherence;
     say where in `report.md`.
3. Verify: AC1', AC8', AC10', AC13 plus the unchanged AC (AC2–AC7, AC9, AC11). Browser hygiene and
   model economy as in `mission.md`.

## Deliverable

Local commits on `feat/nouvel-accueil`; `report.md` updated with a « Revision R1 » section:
`Verdict:` and `Version:` (new code SHA), what changed, inspiration table (element → where), AC
table with evidence, captures 1440/390 of every route under `evidence/r1/`, deviations,
delegations. Do not push: push to PR #56 comes after the Codex review and the pilot's go. Then stop
and wait for the pilot.
