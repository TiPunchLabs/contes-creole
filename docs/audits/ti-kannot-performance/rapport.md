# Performance of « Ti Kannot » (`ti-kannot`)

## 1. Summary

Verdict: PARTIAL. Everything that can be checked on this computer is done. 30 images/s on a real Android phone is not verified: no device was available.

- Bug fixed: phones were shown a reduced picture, with no shadows and 0.75 pixel density, because the speed trial counted the time the world was hidden behind the way in. The owner chose to restore the full picture.
- Phones therefore cost more than the published version. Emulated phone: GPU about 3.5 to 5 ms a frame, CPU about 1.2 to 1.5 ms (4.2 ms from 2.8 with the CPU slowed 4 times). 30 images/s still holds everywhere.
- The optimisations recover only part of that cost. Against the published build with only the trial fixed, phone GPU time was lower in all 12 paired runs, by 0.1 to 3.4 ms; CPU is unchanged.
- Page turns now keep their pace on a slow screen: at 5 images/s the camera took 9.2 s to arrive, and now 2.4 s as at 60.
- Desktop: no measurable gain or loss.
- Pictures: apart from the restored shadows and sharpness, stills differ from the published build by at most 0.002 percent of pixels.

## 2. Environment and limits

Same as `../marchande-vents-performance/rapport.md` section 2: RTX 4060 laptop, Chrome 159 headless on the hardware GPU, `vite build` served by `vite preview`, profiles of `profiles.mjs`, 3 repetitions (2 when throttled).

- Phone figures are an emulation on a desktop GPU and CPU, never an Android test.
- GPU times jump between two clock states of the laptop (about 30 percent apart). Only alternating runs are used for GPU claims, and their sizes remain uncertain.
- Draw calls and triangles are those of the scene pass.
- Not measured: GPU memory, shader compile time apart from loading, start-up profile of this tale.

## 3. Revision and initial state

- Reference: `main` at `43450e4` (after PR #73, whose `stage.ts` provides `elapsed`). Branch `feat/ti-kannot-performance`.
- Left untouched: modified `docs/missions/2026-12-02-licence-readme/report.md`, untracked `docs/audits/la-marchande-mysterieuse*`.

Three builds are compared: published; reference (published plus only the trial fix); final.

## 4. Causes: confirmed, refuted

- Confirmed: the trial (`world/index.ts`) averaged real time from 1.5 s to 5 s after the stage was created. The world draws nothing for about 1.1 s behind the way in, so the average passed 1/26 s. Every emulated phone ended with a 292 px canvas and no shadow pass (`traces/lifecycle-baseline.json`).
- Confirmed: the camera, card, page wash and characters advanced with the step capped at 50 ms (10 images/s: camera 4.6 s, dry 3.4 s; 5 images/s: 9.2 s and 6.8 s).
- Confirmed: the scene pass is most of the GPU frame (about 3 of 5 ms on the phone); shadows 0.6 to 0.8 ms, brush 1.1 ms.
- Confirmed: each plant species is one instanced batch over the whole island, never partly culled. Cutting it did not pay (section 10).
- Refuted as a gain: `preserveDrawingBuffer`; switching the lanterns off by day.
- Not a problem here: CPU. 1.5 ms a frame on the phone profile, 4.2 ms at 4x, with 76 to 142 calls.

## 5. Changes

All in `src/books/ti-kannot/world/`.

- `index.ts`, the trial: counts only `elapsed` time (none while hidden), skips the first 1.5 s seen, judges up to 5 s. Risk: a phone close to the limit now keeps the full picture and may run warmer.
- `index.ts`, `frame`: page blend, camera glide, card slide, wash and characters use `elapsed`.
- `sky.ts`: the dome is drawn after the island and the sea, at the far end of the depth range, so its clouds are painted only where sky shows. three.js sorts opaque objects by `renderOrder` first and draws transparent ones afterwards (checked with Context7, `WebGLRenderLists.js`).
- `water.ts`: the sea is drawn after the island.
- `paint.ts`: the wash noise is computed only while a page turns.
- `index.test.ts`: the trial ignores hidden time.

Outside the tale, the scripts of the previous audit take a `TALE` variable.

## 6. Measures

Files: `mesures-avant.json` (published), `mesures-reference-sonde.json`, `mesures-apres.json`. Values are published / reference / final.

Phone emulation (30 images/s in every case; canvas 292 / 390 / 390 px):

| Page | CPU ms          | CPU ms at 4x    | Calls | Triangles k | Shadow triangles k |
| ---- | --------------- | --------------- | ----- | ----------- | ------------------ |
| 1    | 1.4 / 1.6 / 1.5 | 3.0 / 4.3 / 4.5 | 93    | 397         | 0 / 247 / 247      |
| 2    | 1.2 / 1.6 / 1.6 | 2.8 / 4.2 / 4.5 | 91    | 395         | 0 / 247 / 247      |
| 3    | 1.2 / 1.5 / 1.4 | 2.3 / 3.6 / 3.6 | 76    | 392         | 0 / 268 / 268      |
| 4    | 1.3 / 1.6 / 1.5 | 2.8 / 4.2 / 4.2 | 94    | 451         | 0 / 300 / 300      |
| 5    | 1.4 / 1.7 / 1.7 | 3.0 / 4.7 / 4.8 | 113   | 393         | 0 / 302 / 302      |
| 6    | 1.2 / 1.5 / 1.4 | 2.5 / 3.9 / 3.7 | 84    | 390         | 0 / 248 / 248      |
| 7    | 1.2 / 1.5 / 1.4 | 2.5 / 4.1 / 4.2 | 90    | 449         | 0 / 302 / 302      |
| 8    | 1.2 / 1.5 / 1.4 | 2.7 / 4.0 / 3.8 | 91    | 466         | 0 / 318 / 318      |
| 9    | 1.5 / 1.8 / 1.8 | 3.3 / 5.2 / 5.2 | 142   | 403         | 0 / 329 / 329      |
| 10   | 1.2 / 1.5 / 1.4 | 2.5 / 3.8 / 3.7 | 81    | 464         | 0 / 315 / 315      |
| 11   | 1.3 / 1.5 / 1.5 | 2.9 / 4.1 / 4.0 | 91    | 398         | 0 / 248 / 248      |
| 12   | 1.3 / 1.5 / 1.6 | 2.8 / 4.2 / 4.0 | 91    | 398         | 0 / 248 / 248      |

Calls and scene triangles are the same in the three builds. Worst frame after a turn at 4x is 1 to 3 ms longer than published (the shadow pass).

Desktop: 60 images/s, CPU 1.8 to 2.7 ms in the three builds, same calls (116 to 186) and triangles (770 to 860 k).

Loading, median: phone 5.39 / 5.79 / 5.58 s; desktop 5.48 / 5.45 / 5.63 s.

GPU ms, runs taking turns, medians of 3 (`gpuAlternating`):

| Page | Phone published → final | Phone reference → final | Desktop reference → final |
| ---- | ----------------------- | ----------------------- | ------------------------- |
| 1    | 3.2 → 5.0               | 5.9 → 4.1               | 4.7 → 4.6                 |
| 4    | 3.6 → 5.5               | 6.9 → 5.0               | 4.9 → 4.7                 |
| 8    | 3.6 → 5.2               | 7.2 → 5.3               | 4.1 → 5.0                 |
| 9    | 3.5 → 5.4               | 6.5 → 5.1               | 4.7 → 4.8                 |

The medians of the reference comparison overstate the gain when the two builds sit in different clock states. In the same series, pairs in the same state differ by about 0.3 to 1.2 ms. Desktop is inconclusive.

## 7. Observed and expected

Observed: the figures above. Expected, not observed: that drawing the sky last helps phone GPUs more than this one, fill rate being their usual limit; tile-based GPUs that already remove hidden surfaces would gain less. No claim is made on real hardware.

## 8. Visual comparison

See `validation-visuelle.md`. The only intended visible change is on phones: shadows and full sharpness are back.

## 9. Checks

Behaviour checks and QA scripts: headings « Behaviour checks » and « QA scripts of the tale » of `validation-visuelle.md`. Code checks and QA totals: `traces/qa-summary.txt`.

## 10. Abandoned or rejected

- Plants cut into 12 m patches: phone triangles down by up to 48 percent, but calls up about 25 to 68 percent and CPU up on every page at 4x (page 1: 4.3 → 5.2 ms). GPU gain over the draw order alone about 0.3 ms on pages 8 and 9, none on 1 and 4. Removed: the owner asked for less CPU.
- 24 m patches: CPU nearly unchanged, most of the GPU gain lost. Removed.
- Lantern lights left out by day: no GPU gain in alternating runs, and 12 shader programs compiled during a page turn (3 once warmed at load). Removed.
- `preserveDrawingBuffer: false`: no difference. Kept.
- Lower shadow map, lower density or no shadows on phones: offered to the owner, who chose the full picture.
- Caching the shadow map: not tried; the wind moves the casters.

## 11. Known regressions, unverified, remaining

- Accepted cost: phones use more GPU, CPU, and therefore battery, than the published version.
- Moving pictures of page 1 can lag the reference by one tick while the camera glides.
- Unverified: any real Android device (FPS, heat, battery), Firefox, Safari, a real backgrounded tab.
- To check on a phone: shadows visible and picture sharp; pages stay smooth after a minute; the phone does not heat unreasonably. If it does, keeping the light picture on purpose is the fallback.

## 12. Reproduce

`A=docs/audits/marchande-vents-performance/scripts`, `T=docs/audits/ti-kannot-performance/scripts`, `export TALE=ti-kannot`. Serve the three builds (published: `43450e4`; reference: the same with the trial block of `index.ts`; final) with `vite preview`.

```bash
SITE=<url> OUT=<name>.json node $A/measure.mjs                              # before-main, base-full, final-full
SITE=<url> PROFILES=phone REPS=2 THROTTLE=4 OUT=<name>.json node $A/measure.mjs  # before-slow, base-slow4, final-slow4
SITE=<url> OUT=<exp-probe|exp-final>.json node $A/experiments.mjs
PAGES=1,4,8,9 BEFORE=<url> AFTER=<url> OUT=alt-orig-final.json node $A/alternate.mjs   # and alt-base-final
python3 -B $T/assemble.py <folder> docs/audits/ti-kannot-performance
CANVAS_ONLY=1 SITE=<url> OUT=<dir> node $A/capture.mjs     # add MOTION=reduce INSTANTS=1.6 for stills
python3 $A/diff.py <dirA> <dirB> diff.json
SITE=<url> OUT=lifecycle.json node $T/lifecycle.mjs
```
