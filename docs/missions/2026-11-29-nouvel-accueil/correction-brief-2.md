# Correction brief 2 — after review-3 (bbd3bd4)

Read `review-3.md` (findings F3, F4 and the reservations). Base: `bbd3bd4` (+ docs/report on top).

- F3 [major] `src/app/app.ts:521` — dispose during an opening must cancel it and release any late
  result (no `world.mount` after `dispose()`, nothing kept alive). Fix in the app, not in the tests;
  add regression tests for both cases Codex reproduced (dispose during the opening timers; dispose
  while a deferred load is pending), and check the home's grow/shrink and tale-card paths still pass.
- F4 [minor] unused character renders shipped: move `public/characters/` out of the published folder
  (e.g. a non-public source folder next to their generator) so the build no longer ships them. Do not
  delete them: whether to remove them is the owner's decision. Check the build output.
- Rerun typecheck, lint, format:check, test, build. Local commits only.

Deliverable: `report.md` — a short « Review-3 corrections » section at the top with `Version:` (new
code SHA), per finding: change, test, evidence. Then stop.
