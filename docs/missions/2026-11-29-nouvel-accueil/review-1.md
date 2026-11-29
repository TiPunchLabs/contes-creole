VERDICT: CHANGES_REQUESTED
Version: 815e59d210d4e43bbe112fd0cd66e67cd820f6e4

## Findings

- F1 [major] `vite.config.ts:42` — AC4 is not met by an actual configuration-only addition. Adding a valid `/demo/` section to `SECTIONS` makes the production build fail with `[UNRESOLVED_ENTRY] Cannot resolve entry module demo/index.html`. The rendering test proves that the three navigation surfaces use the configuration, but bypasses this build dependency. `doc/development.md:58` explicitly requires a second operation: manually creating another HTML entry. Generate the ordinary section HTML from the shared template/configuration, or provide an equivalent fallback entry, so adding the configuration alone produces a working section. Cover the production build with a temporary demo section, not only the rendered strings. Reproduced on the scratch copy; the original configuration builds successfully.
- F2 [major] `src/site/lang.ts:21` — AC6 fails when returning to a cached page after changing language elsewhere. Example: open `/` in French, follow `/contes/`, select Kréyòl, then go Back. If the home is restored from bfcache, its cached `current`, DOM labels and `<html lang="fr">` survive, although storage now contains `gcf`. Site pages have no `pageshow`/storage synchronization; the reload handler in `src/main.ts` applies only to the tree entry. Re-read the preference on persisted `pageshow` and update the document and existing subscribers without clearing them. Add a regression for this navigation sequence. A scratch-only happy-dom reproduction mounted the real home, changed the shared storage to `gcf`, dispatched `pageshow` with `persisted: true`, and failed: expected document language `gcf`, received `fr` (27 existing site tests still passed). This verifies the missing lifecycle handling, not an actual browser bfcache round trip. Browser restoration preserves page state and needs explicit stale-state refresh; see [Chrome's bfcache guidance](https://web.dev/articles/bfcache#update_stale_or_sensitive_data_after_bfcache_restore). The supplied QA language check uses `goto(SITE)` rather than Back after the language change, so it misses this case.

## Acceptance criteria

`NOT_VERIFIED` below also identifies known failures explicitly; it must not be read as merely missing evidence.

| AC | Status | Proof on the reviewed version |
| --- | --- | --- |
| AC1 | VERIFIED | Independently built with a manifest and traversed `index.html`'s static imports: main, registry, layout, 500-italic, site, tales. Neither tree entry nor Three.js chunk (`_dispose-BY9rl2r0.js`) is reachable statically; no WebGL renderer code or model assets in that closure. Registry world/story imports remain dynamic. Home HTML preloads only these site chunks. Supplied `evidence/site/results.json` records the home network; not recaptured here. |
| AC2 | NOT_VERIFIED | Diff reviewed: scene/overlay implementation is unchanged; additions are `askedSlot`, explicit `open(bookId, lang)`, bar and page lifecycle hooks. Original 507 tests pass, including explicit opening/locked IDs and slot selection. Wheel forwarding preserves the original event's deltas and the tree's listener; disposal reaches `stage.dispose()` and its RAF cancellation/context release. Supplied GPU QA records wheel/bar, book round trip and release, but no fresh 3D browser run was performed, as instructed. See lifecycle reservation below. |
| AC3 | NOT_VERIFIED | All six HTML entries emitted. Independently invoked the actual preview middleware: five slash redirects preserve `?conte=mila&lire=fr`; three other paths pass through. MPA architecture is appropriate: there is no client routing requiring an SPA rewrite. Netlify's default Pretty URLs and query forwarding support the stated reasoning ([official routing documentation](https://docs.netlify.com/manage/routing/redirects/redirect-options/)); actual site settings/branch preview remain unchecked. Local preview could not bind its socket (exact error below). |
| AC4 | NOT_VERIFIED | **Fails F1.** Rendering surfaces correctly share `SECTIONS`, but adding only an entry breaks the build. Independent demo build exited 1. |
| AC5 | VERIFIED | `src/site/tales.ts` derives the published list from `registry.books` through the same `treeSlots` used by the tree. Home and library consume `TALES`. Tests cover shared IDs/order and ready filtering. No second hand-maintained tale list was introduced. |
| AC6 | NOT_VERIFIED | **Fails F2.** Ordinary fresh-page storage, interface rendering and `html.lang` tests pass; restored site pages do not synchronize a changed preference. The tree's bilingual scene and its separate reading-language state remain as documented in the report. |
| AC7 | VERIFIED | Unit coverage checks reduced motion, hover/pointer guards and phone width; `bindParallax` checks at every move. CSS also forces transforms off and removes transition under reduced motion. Supplied emulated-media checks pass; not rerun in a browser here. |
| AC8 | NOT_VERIFIED | Inspected all four supplied comparison boards and reference HTML. Main composition/library/tree bar are recognizable. Home desktop uses four cards on one row where the rendered reference wraps; mobile changes the section heading/descriptions and retains extra lower sections. These are disclosed, but exact conformity needs owner acceptance. No fresh captures. |
| AC9 | NOT_VERIFIED | Code review confirms real anchors/buttons, decorative SVG hiding, visible focus rules, 44 px control minima, `aria-current`, menu `aria-expanded`, Escape and focus restoration. Original site tests pass. Independently parsed supplied Lighthouse JSON: accessibility 1.00 on all five audits; QA records keyboard paths/targets. Full runtime keyboard, contrast and touch coverage was not independently repeated. |
| AC10 | VERIFIED | Parsed supplied `evidence/lighthouse/home-mobile.json`: performance 1.00 and accessibility 1.00 on local preview. Home imports only Newsreader and Figtree; generated font CSS uses swap. This verifies the recorded local audit, not a fresh audit or Netlify performance. |
| AC11 | NOT_VERIFIED | Independently reran TypeScript (`--noEmit` and `-b`), ESLint, Prettier, all 59 test files/507 tests and production Vite build successfully. Existing browser QA and classes page runtime not rerun. Classes HTML is emitted, its two return links now target `/arbre/#invitation`, and its updated unit test passes. Supplied base/branch m1 logs show the same shelf-count failure; this is not evidence of a new regression. |
| AC12 | VERIFIED | Report contains new interface/section Kréyòl inventory and placeholder table; hook/about placeholders are visibly bracketed in the actual views. `git diff cbae7f5 815e59d -- src/books` is empty: existing tales and their spelling are untouched. Owner language/content approval is still pending. |

## Commands run

Unless stated otherwise, validation ran in `/tmp/codex-review/accueil/source`, populated by `git archive 815e59d` with a private copy of the installed `node_modules`. No dependency installation was needed. Scratch mutations were confined to `/tmp/codex-review/accueil/`.

- `git rev-parse HEAD` → exit 0, worktree at `82afdba4e976f57148f78188b088ae8ecef75ab4`.
- `git diff --exit-code 815e59d HEAD -- src index.html arbre contes lexique a-propos contes-des-classes package.json pnpm-lock.yaml vite.config.ts eslint.config.js` → exit 0, reviewed code matches the named version; later commit carries report/evidence.
- `git diff cbae7f5 815e59d -- src/main.ts src/app src/tree eslint.config.js src/isolation.test.ts` → exit 0, independently inspected integration changes.
- `git diff --exit-code cbae7f5 815e59d -- src/books` → exit 0, no tale/book changes.
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm exec vite build --outDir /tmp/codex-review/accueil/dist --manifest` → each exit 1 before executing the script: `ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK`, `Read-only file system (os error 30)`. Redirecting XDG data/cache into scratch then required downloading pnpm 10.23.0; typecheck launcher failed DNS resolution for registry.npmjs.org, remaining launcher attempts were stopped. Used installed binaries below.
- `./node_modules/.bin/tsc --noEmit` → exit 0.
- `./node_modules/.bin/tsc -b` → exit 0.
- `./node_modules/.bin/eslint .` → exit 0.
- `./node_modules/.bin/prettier --check .` → exit 0, all matched files formatted.
- `./node_modules/.bin/vitest run` → exit 0, 59 files, 507 tests passed on the unmodified reviewed snapshot.
- `./node_modules/.bin/vite build --outDir /tmp/codex-review/accueil/dist --manifest` → exit 0, production build; existing large-chunk warning.
- `node --input-type=module` with inline manifest traversal/file assertions and real Vite-config middleware invocation → exit 0, six site JS chunks, six emitted HTML pages, five query-preserving redirects and three pass-through cases.
- After inserting one valid `/demo/` section in the scratch configuration, `./node_modules/.bin/vite build --outDir /tmp/codex-review/accueil/demo-dist` → exit 1, cannot resolve `demo/index.html` (F1). Restored the scratch configuration afterward.
- After appending the isolated persisted-pageshow regression in scratch, `./node_modules/.bin/vitest run src/site/site.test.ts` → exit 1, 27 existing tests pass and the new lifecycle case fails (`fr` instead of `gcf`, F2).
- `./node_modules/.bin/vite preview --outDir /tmp/codex-review/accueil/dist --host 127.0.0.1 --port 4196 --strictPort` → exit 1, `Error: listen EPERM: operation not permitted 127.0.0.1:4196`.
- Node JSON extraction of supplied `evidence/site/results.json` and five Lighthouse reports → exit 0, 68 recorded checks with no failures; recorded GPU renderer NVIDIA RTX 4060; Lighthouse scores as above.

## Not checked

- Live preview direct/reload/back, fresh home network/keyboard/visual checks and fresh Lighthouse: preview socket blocked by sandbox. No permission expansion requested.
- 3D browser execution/performance: explicitly excluded by the brief. Supplied GPU evidence was inspected, not treated as a fresh independent run.
- Netlify branch deployment/settings and owner visual/Kréyòl approval: outside this review's authorization.
- All existing book-world browser scripts: unchanged worlds; no 3D browser execution.

## Reservations

- AC3 routing choice is sound for static directory pages. Context7's Vite documentation (closest indexed 8.3.5 to installed 8.3.1) confirms MPA HTML entries; Netlify documentation confirms default Pretty URLs and query forwarding. Local middleware simulation cannot prove deployed settings.
- AC2 disposal now runs on pagehide, including during an asynchronous dive/loading transition. Existing `dispose()` does not cancel `opening` or mark the app disposed, and pending continuations retain the tree handle. The supplied release check covers departure from a settled tree; departure during a slow book open and subsequent bfcache restoration remain unverified. No additional defect is asserted without that reproduction.
- The extra HTML requirement is not just additional content authoring: even a generic waiting page needs a manually copied entry for the build to work (F1). Navigation/config deduplication itself is correctly implemented.
- The single new runtime dependency is self-hosted Figtree 5.3.0; universe import restrictions were extended rather than relaxed and their tests pass. Existing Kréyòl tale text is unchanged.
- No merge, push, publication, deployment or source correction performed. Only this review was written in the project worktree.
