# Performance of « La marchande mystérieuse » (`marchande-vents`)

## 1. Summary

Verdict: PARTIAL. Every check that can be run on this computer is done. 30 images/s on a real mid-range Android phone is not verified: no device was available.

- The story now runs on elapsed time. Before, page 2 (6 s of action) took 12.2 s at 10 images/s and 24.4 s at 5 images/s; it now takes 6.2 s at every rate from 60 to 5.
- Phone emulation with the CPU slowed 4 times: pages 1, 2 and 11 go from 24-27 to 30 images/s; CPU per frame on page 1 from 38.7 to 24.6 ms, page 9 from 19.3 to 10.8 ms.
- Without slowing, CPU per frame falls by 0.2 to 2.5 ms on phone and desktop (10 to 35 percent).
- Submitted triangles fall on pages 3-11, up to 3.09 M to 0.87 M on page 8 (phone). Draw calls fall up to 650 to 95 on page 9.
- Page 12 (courtyard) is practically unchanged: same calls and triangles.
- Loading time is unchanged (about 6.0 s phone, 6.2 s desktop).
- With motion off, at most 0.16 percent of the pixels of any compared picture differ visibly.

## 2. Environment and limits

- Laptop, NVIDIA GeForce RTX 4060, ANGLE OpenGL ES 3.2, 16 logical cores, Linux 7.0.0-48.
- Google Chrome 159.0.8154.112, headless, `--use-gl=angle --use-angle=gl-egl`. Hardware GPU; no SwiftShader.
- Builds: `vite build`, served by `vite preview` on localhost.
- Profiles (`scripts/profiles.mjs`): phone 390x844 and landscape 844x390, touch, DPR 2.625, Android user agent; desktop 1280x800, DPR 1. The app draws phones at pixel ratio 1.
- "Phone" is an emulation on a desktop GPU and CPU. It is not an Android test. The 4x CPU throttle is a Chrome emulation too.
- Each run starts a new browser (cold cache). Pages are sampled from 7 s to 10 s after the turn. Three repetitions (two when throttled).
- Frame rate is capped by the app (30 on phones; 60 on desktop, 30 once a scene rests), so FPS only shows a gain where the old build missed the cap.
- CPU is the time inside the animation frame callback: animation and WebGL submission together.
- GPU time (`EXT_disjoint_timer_query_webgl2`) drifts with the laptop's clock: the same build gave 2.7 to 6.0 ms on desktop page 3. Only the alternating series of section 6 is used for GPU claims.
- Draw calls count API calls. A batched multi-draw counts once, however many ranges it lists (see section 6). CPU time is the real evidence.
- Not measured: GPU memory in bytes, shader compile time apart from loading, CPU split between animation and submission per frame.

## 3. Revision and initial state

- Reference: `59c1a2b` (merge of PR #72), branch `main`. Work on `feat/marchande-vents-performance`.
- The brief names `contes-creole-2027`; that copy no longer exists. The work was done in `contes-creole`.
- Already present and left untouched: modified `docs/missions/2026-12-02-licence-readme/report.md`, untracked `docs/audits/la-marchande-mysterieuse/` and `.../la-marchande-mysterieuse-2027/`.
- `node_modules` lacked `yaml`; `pnpm install --frozen-lockfile` was run (no manifest change).
- No `AGENTS.md` in the repository.

## 4. Causes: confirmed, refuted, not examined

- Confirmed: `src/shared/three/stage.ts` capped the time step at 50 ms and the world advanced the story with it (`traces/lifecycle-baseline.json`: 12.2 s and 24.4 s).
- Confirmed: `frustumCulled = false` on the whole cast. Old page 1 phone gives 1,089 calls and 0.94 M triangles, close to the earlier audit's 1,098 and 0.95 M.
- Confirmed: the market's many small meshes dominate the calls on its pages.
- Confirmed, with a precision: the 2.7 M triangle lot of page 8 is 2,600 instances of one 1,040-triangle rosette on the headland, 35 m and more from the lens (`places/pointe.ts`). One instanced mesh per lot also meant no part of it was ever culled, shadow pass included.
- Confirmed: the seated skirt recomputed its positions and normals every frame, unchanged (`world/lap.ts`).
- Refuted: invisible actors being posed. `compose` already skips them (`world/index.ts`, `if (!p.visible)`), and only the visible place is updated.
- Refuted as a gain: `preserveDrawingBuffer` (section 10).
- Not examined: temporary allocations in pose code; repeated `updateMatrixWorld` on figures.

Traps found on the way:

- The painted grain is taken from object-space `position` (`shared/garden/paint.ts`, `vWcP=position`). Merging geometries with baked transforms would move the paint; `BatchedMesh` does not.
- One seeded generator is shared by all places in build order. Building lazily or reordering would change the scenery.
- `qa/calebassier/contacts.js` already uses `userData.moves`, and read raw geometry.

## 5. Changes

- `src/shared/three/stage.ts`, `createStage.start`: the frame callback gets `elapsed` (real time, capped at 0.25 s; 0 when the world is covered or the page was hidden). `dt` is unchanged, so other tales behave as before. Risk: a stall up to 0.25 s now moves the story by that much.
- `world/index.ts`, `frame`: story clock, waiting time, page wash, veil, card slide and mist use `elapsed`. The overflow of the frame that ends an action now goes to the waiting time (it was lost).
- `world/index.ts`, `boundFigures`: frustum culling restored on the cast, spheres widened by 0.25 m (rigid parts) or 1.4 m (skinned, instanced, shader-posed). Risk: a future pose reaching further would vanish at the screen edge.
- `world/batch.ts` (new), `batchStill`: still, opaque meshes of one paint and shadow role become a `BatchedMesh`. A place marks what it moves with `userData.stirs` (pigeon head, dancing palms, wave). Risk: a new moving object without the mark would freeze; 216 more small data textures.
- `world/kit.ts`: `painted()` tells the paints that may be batched; `blade` and `rosette` take a segment count.
- `world/places/land.ts`, `bushes`: lots cut into 12 m squares (culled separately, same random draws); segments 3 to 6 instead of 10 depending on distance, set per lot in `places/*.ts`. Risk: a camera moved much closer to a far lot would show straighter leaves.
- `world/lap.ts`: the skirt is bent again only when what bends it changes.
- `src/shared/garden/finish.ts`: the brush's buffer no longer has 4 samples and depth (desktop). Shared by the three garden tales.
- `src/shared/three/dispose.ts`: frees `BatchedMesh` textures.
- `qa/calebassier/contacts.js`: reads batched meshes instance by instance.
- Tests: `stage.test.ts` (60/30/20/10/5 images/s, covered, background, stall), `world/batch.test.ts`.

## 6. Measures

Data: `mesures-avant.json`, `mesures-apres.json` (same schema). Values are medians, before → after. "Calls" and "triangles" are the scene pass of frames without a shadow update. "Turn" is the worst CPU frame in the second after the page turn.

Phone emulation:

| Page | CPU ms    | Calls      | Triangles M | Shadow calls | Shadow triangles M | Turn ms |
| ---- | --------- | ---------- | ----------- | ------------ | ------------------ | ------- |
| 1    | 8.8 → 6.3 | 1089 → 472 | 0.94 → 0.65 | 346 → 207    | 0.60 → 0.59        | -       |
| 2    | 8.8 → 6.2 | 1096 → 468 | 0.92 → 0.64 | 345 → 206    | 0.60 → 0.59        | 14 → 10 |
| 3    | 3.0 → 2.5 | 181 → 96   | 1.17 → 0.48 | 17 → 23      | 0.97 → 0.13        | 24 → 22 |
| 4    | 3.1 → 2.5 | 173 → 90   | 1.17 → 0.44 | 17 → 23      | 0.97 → 0.13        | 7 → 4   |
| 5    | 3.5 → 2.6 | 293 → 135  | 1.31 → 0.59 | 202 → 15     | 1.27 → 0.46        | 35 → 40 |
| 6    | 3.3 → 2.4 | 199 → 74   | 1.26 → 0.44 | 202 → 15     | 1.27 → 0.46        | 5 → 4   |
| 7    | 3.5 → 3.2 | 409 → 349  | 2.07 → 1.04 | 37 → 40      | 1.68 → 0.50        | 31 → 28 |
| 8    | 4.9 → 4.0 | 835 → 603  | 3.09 → 0.87 | 31 → 10      | 0.15 → 0.03        | 38 → 26 |
| 9    | 5.1 → 3.4 | 650 → 95   | 0.94 → 0.66 | 270 → 37     | 0.82 → 0.41        | 40 → 28 |
| 10   | 3.9 → 2.8 | 282 → 81   | 0.79 → 0.37 | 285 → 40     | 0.79 → 0.32        | 6 → 4   |
| 11   | 8.3 → 5.8 | 928 → 344  | 0.87 → 0.51 | 336 → 197    | 0.56 → 0.55        | 11 → 8  |
| 12   | 4.2 → 3.8 | 193 → 193  | 0.21 → 0.21 | 60 → 60      | 0.11 → 0.11        | 76 → 74 |

All phone pages hold 30 images/s in both builds without throttling.

Phone emulation, CPU slowed 4x:

| Page | Images/s    | CPU ms      | Turn ms   |
| ---- | ----------- | ----------- | --------- |
| 1    | 24.1 → 29.9 | 38.7 → 24.6 | -         |
| 2    | 24.9 → 29.9 | 37.6 → 24.2 | 51 → 37   |
| 3    | 30 → 30     | 10.3 → 8.1  | 46 → 34   |
| 4    | 30 → 30     | 10.3 → 8.1  | 20 → 13   |
| 5    | 30 → 30     | 12.2 → 8.3  | 57 → 49   |
| 6    | 30 → 30     | 11.2 → 7.7  | 16 → 11   |
| 7    | 30 → 30     | 12.8 → 10.7 | 39 → 45   |
| 8    | 30 → 30     | 18.2 → 14.6 | 73 → 57   |
| 9    | 30 → 30     | 19.3 → 10.8 | 58 → 42   |
| 10   | 30 → 30     | 13.6 → 9.2  | 24 → 14   |
| 11   | 27.4 → 30   | 34.1 → 21.4 | 48 → 32   |
| 12   | 30 → 30     | 15.2 → 13.0 | 109 → 106 |

Desktop:

| Page | Images/s    | CPU ms    | Calls      | Triangles M |
| ---- | ----------- | --------- | ---------- | ----------- |
| 1    | 60 → 60     | 9.8 → 8.0 | 1353 → 704 | 0.95 → 0.92 |
| 2    | 60 → 60     | 9.7 → 7.7 | 1335 → 651 | 0.95 → 0.86 |
| 3    | 30.7 → 30.5 | 3.1 → 2.7 | 182 → 111  | 1.17 → 0.55 |
| 4    | 30 → 30     | 3.2 → 2.5 | 178 → 102  | 1.17 → 0.50 |
| 5    | 30 → 30     | 3.7 → 2.6 | 298 → 135  | 1.32 → 0.64 |
| 6    | 30.7 → 30.5 | 3.5 → 2.4 | 209 → 77   | 1.27 → 0.50 |
| 7    | 60 → 60     | 4.5 → 3.8 | 425 → 361  | 2.08 → 1.06 |
| 8    | 50.9 → 50.6 | 5.1 → 4.2 | 820 → 589  | 3.09 → 0.69 |
| 9    | 60 → 60     | 5.6 → 3.7 | 658 → 98   | 0.94 → 0.66 |
| 10   | 60 → 60     | 5.0 → 3.3 | 567 → 82   | 0.73 → 0.45 |
| 11   | 60 → 60     | 9.4 → 7.3 | 1166 → 489 | 0.88 → 0.67 |
| 12   | 51 → 50.6   | 5.0 → 4.2 | 240 → 240  | 0.23 → 0.23 |

GPU, builds taking turns, three repetitions (`traces/gpu-alternating.json`):

- Gain, ranges apart: phone page 3 6.4 → 3.8 ms; phone page 8 9.0 → 5.5 ms; desktop page 9 4.6 → 3.3 ms; desktop page 3 7.2 → 6.7 ms.
- No change: phone pages 1 (7.2 → 7.4) and 9 (6.3 → 6.3), desktop page 1.
- Inconclusive: desktop page 8.
- Desktop post-processing alone (passes timed apart): 0.92 → 0.30 ms. The watercolour filter itself is unchanged.
- The same alternating series gives a smaller CPU gain on phone page 1 (8.2 → 7.2 ms) than the main series (8.8 → 6.3 ms).

Ranges behind the calls (phone, after, calls / multi-draw ranges): page 1 472/435, page 8 603/240, page 9 95/580, page 11 344/347.

Without `WEBGL_multi_draw` (some phones), 4x throttle: CPU after is within 0.6 ms of the multi-draw figure on every page (page 1: 37.6 before, 25.2 after). Three.js then logs one warning.

Resources (phone, after page 12): buffers 13.9 k → 7.2 k, vertex arrays 4.7 k → 2.4 k, JS heap 37 → 31 MB, textures 161 → 381, programs 62 → 71. The textures are two small data textures for each of the 110 batches, a few hundred KB at most by computation, not measured. Disposal leaves 0 buffers, 0 vertex arrays and 85 textures in both builds; 12 programs against 10 remain until the context is lost (`traces/disposal.txt`).

Start-up (`traces/startup.json`, phone, unminified build, main thread): building the places about 800 ms, the figures about 500 ms, shader warm-up and first renders about 430 ms. Unchanged by this work.

## 7. Observed and expected

Observed: all figures above. Expected, not observed: that the CPU savings carry over to Android phones, where CPU time is likelier to be the limit than here; that fewer triangles help a phone GPU more than this one. No FPS gain is claimed on real hardware.

## 8. Visual comparison

See `validation-visuelle.md`. No difference was judged perceptible. The measurable ones: one animation tick of phase in moving scenes (from the waiting-time fix), and at most 0.16 percent of pixels on distant foliage and edges with motion off.

## 9. Checks run

- `pnpm typecheck`, `eslint . --ignore-pattern '.claude/**'`, `vitest run --exclude '.claude/**'` (653 tests), Prettier on changed files, `pnpm build`: pass. Without the exclusions, lint and tests fail on a stale worktree under `.claude/`, before and after.
- `qa/vents.mjs`: 40 of 40.
- `scripts/lifecycle.mjs`: all pass (pace, background, resize, rapid turns, hidden text, language, leave and reopen, reduced motion). Background is simulated (virtual clock and `visibilitychange`), not a real hidden tab.
- `qa/contacts.mjs`: all 12 pages clean, both builds.
- `qa/gestures.mjs`: exits 1 on both builds with identical output (pages 9 and 10, `leftAnkle` speed). Existing failure, not addressed.
- `qa/faces.mjs`: compared; differences within the old build's own variation.

## 10. Abandoned or rejected

- `preserveDrawingBuffer: false`: CPU and GPU medians within noise on pages 1 and 8, phone and desktop (`experiments` in the JSON files). It is needed by `finish.hold()`, which copies the screen at the next frame. Left as is.
- Caching static shadows: not tried; the sun follows the child. Zoning and culling already cut the shadow pass.
- Lower shadow or post-processing resolution: rejected (visual change).
- Deferring the construction of places: rejected; it would change the shared random sequence and add stalls.
- Raising the minimum batch size to save textures: not tried; 49 of the 110 batches hold under 8 meshes, and the textures are tiny.
- A geometry merge: rejected (moves the paint).

## 11. Known regressions, unverified, remaining

- No known regression.
- Page 5 and page 7 turns show a worst frame 5-6 ms longer in one series each (35 → 40 ms phone page 5; 39 → 45 ms throttled page 7); other turns are shorter or equal.
- Unverified: any real Android device (FPS, heat, battery, memory); Firefox and Safari; a real backgrounded tab.
- Remaining: pages 1, 2 and 11 still make about 470 calls, mostly the figures; under 4x throttle page 1 is at 24.6 ms of a 33 ms budget, so a slower phone may still miss 30 images/s. Merging each figure's rigid parts is the next candidate.
- The other garden tales still slow their story under 20 images/s until they take `elapsed`.

To check on an Android phone: pages 1, 8, 9 and 11 are smooth; the reading takes the same time as on a computer; nothing disappears at the screen edges while figures move; leaves and market look as before; lock the screen mid-page and come back.

## 12. Reproduce

From the repository root, `A=docs/audits/marchande-vents-performance/scripts`.

```bash
mkdir -p /tmp/before
git archive 59c1a2b | tar -x -C /tmp/before && ln -s "$PWD/node_modules" /tmp/before/node_modules
(cd /tmp/before && pnpm build --outDir /tmp/dist-before)
pnpm build --outDir /tmp/dist-after
pnpm exec vite preview --outDir /tmp/dist-before --port 4197 --strictPort &
pnpm exec vite preview --outDir /tmp/dist-after --port 4199 --strictPort &
SITE=http://localhost:4197/ OUT=before-main.json node $A/measure.mjs
SITE=http://localhost:4199/ OUT=after-main.json node $A/measure.mjs
PROFILES=phone REPS=2 THROTTLE=4 SITE=... OUT={before,after}-slow.json node $A/measure.mjs
MULTIDRAW=0 PROFILES=phone REPS=2 THROTTLE=4 SITE=... OUT={before,after}-nomd.json node $A/measure.mjs
SITE=... OUT=exp-{before,after}.json node $A/experiments.mjs
BEFORE=http://localhost:4197/ AFTER=http://localhost:4199/ OUT=alternate.json node $A/alternate.mjs
python3 $A/assemble.py <folder of those files> docs/audits/marchande-vents-performance
SITE=... OUT=shots node $A/capture.mjs            # add MOTION=reduce INSTANTS=1.6 for still pictures
python3 $A/diff.py shots-before shots-after diff.json
SITE=http://localhost:4199/ OUT=lifecycle.json node $A/lifecycle.mjs
```

`disposal.mjs`, contacts, gestures and faces need `pnpm dev`.
