# Review brief 1 — contes-creole/2026-11-29-nouvel-accueil (max 3 reviews)

You are the independent reviewer (Codex). Rules: /home/xgueret/Workspace/01-projets/tipunchlabs/agent-workflow/AGENTS.md (format rule 3; scratch under
/tmp/codex-review/). Be adversarial. Write ONLY /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil/docs/missions/2026-11-29-nouvel-accueil/review-1.md. Do not write in the worktree
otherwise (build with `--outDir /tmp/codex-review/accueil/dist` or in a scratch clone).

- Worktree: /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil, branch feat/nouvel-accueil, base cbae7f5. Version **815e59d** (82afdba = report +
  evidence on top). Diff: `git -C /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil diff cbae7f5 815e59d`.
- Read: /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil/docs/missions/2026-11-29-nouvel-accueil/mission.md (AC1–AC12, limits), /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil/docs/missions/2026-11-29-nouvel-accueil/spec.md (owner spec, French, authoritative for
  behaviour), /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil/docs/missions/2026-11-29-nouvel-accueil/design-ref/ (piste A mockups: Main, A-Arbre, A-Contes, A-Mobile), /home/xgueret/Workspace/01-projets/tipunchlabs/contes-creole-worktrees/nouvel-accueil/docs/missions/2026-11-29-nouvel-accueil/report.md
  (claims, not proof) and evidence/ (results.json, lighthouse, compare boards).
- Check: AC1 (no Three.js/model on `/`: inspect the build chunk graph yourself); AC2 the tree's
  behaviour unchanged (diff of src/tree, src/app: open(bookId, lang), askedSlot, pagehide dispose,
  bfcache reload, wheel hand-off from the bar) — any regression risk; AC3 routing choice (multi-page
  + Netlify 301 to trailing slash: is the reasoning sound for /arbre?conte=… and reload? vite plugin,
  appType mpa); AC4 one config entry per section (sections.ts + build entries + the extra
  <route>/index.html: is « one entry » honestly met?); AC5 single tale source (registry/treeSlots);
  AC6 global language stored + html lang; AC7 depth effect guards; AC9 a11y in code (focus, roles,
  aria-current, aria-expanded, keyboard); ESLint universe isolation respected; no Creole spelling of
  existing content changed (diff src/books/*/story and existing Kréyòl strings); new dependency
  @fontsource/figtree; tests meaningful. Run pnpm typecheck, lint, test, and a build to /tmp if
  possible offline. Do not run browsers on the 3D scene (no GPU in your sandbox): headless checks of
  the 3D page are not required.
- Verdict PASS / PASS_WITH_RESERVATIONS / CHANGES_REQUESTED; findings F<k> [blocker|major|minor]
  file:line — problem — expected fix; AC table.
