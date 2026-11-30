VERDICT: PASS_WITH_RESERVATIONS
Version: 7c74ead9b2b50e664c677e4514214b4d337f0711

## Findings

- F1 [major] `vite.config.ts:35` — **RESOLVED.** The plugin now serves the shared template in development and emits a built HTML asset for each section without its own page. Independently added a real `/demo/` entry to `src/site/sections.ts` in scratch, without creating HTML: development middleware returned its escaped title, the production build emitted `demo/index.html`, and its compiled JavaScript included the new configuration. An independent DOM test mounted the actual `soon.entry.ts` with a configuration-only section and verified its heading, current navigation link and language switching. The original four handwritten page entries are unchanged. `doc/development.md` now correctly describes the single-entry operation.
- F2 [major] `src/site/lang.ts:48`, `src/site/layout.ts:140` — **RESOLVED.** Persisted `pageshow` calls `syncLang()`, which reads storage again, updates the document and notifies existing subscribers only when the language differs. Non-persisted events do nothing. The two supplied regression tests pass. An additional independent test verified both language directions, preservation of an existing subscriber, no extra notification on repeated identical events, and one render per language change after repeated page renders. The event handler is registered at mount, outside render; restoration does not register another handler.
- No new defect requiring an acceptance-criterion correction was established.

## Acceptance criteria

| AC | Status | Proof on the reviewed version |
| --- | --- | --- |
| AC1 | VERIFIED | Fresh production build with manifest; independently traversed the home entry's static imports: `index.html`, registry, layout, 500-italic, site and tales. No WebGL renderer code or model references in this closure; tree/world imports remain outside it. Supplied home network checks also pass; network was not recaptured. |
| AC2 | NOT_VERIFIED | Re-read the base-to-version changes in `src/main.ts`, `src/app` and `src/tree`: explicit book opening, requested slot, bar and page lifecycle integration; scene implementation otherwise unchanged. App/slot tests pass. Inspected wheel forwarding and the disposal chain to stage resource release. Refreshed supplied QA records wheel, tale round trip and departure with `lost:true`, `attached:false`, `frames:0`. No independent 3D browser execution, as expressly excluded. Slow-opening departure remains a reservation. |
| AC3 | NOT_VERIFIED | Fresh build emits all six routes. Real Vite development middleware, invoked without a listening socket, returns 200 for all six existing pages and the demo; six slashless routes redirect with the full `?conte=mila&lire=fr` query. Existing handwritten HTML is byte-unchanged by the correction. Static directory pages need no SPA fallback. Preview listening failed with `listen EPERM: operation not permitted 127.0.0.1:4296`; deployed Netlify behavior and actual browser Back/reload were not independently checked. |
| AC4 | VERIFIED | F1 resolved. Supplied configuration-driven menu/card/footer test and two production-build tests pass. Independently exercised a real configuration-only addition through development middleware and a disk production build, and mounted the shared runtime entry in a DOM test. No new route HTML was authored. |
| AC5 | VERIFIED | `src/site/tales.ts` derives the displayed tales from `registry.books` through the tree's `treeSlots`; home and library share `TALES`. Shared-ID/order/filtering tests pass. No duplicated tale registry. |
| AC6 | VERIFIED | F2 resolved. Supplied storage/document-language tests and persisted-pageshow regressions pass, as does the independent repeated-restoration test. Actual shared section entry switches its title in the independent DOM check. Tree restoration retains its reload strategy. Refreshed QA records 11 successful language checks; its Back sequence explicitly reports `backFromCache:false`, so genuine browser cache restoration is supported here by event-level tests, not a browser round trip. |
| AC7 | VERIFIED | Guard tests pass for reduced motion, hover, pointer and phone width. Re-read `bindParallax` and reduced-motion CSS: transforms are suppressed by the documented conditions. Supplied media checks pass; no fresh browser emulation. |
| AC8 | NOT_VERIFIED | Independently viewed all four supplied comparison boards against the reference composition. Home, library and tree bar follow piste A, with disclosed differences: desktop home cards occupy one row rather than the reference's wrap; mobile keeps longer section descriptions and the additional lower content. These unchanged differences still require owner visual acceptance; no new screenshots. |
| AC9 | NOT_VERIFIED | Re-read semantic links/buttons, focus rules, 44 px control minima, current-page/menu attributes, Escape handling and focus restoration; related tests pass. Parsed all five supplied Lighthouse audits: accessibility 1.00 each. Supplied keyboard/touch checks pass. Complete keyboard, contrast and touch behavior was not independently repeated in a browser. |
| AC10 | VERIFIED | Independently parsed supplied `evidence/lighthouse/home-mobile.json`: performance 1.00, accessibility 1.00. Home imports only Newsreader and Figtree; emitted font CSS uses swap. These are recorded local audit scores, not a fresh audit of this build or a deployment. |
| AC11 | NOT_VERIFIED | Fresh TypeScript checks, ESLint, Prettier, 60 test files / 511 tests, and production build all pass on the exact code snapshot. Classes HTML is unchanged by corrections, emitted and returned by development middleware; its return-link test passes. Supplied refreshed site QA contains 69 passing checks. Existing browser suites and classes runtime were not independently rerun; previously documented base QA failures remain outside this correction. |
| AC12 | VERIFIED | Report contains the new Kréyòl inventory and placeholder table. Actual views retain bracketed hook/about placeholders. `git diff cbae7f5 7c74ead -- src/books` is empty: existing tales and spelling are unchanged. Owner language/content approval remains pending. |

## Commands run

Validation used `/tmp/codex-review/accueil-r2/source`, populated with `git archive 7c74ead` and a private copy of installed dependencies. No dependency download or worktree mutation was needed. Commands below used the installed binaries directly, avoiding the pnpm launcher/store problem documented in review 1; they execute the package scripts' tools. The unmodified snapshot checks completed before scratch-only probes were added.

- `git rev-parse HEAD` → exit 0, `56dc6f953ccc40e15ee599bb994be4120282031f`.
- `git diff --exit-code 7c74ead HEAD -- src index.html arbre contes contes-des-classes package.json pnpm-lock.yaml vite.config.ts eslint.config.js doc` → exit 0, reviewed code/docs match the named version. The report commit also changes `.prettierignore`; validation used the earlier, exact snapshot.
- `git diff 815e59d 7c74ead -- . ':!docs'` and `git diff cbae7f5 7c74ead -- src/main.ts src/app src/tree eslint.config.js src/isolation.test.ts` → exit 0, correction and integration diffs inspected.
- `git diff --exit-code cbae7f5 7c74ead -- src/books` → exit 0, existing book content unchanged.
- `git diff --exit-code 815e59d 7c74ead -- index.html arbre/index.html contes/index.html contes-des-classes/index.html` → exit 0, four handwritten entries unchanged.
- `./node_modules/.bin/tsc --noEmit` and `./node_modules/.bin/tsc -b` → each exit 0.
- `./node_modules/.bin/eslint .` → exit 0.
- `./node_modules/.bin/prettier --check .` → exit 0, all matched files formatted.
- `./node_modules/.bin/vitest run` → exit 0, 60 files / 511 tests pass; `/tmp/codex-review/accueil-r2/tests.log`.
- `./node_modules/.bin/vite build --outDir /tmp/codex-review/accueil-r2/dist --manifest` → exit 0; existing large-chunk warning; `/tmp/codex-review/accueil-r2/build.log`.
- `node review-probe.mjs` (scratch only) → exit 0, real configuration-only demo: seven development HTML responses, six query-preserving redirects, transformed runtime configuration, escaped built HTML and compiled demo data pass. Its preview attempt was caught and reported **NOT_VERIFIED**, exact socket error above; exit 0 does not imply preview passed. Scratch configuration restored in `finally`. Log: `/tmp/codex-review/accueil-r2/probe.log`.
- `./node_modules/.bin/vitest run src/site/reviewer.test.ts` (scratch-only independent tests) → exit 0, 2 tests: shared entry mounts/translates a configuration-only demo; persisted-language synchronization retains subscribers and renders once per change.
- Inline Node manifest traversal and JSON extraction → exit 0, six home static chunks; five Lighthouse accessibility scores 1.00; home mobile performance 1.00. Separate extraction from refreshed worktree evidence: 69 site checks, zero failures, `backFromCache:false`.
- Context7 resolve/query for Vite plugin HTML hooks → successful; indexed 8.3.5 served as closest to installed 8.3.1. Confirmed against installed Vite source that HTML middleware passes `req.originalUrl` to `transformIndexHtml`, supporting the rewritten development request.

## Not checked

- Fresh preview/browser navigation, screenshots, network trace, keyboard audit and Lighthouse: preview socket blocked as recorded. Permissions were not widened.
- 3D browser execution and performance: explicitly prohibited by the brief; supplied GPU evidence inspected only.
- Actual browser bfcache restoration: supplied Back check used a fresh load; independent verification dispatches persisted lifecycle events.
- Netlify deployment/settings, owner visual approval and Kréyòl approval: outside this review's scope.

## Reservations

- The in-memory demo build test is meaningful for generated HTML, escaping and emitted script/style existence. Its custom `createConfig([...SECTIONS, DEMO])` affects build routes while bundled runtime imports still read the real `SECTIONS`; it alone does not prove the demo renders. Independent real-source addition and runtime-entry tests above cover that gap for this review. Extending the permanent test to cover runtime mounting would strengthen future regression protection.
- The previous lifecycle reservation remains: leaving during asynchronous book opening is not covered by the settled-tree disposal evidence. `dispose()` does not cancel pending opening continuations. No new reproduction was established, and correction commits do not change this path.
- Owner visual acceptance remains necessary for the disclosed mockup differences. Recorded Lighthouse/GPU evidence and local middleware assertions do not substitute for deployment checks.
- No merge, push, PR or deployment was performed or approved by this review.
