VERDICT: PASS_WITH_RESERVATIONS
Version: bc2b9f89f7e9e905ddc27f4701dfaf07eee6f8ba

## Findings

- Previous F1 [major] `vite.config.ts:35` — **RESOLVED, retained.** Configuration-driven page generation is unchanged by these corrections; fresh build and existing tests pass.
- Previous F2 [major] `src/site/layout.ts:289` — **RESOLVED, retained.** Language restoration is unchanged; existing tests pass.
- Previous F3 [major] `src/app/app.ts:530` — **RESOLVED.** Disposal now marks the app terminal, aborts the opening, releases assigned handles and clears their references. The disposed branch in `abandon` releases late handles without restoring the tree/UI; leaving and cancellation cleanup also check disposal. Independently reran both original reproductions through `app.open`: no mount after disposal during the dive, and exactly one disposal of a handle delivered after disposal during mounting. With only `app.ts` replaced by bbd3bd4 in scratch, these same two probes fail with the original symptoms; restoring bc2b9f8 makes them pass. Additional independent probes cover disposal during cancellation cleanup and immersive data resolving or rejecting after disposal. Supplied new tests additionally cover shell data loading, late mount failure, leaving, repeated disposal, calls after disposal and immersive dive/late mounting. No change to the old tests conceals the defect.
- Previous F4 [minor] `qa/characters/pictures/lapen-hello-240.avif:1` — **RESOLVED.** All 24 renders, totaling 483,522 bytes, are retained byte-for-byte outside `public/`. The generator now writes there; the unused presentation modules moved alongside them. Fresh production output contains neither the render filenames nor their file hashes, no `characters/` directory and no `/characters/` URL in emitted HTML/JS/CSS. Production source has no import of the moved presentation modules. The archived module's old publication URLs are explicitly documented as requiring restoration before reuse.
- No new acceptance-criterion failure found in the correction diff.

## Acceptance criteria

Scope is the criteria affected by these corrections. VERIFIED describes the stated local evidence; it does not imply owner approval or deployment verification.

| AC | Status | Proof on the reviewed version |
| --- | --- | --- |
| AC2 | NOT_VERIFIED | **F3's departure-cleanup failure is fixed and independently verified at the app lifecycle level.** Both original reproductions pass, and the old implementation fails them. Full app suite passes, including normal opening, leaving, cancellation and immersive paths. Direct `/arbre/` and expanded-home `pagehide` still call `app.dispose`; tree disposal still releases the stage. Actual renderer/context release and complete browser interactions were not independently rerun. |
| AC11 | VERIFIED | Fresh unmodified snapshot: typecheck, build-mode TypeScript, lint, format check, all 60 test files / 537 tests and production build pass. Subsequently, app tests plus independent lifecycle and hero-coordinator probes pass: 2 files / 56 tests. |
| AC13 / AC23 | NOT_VERIFIED | Independent real hero-coordinator probe with mocked tree boot passes Explore → Back → tale expansion, one boot, restored home interactivity and departure disposal invocation. Hero/transition source is unchanged by the correction diff. Supplied `evidence/r4/site/results-bc2b9f8.json` records 229/229 checks, three grow/shrink round trips, tale-card/footer paths and stable single-context resources. Actual GPU/context behavior was not independently repeated. |
| AC25 | NOT_VERIFIED | F4's unused published assets are independently absent from the fresh build and preserved outside it; no production reference to their URLs remains. This correction does not alter content, redirects or styles. Review-3 evidence and reservations for content reachability, contrast, mobile Lighthouse, hosted redirects and complete browser focus paths remain applicable; those broader checks were not repeated. |
| AC26 | NOT_VERIFIED | Grow/shrink implementation unchanged; independent mocked coordinator journey passes and supplied corrected-version browser records cover normal round trips. Timed visual continuity at 390/1440 and headed GPU behavior were not independently rerun. |

## Commands run

Checks ran offline, niced, in `/tmp/codex-review/accueil-r4/source`, populated with `git archive bc2b9f8` and a private copy of installed dependencies. Only after the unmodified snapshot checks completed were independent probes added in scratch. No implementation file in the worktree was edited.

- `git rev-parse bc2b9f8` → exit 0, full SHA above; `git diff --exit-code bc2b9f8 HEAD -- . ':!docs'` → exit 0, implementation matches the target beneath report commit 123eef3.
- `git diff bbd3bd4 bc2b9f8 -- . ':!docs'` and focused source/test/reference reads → exit 0, correction scope inspected; existing tests retained.
- `nice -n 10 ./node_modules/.bin/tsc --noEmit` → exit 0.
- `nice -n 10 ./node_modules/.bin/eslint .` → exit 0.
- `nice -n 10 ./node_modules/.bin/prettier --check .` → exit 0, all matched files formatted; `format.log`.
- `nice -n 10 ./node_modules/.bin/vitest run` → exit 0, 60 files / 537 tests pass; `tests.log`.
- `nice -n 10 ./node_modules/.bin/tsc -b` → exit 0; `nice -n 10 ./node_modules/.bin/vite build --outDir /tmp/codex-review/accueil-r4/dist --manifest` → exit 0, existing large-chunk warning; `build.log`.
- `nice -n 10 ./node_modules/.bin/vitest run src/app/app.test.ts src/site/reviewer.test.ts` → exit 0, 56 tests including five independent lifecycle probes and one independent hero-coordinator probe; `probes.log`, repeated as `green.log` after restoring the reviewed app source.
- `nice -n 10 ./node_modules/.bin/vitest run src/app/app.test.ts -t 'review probe: disposal'` with only scratch `app.ts` temporarily replaced by bbd3bd4 → exit 1, both original reproductions fail: mount called once after disposal; late handle disposed zero times; `red.log`. Source restored in a `finally` block and independently checked byte-identical to bc2b9f8 before the passing rerun.
- Python byte/hash, emitted-text and evidence inspection → exit 0: 24 preserved renders / 483,522 bytes, none published; 237 output files including the requested `.vite/manifest.json`; 229 supplied browser checks, zero failures. Build size/count differs from the report because this review requested a manifest.

All log paths above are under `/tmp/codex-review/accueil-r4/`.

## Not checked

- No fresh browser navigation, screenshots, motion/CLS, keyboard/touch rendering or Lighthouse run. Review 3's preview socket failed with `Error: listen EPERM: operation not permitted 127.0.0.1:4297`; this review did not retry browser serving or widen permissions. Mocked lifecycle/coordinator tests do not prove GPU allocation or visual continuity.
- Independent 3D performance/GPU measurements, prohibited by the brief. Supplied corrected-version functional GPU evidence was read, not reproduced.
- Hosted Netlify redirects/reloads, genuine bfcache restoration, Firefox/fallback behavior, dynamic reduced-motion changes after live startup, and owner visual/motion/Kréyòl approval.
- Character-render generation was not rerun: it requires headed GPU rendering and ImageMagick. Its changed output paths and preservation were inspected.

## Reservations

- Review-3's broader mission reservations remain: no clear mockup block omission established, while fidelity, motion preference, new Kréyòl strings and disclosed assumptions require the owner's judgment.
- Supplied browser/Lighthouse records support the implementation but remain recorded evidence, not fresh independent browser verification. The report now distinguishes the original R4 timing record and confirms that its five Lighthouse audits are mobile; no R4 desktop audit was made.
- F3 and F4 no longer require changes. This limited re-review does not promote all mission criteria to independently verified or hosted; the report's PARTIAL status remains appropriate.
- Only this review file was written in the worktree. No merge, push, publication or deployment was performed.
