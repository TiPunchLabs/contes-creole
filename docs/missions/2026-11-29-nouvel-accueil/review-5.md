VERDICT: PASS_WITH_RESERVATIONS
Version: a9795de1b77a23c99eea2bafe0adfdd103c7b561

## Findings

- No new acceptance-criterion failure established in the R5 implementation. No must-not-ship defect found by the checks below. This verdict does not certify hosted behavior or independently reproduced GPU/browser behavior.
- Previous F1 [major] `vite.config.ts:60` — **RESOLVED, retained.** Configuration-based section generation remains in place; the fresh build emits the section pages and the full suite passes.
- Previous F2 [major] `src/site/layout.ts:296` — **RESOLVED, retained.** Language restoration is unchanged by R5; language/view tests pass.
- Previous F3 [major] `src/app/app.ts:531` — **RESOLVED, retained.** App implementation is byte-identical to the reviewed correction. Its lifecycle tests pass in the full suite. Independent probes of the changed hero coordinator also confirm no lazy mount after departure, disposal during drawing, and no delayed book opening after departure.
- Previous F4 [minor] `qa/characters/pictures/lapen-hello-240.avif:1` — **RESOLVED, retained.** The new production build has no `characters/` directory; R5 does not restore the archived unused assets to public output.

## Acceptance criteria

The target code matches HEAD beneath report commit a401fbf (`git diff --exit-code a9795de HEAD -- . ':!docs'`, exit 0). The owner's working-copy R5 instructions and approval were read as instructed. D-R5 option A, palette A7, and all three accepted addendum-2 limits are accepted scope, not findings.

VERIFIED below means the stated independently checked scope. NOT_VERIFIED means the complete criterion still includes browser, visual, GPU or hosting assertions not independently reproduced here; it does not mean an observed failure. Supplied evidence is distinguished from fresh checks.

| AC | Status | Proof on the reviewed version |
| --- | --- | --- |
| AC16 | NOT_VERIFIED | Fresh view tests and source inspection retain the framed tree still/live design and exclude the old decorative hero. The production home's static import graph contains no `WebGLRenderer`; boot remains dynamic. The requested timed first-render observations were not independently repeated. |
| AC17 | NOT_VERIFIED | Tree input changes remove only the shelf wheel exception and replace shelf selection with focus targeting. Wheel, pointer and key rotation handlers remain; full tests pass. Supplied `evidence/r5/tales/site-results.json` records successful width/input checks. Actual wheel/drag/keys/touch rotation at all four widths was not independently run. |
| AC23 | NOT_VERIFIED | Six independent happy-dom probes exercise the real hero coordinator with mocked boot: lazy growth, one book opening in French, reuse on a second opening, Back before draw, page departure before boot and during draw, and both no-WebGL branches. Full suite covers scene/cover binding. Timed visual continuity and actual renderer allocation remain supplied evidence. |
| AC25 | NOT_VERIFIED | R5 content/link changes were inspected: the two expressly removed credits are gone, footer navigation remains, words are preserved in YAML, class/about routes remain generated, and `netlify.toml` retains both old-class-route 301 rules. Fresh build/tests pass. Recorded R5 mobile Lighthouse performance is 99 home, 99 contes, 98 en-classe, 98 lexique; accessibility 100. Hosted redirects, whole-site browser focus/contrast and a fresh audit were not reproduced; earlier broader reservations remain. |
| AC26 | NOT_VERIFIED | Shared growth remains 700 ms with the same easing, covers/tiles supply their source rectangle, and return restores page interactivity/focus and reuses the tree in the independent coordinator probe. Supplied `motion/results.json` has 70/70 passes; the inspected `tales/open-contes-390.jpg` shows growth through to the book. Headed timed continuity was not independently reproduced. |
| AC27 | NOT_VERIFIED | Reduced-motion mode prevents hero startup and library interception. Home/tree retain the 0.2 s cross-document fade; other site page changes remain plain. Shared reveal code remains in place. Supplied motion results cover 390/768/1024/1440 and report zero layout shift on the five pages. Fresh rendering, CLS and motion recordings were not reproduced. |
| AC29 | NOT_VERIFIED | Fresh tests verify frame click, displacement rejection, modifier rejection, a single existing labelled control and no nested control. Binding routes through that control; the frame/stage do not capture pointer scroll. Supplied site evidence records frame/touch/button/keyboard paths. Actual 390/1440 input and accessibility audits were not independently run. |
| AC30 | NOT_VERIFIED | Accepted still-at-rest fallback is implemented; coordinator probes prove lazy boot, reuse and departure disposal invocation. No canvas before growth removes the failed stage; no canvas after growth disposes and reloads at `/arbre/` (both independently tested). Supplied Lighthouse JSON records rejected live-at-rest performance 68 versus delivered fallback 99, accessibility 100. Supplied site notes record GPU renderer and three mobile round trips with one tree context and 22 textures each. Actual GPU disposal, three browser trips and physical-phone behavior were not independently measured. |
| AC31 | NOT_VERIFIED | Fresh footer tests/source establish one logo/name link to `https://xgueret.tipunchlabs.fr/`, `noopener`, external-link announcement, empty image alt, width/height, 1x/2x assets and removal of both requested lines. Production assets are 2,580 and 6,604 bytes. Focus CSS and 44 px target are retained. Inspected supplied palette/original comparison at 1440; supplied footer audit accessibility 100. Fresh 390/1440 focus, contrast and CLS were not reproduced. |
| AC32 | NOT_VERIFIED | Shelf is now a clipped 1 px `tree-sr` nav with a button per tale, proper language spans, focus-to-rest/highlight and direct Enter/click-to-open by tale ID. The tree's Enter handler defers to focused buttons/links; no duplicate activation introduced. Fresh shelf/overlay tests pass. Supplied evidence records keyboard entry to all three books and absence at 390/768/1440, with tree accessibility 100. Real keyboard/screen-reader output was not independently exercised. |
| AC33 | NOT_VERIFIED | Home cards generate read requests; library cover binding activates its reading link; the coordinator preserves requested tale/language, removes only the read parameter from the URL, and calls `app.open` after growth/draw. Independent probe verifies one click, correct tale/language, reuse and disposal; app tests cover the underlying opening. Source supplies tile/cover geometry and common timings. Supplied 315/315 site results cover all three tales from both origins at 390/1440 and recorded context cleanup. Actual twelve browser journeys and GPU context lifecycle were not reproduced. |
| AC34 | NOT_VERIFIED | Content/build/view portion independently VERIFIED: both YAML files, French README, strict typed validation, required/nonempty/unknown/duplicate-field tests, exact three proverb texts and six French lines, escaped output and existing keyboard-tab tests all pass. Appending `dlo` / `eau` in scratch and rebuilding adds it to the emitted section JS; adding duplicate `fèy` fails the build naming entry 4. File restored byte-for-byte afterward. Supplied 390 proverb-panel image inspected; supplied lexique Lighthouse is 98 performance / 100 accessibility. Both viewport layouts, built-page interaction and a fresh accessibility audit were not independently reproduced. |
| AC2 | NOT_VERIFIED | Direct tree entry `src/main.ts` and app implementation are unchanged from bc2b9f8. Tree diff removes shelf presentation/wheel exception and adds its replacement focus path; opening, dive, book controls, random tale, gestures and disposal remain. Fresh full suite passes. Independent coordinator probes verify departure handling; stage source still stops RAF, disposes scene/renderer, calls `forceContextLoss` and removes canvas. Actual direct-route/browser/renderer interactions were not independently repeated. |
| AC11 (supporting checks) | VERIFIED | Exact snapshot: typecheck, lint, formatting, 60 test files / 542 tests, build-mode TypeScript and production build all pass. Six additional independent coordinator probes pass in scratch. |

## Commands run

Commands ran offline and niced where applicable in `/tmp/codex-review/accueil-r5/source`, populated with `git archive a9795de` and a private copy of installed dependencies. Full unmodified checks preceded the independent scratch probes. No implementation file in the worktree was edited.

- `git rev-parse a9795de` → exit 0, full SHA above.
- `git diff --exit-code a9795de HEAD -- . ':!docs'` → exit 0, implementation matches the target.
- `git diff bc2b9f8 a9795de -- . ':!docs'` and focused source/test/evidence reads → exit 0, R5 changes inspected; no app/direct-entry implementation change.
- `nice -n 10 ./node_modules/.bin/tsc --noEmit` → exit 0; `typecheck.log`.
- `nice -n 10 ./node_modules/.bin/eslint .` → exit 0; `lint.log`.
- `nice -n 10 ./node_modules/.bin/prettier --check .` → exit 0; `format.log`.
- `nice -n 10 ./node_modules/.bin/vitest run` → exit 0, 60 files / 542 tests; `tests.log`.
- `nice -n 10 ./node_modules/.bin/tsc -b` → exit 0; `tsbuild.log`.
- `nice -n 10 ./node_modules/.bin/vite build --outDir /tmp/codex-review/accueil-r5/dist --manifest` → exit 0; `build.log`; existing large-chunk warning.
- `nice -n 10 ./node_modules/.bin/vitest run src/site/reviewer.test.ts` → exit 0, 6 independent coordinator probes; `probes.log`.
- Scratch YAML addition followed by `nice -n 10 ./node_modules/.bin/vite build --outDir /tmp/codex-review/accueil-r5/dist-added` → exit 0; added entry present in emitted JS, not static HTML (the page renders in JS); `added-content.log`.
- Scratch duplicate followed by `nice -n 10 ./node_modules/.bin/vite build --outDir /tmp/codex-review/accueil-r5/dist-invalid` → exit 1 as expected, `content/lexique/mots.yaml, entry 4: « fèy » is there twice`; `invalid-content.log`. Original YAML restored and compared to `git show a9795de:content/lexique/mots.yaml` → identical.
- `nice -n 10 ./node_modules/.bin/vite preview --host 127.0.0.1 --port 4297 --strictPort --outDir /tmp/codex-review/accueil-r5/dist` → exit 1, `Error: listen EPERM: operation not permitted 127.0.0.1:4297`; no permission widening or browser server left running.
- Python manifest/asset/evidence inspection → exit 0 for the relevant checks: 216 manifest entries, no published YAML or `characters/` directory, no WebGLRenderer in the home's static graph; supplied site runs 249/249, 257/257 and 315/315, motion 70/70; Lighthouse scores above. Initial exploratory checks assumed prerendered word HTML and a `_redirects` file; neither applies here: content is in JS and hosting rules are in `netlify.toml`.
- Context7 Three.js documentation lookup → succeeded (requested 0.186.1 unavailable in index, current documentation supplied). Renderer cleanup semantics cross-checked against the local stage code; actual context release remains unverified.

Log names above are relative to `/tmp/codex-review/accueil-r5/`.

## Not checked

- Fresh browser navigation, viewport rendering, real keyboard/touch/screen-reader interaction, screenshots, Lighthouse, CLS or headed visual continuity: preview socket refused with the exact error above. Mocked boot probes do not prove GPU allocation or visual behavior.
- No independent 3D/WebGL performance run, as prohibited by the brief. Actual GPU/context behavior is supported by supplied functional evidence and inspected disposal code, not independently reproduced.
- Netlify preview/production redirects, trailing-slash/query/reload behavior on the host, real bfcache restoration, Firefox/Safari and physical-phone behavior.
- Owner mockup/motion judgments and linguistic approval were not reopened. Supplied screenshots and logs are evidence, not authorization.

## Reservations

- No new correction is requested before shipment on the evidence available. Independent verification remains bounded by the unavailable local browser server; do not close the NOT_VERIFIED browser/hosting assertions solely on this review.
- A tree context is reused through hero round trips. Reading a tale may additionally create a book context: the supplied evidence explicitly permits two simultaneous contexts while a book is open, then disposal of the book context on close and the tree on page departure. “One context” should not be read as forbidding the existing book renderer.
- Keep the already accepted still-at-rest mobile behavior, palette logo and three addendum-2 limits. Supplied GPU timings come from a laptop, not a physical phone.
- Only this review file was written in the worktree. No push, merge, publication, deployment or extra review cycle was performed.
